package com.cinebook.catalog.controller;

import com.cinebook.catalog.entity.Seat;
import com.cinebook.catalog.entity.Show;
import com.cinebook.catalog.entity.ShowSeatPricing;
import com.cinebook.catalog.repository.SeatRepository;
import com.cinebook.catalog.repository.ShowRepository;
import com.cinebook.catalog.repository.ShowSeatPricingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/internal/shows")
@RequiredArgsConstructor
public class InternalCatalogController {

    private final ShowRepository showRepository;
    private final SeatRepository seatRepository;
    private final ShowSeatPricingRepository pricingRepository;

    public record ValidatedSeatDto(UUID seatId, String seatRow, int seatNumber, String seatType, BigDecimal price) {}
    public record ShowValidationResponse(
        UUID showId,
        String movieTitle,
        String theaterName,
        String screenName,
        LocalDateTime startTime,
        List<ValidatedSeatDto> seats
    ) {}

    @PostMapping("/{showId}/validate")
    @Transactional(readOnly = true)
    public ShowValidationResponse validateShowAndSeats(@PathVariable UUID showId, @RequestBody List<UUID> seatIds) {
        Show show = showRepository.findById(showId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));

        if (!"SCHEDULED".equals(show.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Show is not available for booking");
        }
        if (show.getStartTime().isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Show has already started");
        }

        List<ValidatedSeatDto> validatedSeats = new ArrayList<>();
        for (UUID seatId : seatIds) {
            Seat seat = seatRepository.findById(seatId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Seat not found: " + seatId));
            if (!seat.getScreen().getId().equals(show.getScreen().getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seat " + seatId + " does not belong to show screen");
            }
            BigDecimal price = pricingRepository.findByShowIdAndSeatType(showId, seat.getSeatType())
                .map(ShowSeatPricing::getPrice)
                .orElse(show.getBasePrice());
            validatedSeats.add(new ValidatedSeatDto(
                seat.getId(), seat.getSeatRow(), seat.getSeatNumber(), seat.getSeatType(), price));
        }

        return new ShowValidationResponse(
            show.getId(),
            show.getMovie().getTitle(),
            show.getScreen().getTheater().getName(),
            show.getScreen().getName(),
            show.getStartTime(),
            validatedSeats
        );
    }
}

