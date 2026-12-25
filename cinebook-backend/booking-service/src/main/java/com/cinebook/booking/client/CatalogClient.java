package com.cinebook.booking.client;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.service.annotation.HttpExchange;
import org.springframework.web.service.annotation.PostExchange;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@HttpExchange("/internal/shows")
public interface CatalogClient {

    record ValidatedSeatDto(UUID seatId, String seatRow, int seatNumber, String seatType, BigDecimal price) {}
    record ShowValidationResponse(
        UUID showId,
        String movieTitle,
        String theaterName,
        String screenName,
        LocalDateTime startTime,
        List<ValidatedSeatDto> seats
    ) {}

    @PostExchange("/{showId}/validate")
    ShowValidationResponse validateShowAndSeats(@PathVariable UUID showId, @RequestBody List<UUID> seatIds);
}

