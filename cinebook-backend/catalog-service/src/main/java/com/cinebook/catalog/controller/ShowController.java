package com.cinebook.catalog.controller;

import com.cinebook.catalog.entity.Movie;
import com.cinebook.catalog.entity.Screen;
import com.cinebook.catalog.entity.Show;
import com.cinebook.catalog.entity.ShowSeatPricing;
import com.cinebook.catalog.repository.MovieRepository;
import com.cinebook.catalog.repository.ScreenRepository;
import com.cinebook.catalog.repository.SeatRepository;
import com.cinebook.catalog.repository.ShowRepository;
import com.cinebook.catalog.repository.ShowSeatPricingRepository;
import com.cinebook.catalog.config.RabbitMQConfig;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/shows")
@RequiredArgsConstructor
public class ShowController {

    private final ShowRepository showRepository;
    private final MovieRepository movieRepository;
    private final ScreenRepository screenRepository;
    private final SeatRepository seatRepository;
    private final ShowSeatPricingRepository pricingRepository;
    private final RabbitTemplate rabbitTemplate;

    public record ShowDto(
            UUID id,
            UUID movieId,
            String movieTitle,
            String theaterName,
            String screenName,
            LocalDateTime startTime,
            LocalDateTime endTime,
            BigDecimal basePrice,
            String status) {
    }

    public record ShowSeatDto(UUID id, String seatRow, int seatNumber, String seatType, BigDecimal price) {
    }

    public record ScreenDto(UUID id, String name, String theaterName, int totalSeats) {
    }

    public record ScreenSeatDto(UUID id, String seatRow, int seatNumber, String seatType) {
    }

    public record CreateShowRequest(UUID movieId, UUID screenId, LocalDateTime startTime, LocalDateTime endTime,
            BigDecimal basePrice) {
    }

    @GetMapping("/screens")
    @Transactional(readOnly = true)
    public List<ScreenDto> listScreens() {
        return screenRepository.findAllByOrderByNameAsc().stream()
                .map(s -> new ScreenDto(s.getId(), s.getName(), s.getTheater().getName(), s.getTotalSeats()))
                .toList();
    }

    @GetMapping("/screens/{screenId}/seats")
    @Transactional(readOnly = true)
    public List<ScreenSeatDto> listScreenSeats(@PathVariable UUID screenId) {
        if (!screenRepository.existsById(screenId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Screen not found");
        }
        return seatRepository.findByScreenId(screenId).stream()
                .map(seat -> new ScreenSeatDto(seat.getId(), seat.getSeatRow(), seat.getSeatNumber(), seat.getSeatType()))
                .toList();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'THEATER_ADMIN')")
    @Transactional
    public ResponseEntity<ShowDto> createShow(@RequestBody CreateShowRequest req) {
        if (req.startTime() == null || req.endTime() == null || !req.endTime().isAfter(req.startTime())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }
        Movie movie = movieRepository.findById(req.movieId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found"));
        Screen screen = screenRepository.findById(req.screenId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Screen not found"));

        Show show = showRepository.save(Show.builder()
                .movie(movie)
                .screen(screen)
                .startTime(req.startTime())
                .endTime(req.endTime())
                .basePrice(req.basePrice() != null ? req.basePrice()
                        : movie.getTicketPrice() != null ? movie.getTicketPrice() : BigDecimal.ZERO)
                .status("SCHEDULED")
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(toShowDto(show));
    }

    @DeleteMapping("/{showId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'THEATER_ADMIN')")
    public ResponseEntity<Void> cancelShow(@PathVariable UUID showId) {
        Show show = showRepository.findById(showId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));
        show.setStatus("CANCELLED");
        showRepository.save(show);
        // Notify booking-service so CONFIRMED bookings for this show are cancelled
        // (which in turn triggers payment refunds and customer emails).
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.BOOKING_EXCHANGE,
                RabbitMQConfig.SHOW_CANCELLED_KEY,
                Map.of("showId", showId.toString()));
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ShowDto> listByMovie(@RequestParam(required = false) UUID movieId) {
        List<Show> shows = movieId != null ? showRepository.findByMovieId(movieId) : showRepository.findAll();
        return shows.stream()
                .map(s -> new ShowDto(
                        s.getId(),
                        s.getMovie().getId(),
                        s.getMovie().getTitle(),
                        s.getScreen().getTheater().getName(),
                        s.getScreen().getName(),
                        s.getStartTime(),
                        s.getEndTime(),
                        s.getBasePrice(),
                        s.getStatus()))
                .toList();
    }

    private ShowDto toShowDto(Show s) {
        return new ShowDto(s.getId(), s.getMovie().getId(), s.getMovie().getTitle(),
                s.getScreen().getTheater().getName(), s.getScreen().getName(), s.getStartTime(),
                s.getEndTime(), s.getBasePrice(), s.getStatus());
    }

    @GetMapping("/{showId}/seats")
    @Transactional(readOnly = true)
    public List<ShowSeatDto> getShowSeats(@PathVariable UUID showId) {
        Show show = showRepository.findById(showId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));
        return seatRepository.findByScreenId(show.getScreen().getId()).stream()
                .map(seat -> {
                    BigDecimal price = pricingRepository.findByShowIdAndSeatType(showId, seat.getSeatType())
                            .map(ShowSeatPricing::getPrice)
                            .orElse(show.getBasePrice());
                    return new ShowSeatDto(seat.getId(), seat.getSeatRow(), seat.getSeatNumber(), seat.getSeatType(),
                            price);
                })
                .toList();
    }
}
