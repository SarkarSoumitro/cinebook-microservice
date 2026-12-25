package com.cinebook.catalog.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "seats")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Seat {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "screen_id", nullable = false)
    private Screen screen;
    @Column(name = "seat_row", nullable = false, length = 10)
    private String seatRow;
    @Column(name = "seat_number", nullable = false)
    private int seatNumber;
    @Column(name = "seat_type", nullable = false, length = 30)
    @Builder.Default
    private String seatType = "REGULAR";
}

