package com.cinebook.booking.controller;

import com.cinebook.booking.entity.Booking;
import com.cinebook.booking.service.BookingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    public record CreateBookingRequest(UUID showId, List<UUID> seatIds, String paymentMethod) {
    }

    @PostMapping
    public ResponseEntity<Booking> createBooking(
            @RequestBody CreateBookingRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @RequestAttribute("userId") String userId,
            @RequestAttribute(value = "userEmail", required = false) String userEmail) {
        Booking created = bookingService.createBooking(
                req.showId(), req.seatIds(), UUID.fromString(userId), userEmail,
                req.paymentMethod(), idempotencyKey);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/my")
    public List<Booking> myBookings(@RequestAttribute("userId") String userId) {
        return bookingService.getUserBookings(UUID.fromString(userId));
    }

    @GetMapping("/admin")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'THEATER_ADMIN')")
    public List<Booking> allBookings() {
        return bookingService.getAllBookings();
    }

    @PostMapping("/{bookingId}/cancel")
    public Booking cancelBooking(@PathVariable UUID bookingId, @RequestAttribute("userId") String userId) {
        return bookingService.cancelBooking(bookingId, UUID.fromString(userId));
    }
}
