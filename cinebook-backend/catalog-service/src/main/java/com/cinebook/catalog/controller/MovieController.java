package com.cinebook.catalog.controller;

import com.cinebook.catalog.entity.Movie;
import com.cinebook.catalog.config.RabbitMQConfig;
import com.cinebook.catalog.entity.Show;
import com.cinebook.catalog.repository.MovieRepository;
import com.cinebook.catalog.repository.ShowRepository;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/movies")
@RequiredArgsConstructor
public class MovieController {

    private final MovieRepository movieRepository;
    private final ShowRepository showRepository;
    private final RabbitTemplate rabbitTemplate;

    @GetMapping
    @Cacheable("activeMovies")
    public List<Movie> listActiveMovies() {
        return movieRepository.findByActiveTrue();
    }

    // Admin list including archived/retired titles. Deliberately NOT cached and
    // role-guarded here (a cached method could serve it before any in-body check).
    @GetMapping("/all")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'THEATER_ADMIN')")
    public List<Movie> listAllMovies() {
        return movieRepository.findAll();
    }

    @GetMapping("/{id}")
    public Movie getMovie(@PathVariable UUID id) {
        return movieRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found"));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'THEATER_ADMIN')")
    @CacheEvict(value = "activeMovies", allEntries = true)
    public ResponseEntity<Movie> createMovie(@RequestBody Movie movie) {
        return ResponseEntity.status(HttpStatus.CREATED).body(movieRepository.save(movie));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'THEATER_ADMIN')")
    @CacheEvict(value = "activeMovies", allEntries = true)
    public Movie updateMovie(@PathVariable UUID id, @RequestBody Movie changes) {
        Movie movie = movieRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found"));
        movie.setTitle(changes.getTitle());
        movie.setDescription(changes.getDescription());
        movie.setGenre(changes.getGenre());
        movie.setLanguage(changes.getLanguage());
        movie.setDurationMinutes(changes.getDurationMinutes());
        movie.setReleaseDate(changes.getReleaseDate());
        movie.setCensorRating(changes.getCensorRating());
        movie.setRating(changes.getRating());
        movie.setPosterUrl(changes.getPosterUrl());
        movie.setBannerUrl(changes.getBannerUrl());
        movie.setTicketPrice(changes.getTicketPrice());
        movie.setTrailerUrl(changes.getTrailerUrl());
        movie.setActive(changes.isActive());
        return movieRepository.save(movie);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'THEATER_ADMIN')")
    @CacheEvict(value = "activeMovies", allEntries = true)
    public ResponseEntity<Void> deleteMovie(@PathVariable UUID id) {
        Movie movie = movieRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found"));
        movie.setActive(false);
        movieRepository.save(movie);
        return ResponseEntity.noContent().build();
    }

    /**
     * Permanently deletes a movie and all of its showtimes. Every still-active show is announced as
     * cancelled first, so booking-service cancels its bookings (which triggers refunds and emails).
     */
    @DeleteMapping("/{id}/permanent")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'THEATER_ADMIN')")
    @CacheEvict(value = "activeMovies", allEntries = true)
    @Transactional
    public ResponseEntity<Void> deleteMoviePermanently(@PathVariable UUID id) {
        Movie movie = movieRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found"));
        List<Show> shows = showRepository.findByMovieId(id);
        List<UUID> toNotify = shows.stream()
            .filter(s -> !"CANCELLED".equalsIgnoreCase(s.getStatus()))
            .map(Show::getId)
            .toList();
        showRepository.deleteAll(shows);
        movieRepository.delete(movie);
        showRepository.flush(); // surface any DB error before telling other services
        for (UUID showId : toNotify) {
            rabbitTemplate.convertAndSend(
                RabbitMQConfig.BOOKING_EXCHANGE,
                RabbitMQConfig.SHOW_CANCELLED_KEY,
                Map.of("showId", showId.toString()));
        }
        return ResponseEntity.noContent().build();
    }
}
