package com.cinebook.notification.listener;

import com.cinebook.notification.config.RabbitMQConfig;
import com.cinebook.notification.service.EmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class BookingEventListener {

    private final EmailService emailService;

    @RabbitListener(queues = RabbitMQConfig.BOOKING_CONFIRMED_QUEUE)
    public void onBookingConfirmed(Map<String, Object> event) {
        String email = String.valueOf(event.getOrDefault("userEmail", ""));
        String ref = String.valueOf(event.getOrDefault("bookingReference", ""));
        String movie = String.valueOf(event.getOrDefault("movieTitle", "your movie"));
        emailService.send(
            email,
            "CineBook Ticket Confirmed — " + ref,
            "Your booking " + ref + " for " + movie + " is confirmed! Show your reference at the theater."
        );
    }

    @RabbitListener(queues = RabbitMQConfig.BOOKING_CANCELLED_QUEUE)
    public void onBookingCancelled(Map<String, Object> event) {
        String email = String.valueOf(event.getOrDefault("userEmail", ""));
        String ref = String.valueOf(event.getOrDefault("bookingReference", ""));
        emailService.send(
            email,
            "CineBook Booking Cancelled — " + ref,
            "Your booking " + ref + " has been cancelled. Any eligible refund is being processed."
        );
    }

    @RabbitListener(queues = RabbitMQConfig.BOOKING_EXPIRED_QUEUE)
    public void onBookingExpired(Map<String, Object> event) {
        String email = String.valueOf(event.getOrDefault("userEmail", ""));
        String ref = String.valueOf(event.getOrDefault("bookingReference", ""));
        emailService.send(
            email,
            "CineBook Hold Expired — " + ref,
            "Your seat hold for booking " + ref + " expired before payment completed."
        );
    }

    @RabbitListener(queues = RabbitMQConfig.USER_REGISTERED_QUEUE)
    public void onUserRegistered(Map<String, Object> event) {
        String email = String.valueOf(event.getOrDefault("userEmail", ""));
        String name = String.valueOf(event.getOrDefault("name", "there"));
        emailService.send(
            email,
            "Welcome to CineBook — your account is ready",
            "Hi " + name + ",\n\nYour CineBook account (" + email + ") is ready. "
                + "Browse movies, pick your seats and book your tickets — your booking "
                + "confirmations will be emailed to this address."
        );
    }

    @RabbitListener(queues = RabbitMQConfig.WAITLIST_NOTIFIED_QUEUE)
    public void onWaitlistNotified(Map<String, Object> event) {
        String email = String.valueOf(event.getOrDefault("userEmail", ""));
        String showId = String.valueOf(event.getOrDefault("showId", ""));
        emailService.send(
            email,
            "CineBook Waitlist Alert — Seats Available!",
            "Seats have opened up for show " + showId + ". Book now before your priority window expires!"
        );
    }
}

