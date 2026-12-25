package com.cinebook.booking.scheduler;

import com.cinebook.booking.config.RabbitMQConfig;
import com.cinebook.booking.entity.Booking;
import com.cinebook.booking.entity.BookingSeat;
import com.cinebook.booking.repository.BookingRepository;
import com.cinebook.booking.repository.BookingSeatRepository;
import com.cinebook.booking.service.SeatLockService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@Slf4j
public class BookingExpiryScheduler {

    private final BookingRepository bookingRepository;
    private final BookingSeatRepository bookingSeatRepository;
    private final SeatLockService seatLockService;
    private final RabbitTemplate rabbitTemplate;

    @Value("${cinebook.booking.pending-ttl-minutes:10}")
    private long pendingTtlMinutes;

    @Scheduled(fixedDelay = 120_000)
    @Transactional
    public void expireStaleBookings() {
        List<Booking> stale = bookingRepository.findExpiredPendingBookings(LocalDateTime.now().minusMinutes(pendingTtlMinutes));
        for (Booking b : stale) {
            b.setStatus("EXPIRED");
            b.getBookingSeats().forEach(bs -> bs.setHoldStatus("RELEASED"));
            bookingSeatRepository.saveAll(b.getBookingSeats());
            bookingRepository.save(b);

            List<UUID> seatIds = b.getBookingSeats().stream().map(BookingSeat::getSeatId).toList();
            seatLockService.releaseSeatsIfOwned(b.getShowId(), seatIds, b.getUserId());

            rabbitTemplate.convertAndSend(
                RabbitMQConfig.BOOKING_EXCHANGE,
                RabbitMQConfig.BOOKING_EXPIRED_KEY,
                Map.of(
                    "bookingId", b.getId().toString(),
                    "bookingReference", b.getBookingReference(),
                    "userEmail", b.getUserEmail()
                )
            );
            log.info("Expired stale PENDING booking {}", b.getBookingReference());
        }
    }
}

