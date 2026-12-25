package com.cinebook.catalog.repository;

import com.cinebook.catalog.entity.ShowSeatPricing;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ShowSeatPricingRepository extends JpaRepository<ShowSeatPricing, UUID> {
    Optional<ShowSeatPricing> findByShowIdAndSeatType(UUID showId, String seatType);
}

