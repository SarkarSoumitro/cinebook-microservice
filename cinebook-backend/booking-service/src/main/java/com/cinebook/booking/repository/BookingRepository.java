package com.cinebook.booking.repository;

import com.cinebook.booking.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BookingRepository extends JpaRepository<Booking, UUID> {
    Optional<Booking> findByIdempotencyKey(String idempotencyKey);
    boolean existsByIdempotencyKey(String idempotencyKey);
    List<Booking> findByUserIdOrderByCreatedAtDesc(UUID userId);
    List<Booking> findAllByOrderByCreatedAtDesc();
    List<Booking> findByShowIdAndStatus(UUID showId, String status);

    @Query("SELECT b FROM Booking b WHERE b.status = 'PENDING' AND b.createdAt < :cutoff")
    List<Booking> findExpiredPendingBookings(LocalDateTime cutoff);
}

