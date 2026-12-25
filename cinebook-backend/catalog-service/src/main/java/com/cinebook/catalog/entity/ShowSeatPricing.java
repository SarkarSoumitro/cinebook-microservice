package com.cinebook.catalog.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "show_seat_pricing")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ShowSeatPricing {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(name = "show_id", nullable = false)
    private UUID showId;
    @Column(name = "seat_type", nullable = false, length = 30)
    private String seatType;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;
}

