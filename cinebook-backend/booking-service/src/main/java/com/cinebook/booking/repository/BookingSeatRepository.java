package com.cinebook.booking.repository;

import com.cinebook.booking.entity.BookingSeat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface BookingSeatRepository extends JpaRepository<BookingSeat, UUID> {
    @Query("SELECT COUNT(bs) > 0 FROM BookingSeat bs WHERE bs.showId = :showId AND bs.seatId = :seatId AND bs.holdStatus = 'ACTIVE'")
    boolean existsActiveHold(UUID showId, UUID seatId);

    @Query("SELECT bs.seatId FROM BookingSeat bs WHERE bs.showId = :showId AND bs.holdStatus = 'ACTIVE'")
    List<UUID> findActiveHeldSeatIds(UUID showId);
}

