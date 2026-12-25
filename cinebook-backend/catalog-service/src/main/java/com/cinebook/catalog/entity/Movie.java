package com.cinebook.catalog.entity;

import jakarta.persistence.*;
import lombok.*;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "movies")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Movie implements Serializable {
    private static final long serialVersionUID = 1L;
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String genre;
    private String language;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "release_date")
    private LocalDate releaseDate;

    @Column(name = "censor_rating", length = 10)
    private String censorRating;

    @Column(precision = 3, scale = 1)
    private BigDecimal rating;

    @Column(name = "poster_url")
    private String posterUrl; // Cloudinary secure URL

    @Column(name = "ticket_price", precision = 10, scale = 2)
    private BigDecimal ticketPrice; // default price per ticket, used for new showtimes

    @Column(name = "banner_url")
    private String bannerUrl; // Cloudinary secure URL (wide hero image)

    @Column(name = "trailer_url")
    private String trailerUrl; // YouTube embed/watch URL

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
