package com.cinebook.booking.listener;

import com.cinebook.booking.config.RabbitMQConfig;
import com.cinebook.booking.service.BookingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@Slf4j
public class ShowCancelledListener {

    private final BookingService bookingService;

    @RabbitListener(queues = RabbitMQConfig.SHOW_CANCELLED_QUEUE)
    public void onShowCancelled(Map<String, Object> event) {
        Object showIdObj = event.get("showId");
        if (showIdObj == null) {
            log.warn("show.cancelled event without showId ignored: {}", event);
            return;
        }
        UUID showId = UUID.fromString(showIdObj.toString());
        log.info("Received show.cancelled for show {}", showId);
        bookingService.cancelBookingsForShow(showId);
    }
}
