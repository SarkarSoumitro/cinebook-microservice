package com.cinebook.booking.service;

import com.cinebook.booking.client.CatalogClient;
import com.cinebook.booking.client.PaymentClient;
import com.cinebook.booking.config.RabbitMQConfig;
import com.cinebook.booking.entity.Booking;
import com.cinebook.booking.entity.BookingSeat;
import com.cinebook.booking.repository.BookingRepository;
import com.cinebook.booking.repository.BookingSeatRepository;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.hibernate.Hibernate;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingService {

    private final BookingRepository bookingRepository;
    private final BookingSeatRepository bookingSeatRepository;
    private final SeatLockService seatLockService;
    private final CatalogClient catalogClient;
    private final PaymentClient paymentClient;
    private final RabbitTemplate rabbitTemplate;
    private final TransactionTemplate transactionTemplate;

    @Value("${cinebook.booking.max-seats-per-booking:6}")
    private int maxSeatsPerBooking;

    public Booking createBooking(UUID showId, List<UUID> seatIds, UUID userId, String userEmail,
            String paymentMethod, String idempotencyKey) {
        if (idempotencyKey != null) {
            Booking existing = transactionTemplate.execute(s -> {
                Booking b = bookingRepository.findByIdempotencyKey(idempotencyKey).orElse(null);
                initializeBookingSeats(b);
                return b;
            });
            if (existing != null) {
                return existing;
            }
        }

        if (seatIds == null || seatIds.isEmpty() || seatIds.size() > maxSeatsPerBooking) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Select between 1 and " + maxSeatsPerBooking + " seats");
        }

        // 1. Synchronous REST call to catalog-service to validate show, seats, and
        // prices
        CatalogClient.ShowValidationResponse showInfo = validateWithCatalog(showId, seatIds);

        // 2. Atomic Redis seat lock
        seatLockService.lockSeats(showId, seatIds, userId);

        Booking pendingBooking = null;
        try {
            // 3. Transaction 1: persist PENDING booking + ACTIVE BookingSeat holds
            pendingBooking = transactionTemplate.execute(status -> {
                for (UUID seatId : seatIds) {
                    if (bookingSeatRepository.existsActiveHold(showId, seatId)) {
                        throw new ResponseStatusException(HttpStatus.CONFLICT, "Seat " + seatId + " is already held");
                    }
                }

                BigDecimal totalAmount = showInfo.seats().stream()
                        .map(CatalogClient.ValidatedSeatDto::price)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

                Booking booking = bookingRepository.save(Booking.builder()
                        .userId(userId)
                        .userEmail(userEmail != null ? userEmail : "")
                        .showId(showId)
                        .movieTitle(showInfo.movieTitle())
                        .theaterName(showInfo.theaterName())
                        .screenName(showInfo.screenName())
                        .showTime(showInfo.startTime())
                        .status("PENDING")
                        .totalAmount(totalAmount)
                        .bookingReference("CB" + (System.currentTimeMillis() % 1_000_000_000L)
                                + UUID.randomUUID().toString().substring(0, 4).toUpperCase())
                        .idempotencyKey(idempotencyKey)
                        .build());

                List<BookingSeat> holds = showInfo.seats().stream()
                        .map(s -> BookingSeat.builder()
                                .booking(booking)
                                .seatId(s.seatId())
                                .showId(showId)
                                .seatRow(s.seatRow())
                                .seatNumber(s.seatNumber())
                                .seatType(s.seatType())
                                .priceAtBooking(s.price())
                                .holdStatus("ACTIVE")
                                .build())
                        .toList();
                bookingSeatRepository.saveAll(holds);
                booking.setBookingSeats(holds);
                return booking;
            });

            // 4. Extend Redis TTL right before calling payment-service
            seatLockService.extendLocks(showId, seatIds, userId);

            // 5. Synchronous REST call to payment-service OUTSIDE any DB transaction
            PaymentClient.ChargeResponse payment = chargeWithPaymentService(
                    new PaymentClient.ChargeRequest(
                            pendingBooking.getId(),
                            pendingBooking.getBookingReference(),
                            pendingBooking.getTotalAmount(),
                            idempotencyKey,
                            paymentMethod));

            UUID bookingId = pendingBooking.getId();
            if ("SUCCESS".equals(payment.status())) {
                // 6a. Transaction 2: confirm booking
                Booking confirmed = transactionTemplate.execute(status -> {
                    Booking b = bookingRepository.findById(bookingId).orElseThrow();
                    b.setStatus("CONFIRMED");
                    b.setConfirmedAt(LocalDateTime.now());
                    b.setPaymentId(payment.paymentId());
                    b.setPaymentStatus(payment.status());
                    b.setProviderTransactionId(payment.providerTransactionId());
                    Booking saved = bookingRepository.save(b);
                    initializeBookingSeats(saved);
                    return saved;
                });

                seatLockService.releaseSeatsIfOwned(showId, seatIds, userId);
                seatLockService.broadcastBooked(showId, seatIds);

                rabbitTemplate.convertAndSend(
                        RabbitMQConfig.BOOKING_EXCHANGE,
                        RabbitMQConfig.BOOKING_CONFIRMED_KEY,
                        Map.of(
                                "bookingId", bookingId.toString(),
                                "bookingReference", confirmed.getBookingReference(),
                                "userEmail", confirmed.getUserEmail(),
                                "movieTitle", confirmed.getMovieTitle()));
                return confirmed;
            } else {
                // 6b. Transaction 2: mark FAILED and release DB holds
                failPendingBooking(bookingId, payment);
                seatLockService.releaseSeatsIfOwned(showId, seatIds, userId);
                rabbitTemplate.convertAndSend(
                        RabbitMQConfig.BOOKING_EXCHANGE,
                        RabbitMQConfig.BOOKING_CANCELLED_KEY,
                        Map.of(
                                "bookingId", bookingId.toString(),
                                "bookingReference", pendingBooking.getBookingReference(),
                                "userEmail", pendingBooking.getUserEmail()));
                throw new ResponseStatusException(HttpStatus.PAYMENT_REQUIRED,
                        "Payment failed: " + payment.failureReason());
            }
        } catch (ResponseStatusException e) {
            if (pendingBooking != null && e.getStatusCode() != HttpStatus.PAYMENT_REQUIRED) {
                failPendingBooking(pendingBooking.getId(), null);
            }
            seatLockService.releaseSeatsIfOwned(showId, seatIds, userId);
            throw e;
        } catch (Exception e) {
            if (pendingBooking != null) {
                failPendingBooking(pendingBooking.getId(), null);
            }
            seatLockService.releaseSeatsIfOwned(showId, seatIds, userId);
            throw e;
        }
    }

    @CircuitBreaker(name = "catalogService")
    protected CatalogClient.ShowValidationResponse validateWithCatalog(UUID showId, List<UUID> seatIds) {
        return catalogClient.validateShowAndSeats(showId, seatIds);
    }

    @CircuitBreaker(name = "paymentService")
    protected PaymentClient.ChargeResponse chargeWithPaymentService(PaymentClient.ChargeRequest req) {
        return paymentClient.charge(req);
    }

    public List<Booking> getAllBookings() {
        return transactionTemplate.execute(s -> {
            List<Booking> bookings = bookingRepository.findAllByOrderByCreatedAtDesc();
            bookings.forEach(this::initializeBookingSeats);
            return bookings;
        });
    }

    public List<Booking> getUserBookings(UUID userId) {
        return transactionTemplate.execute(s -> {
            List<Booking> bookings = bookingRepository.findByUserIdOrderByCreatedAtDesc(userId);
            bookings.forEach(this::initializeBookingSeats);
            return bookings;
        });
    }

    // Entities are serialized after the transaction commits (open-in-view is disabled),
    // so the lazy bookingSeats collection must be initialized while a session is open.
    private void initializeBookingSeats(Booking booking) {
        if (booking != null) {
            Hibernate.initialize(booking.getBookingSeats());
        }
    }

    public Booking cancelBooking(UUID bookingId, UUID userId) {
        Booking cancelled = transactionTemplate.execute(status -> {
            Booking b = bookingRepository.findById(bookingId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
            if (!b.getUserId().equals(userId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your booking");
            }
            if (!"CONFIRMED".equals(b.getStatus())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only confirmed bookings can be cancelled");
            }
            b.setStatus("CANCELLED");
            b.getBookingSeats().forEach(bs -> bs.setHoldStatus("RELEASED"));
            bookingSeatRepository.saveAll(b.getBookingSeats());
            Booking saved = bookingRepository.save(b);
            initializeBookingSeats(saved);
            return saved;
        });

        List<UUID> seatIds = cancelled.getBookingSeats().stream().map(BookingSeat::getSeatId).toList();
        seatLockService.releaseSeatsIfOwned(cancelled.getShowId(), seatIds, userId);

        rabbitTemplate.convertAndSend(
                RabbitMQConfig.BOOKING_EXCHANGE,
                RabbitMQConfig.BOOKING_CANCELLED_KEY,
                Map.of(
                        "bookingId", cancelled.getId().toString(),
                        "bookingReference", cancelled.getBookingReference(),
                        "userEmail", cancelled.getUserEmail()));
        return cancelled;
    }

    /**
     * Cancels every CONFIRMED booking for a show cancelled in catalog-service.
     * Each cancellation publishes {@code booking.cancelled}, which payment-service
     * consumes for refunds and notification-service for customer emails.
     */
    public void cancelBookingsForShow(UUID showId) {
        record CancelledBooking(Booking booking, List<UUID> seatIds) {}
        List<CancelledBooking> cancelled = transactionTemplate.execute(s -> {
            List<Booking> bookings = bookingRepository.findByShowIdAndStatus(showId, "CONFIRMED");
            for (Booking b : bookings) {
                b.setStatus("CANCELLED");
                b.getBookingSeats().forEach(bs -> bs.setHoldStatus("RELEASED"));
                bookingSeatRepository.saveAll(b.getBookingSeats());
                bookingRepository.save(b);
            }
            return bookings.stream()
                    .map(b -> new CancelledBooking(b,
                            b.getBookingSeats().stream().map(BookingSeat::getSeatId).toList()))
                    .toList();
        });

        if (cancelled == null || cancelled.isEmpty()) {
            return;
        }
        for (CancelledBooking c : cancelled) {
            seatLockService.broadcastAvailable(showId, c.seatIds());
            rabbitTemplate.convertAndSend(
                    RabbitMQConfig.BOOKING_EXCHANGE,
                    RabbitMQConfig.BOOKING_CANCELLED_KEY,
                    Map.of(
                            "bookingId", c.booking().getId().toString(),
                            "bookingReference", c.booking().getBookingReference(),
                            "userEmail", c.booking().getUserEmail()));
            log.info("Cancelled booking {} because show {} was cancelled",
                    c.booking().getBookingReference(), showId);
        }
    }

    private void failPendingBooking(UUID bookingId, PaymentClient.ChargeResponse payment) {
        transactionTemplate.executeWithoutResult(status -> bookingRepository.findById(bookingId).ifPresent(b -> {
            if ("PENDING".equals(b.getStatus())) {
                b.setStatus("FAILED");
                if (payment != null) {
                    b.setPaymentId(payment.paymentId());
                    b.setPaymentStatus(payment.status());
                }
                b.getBookingSeats().forEach(bs -> bs.setHoldStatus("RELEASED"));
                bookingSeatRepository.saveAll(b.getBookingSeats());
                bookingRepository.save(b);
            }
        }));
    }
}
