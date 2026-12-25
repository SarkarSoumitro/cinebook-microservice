package com.cinebook.booking.controller;

import com.cinebook.booking.repository.BookingSeatRepository;
import com.cinebook.booking.service.SeatLockService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.HashSet;
import java.util.Set;

@RestController
@RequestMapping("/api/shows/{showId}/seats")
@RequiredArgsConstructor
public class SeatLockController {

    private final SeatLockService seatLockService;
    private final BookingSeatRepository bookingSeatRepository;

    @GetMapping("/availability")
    public ResponseEntity<Map<String, Object>> availability(@PathVariable UUID showId) {
        Set<UUID> unavailableSeatIds = new HashSet<>(bookingSeatRepository.findActiveHeldSeatIds(showId));
        unavailableSeatIds.addAll(seatLockService.getLockedSeatIds(showId));
        return ResponseEntity.ok(Map.of("bookedSeatIds", unavailableSeatIds));
    }

    @PostMapping("/lock")
    public ResponseEntity<Map<String, String>> lockSeats(
            @PathVariable UUID showId,
            @RequestBody List<UUID> seatIds,
            @RequestAttribute("userId") String userId) {
        seatLockService.lockSeats(showId, seatIds, UUID.fromString(userId));
        return ResponseEntity.ok(Map.of("message", "Seats locked for 5 minutes."));
    }

    @PostMapping("/release")
    public ResponseEntity<Map<String, String>> releaseSeats(
            @PathVariable UUID showId,
            @RequestBody List<UUID> seatIds,
            @RequestAttribute("userId") String userId) {
        seatLockService.releaseSeats(showId, seatIds, UUID.fromString(userId));
        return ResponseEntity.ok(Map.of("message", "Seats released."));
    }

    @GetMapping("/{seatId}/lock-status")
    public ResponseEntity<Map<String, Object>> lockStatus(@PathVariable UUID showId, @PathVariable UUID seatId) {
        boolean locked = seatLockService.isSeatLocked(showId, seatId);
        Long ttl = locked ? seatLockService.getLockTtl(showId, seatId) : 0L;
        return ResponseEntity
                .ok(Map.of("seatId", seatId.toString(), "locked", locked, "ttlSeconds", ttl != null ? ttl : 0L));
    }
}
