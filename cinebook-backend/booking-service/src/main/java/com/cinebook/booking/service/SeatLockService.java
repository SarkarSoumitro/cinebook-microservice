package com.cinebook.booking.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.HashSet;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class SeatLockService {

    private static final String LOCK_PREFIX = "lock:show:";
    private static final String SEAT_PART = ":seat:";

    private static final DefaultRedisScript<List> ATOMIC_LOCK_SCRIPT = new DefaultRedisScript<>(
            """
                    local userId = ARGV[1]
                    local ttl = tonumber(ARGV[2])
                    for i, key in ipairs(KEYS) do
                        local holder = redis.call('GET', key)
                        if holder and holder ~= userId then
                            return {0, i}
                        end
                    end
                    local result = {1}
                    for i, key in ipairs(KEYS) do
                        local holder = redis.call('GET', key)
                        if not holder then
                            redis.call('SET', key, userId, 'EX', ttl)
                            table.insert(result, i)
                        else
                            redis.call('EXPIRE', key, ttl)
                        end
                    end
                    return result
                    """,
            List.class);

    private static final DefaultRedisScript<Long> RELEASE_IF_OWNER_SCRIPT = new DefaultRedisScript<>(
            """
                    local holder = redis.call('GET', KEYS[1])
                    if not holder then return 0 end
                    if holder ~= ARGV[1] then return -1 end
                    redis.call('DEL', KEYS[1])
                    return 1
                    """,
            Long.class);

    private static final DefaultRedisScript<Long> EXTEND_IF_OWNER_SCRIPT = new DefaultRedisScript<>(
            """
                    local holder = redis.call('GET', KEYS[1])
                    if holder and holder == ARGV[1] then
                        redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2]))
                        return 1
                    end
                    return 0
                    """,
            Long.class);

    private final RedisTemplate<String, Object> redisTemplate;
    private final SeatMapBroadcastService broadcastService;

    @Value("${cinebook.seat-lock.ttl-minutes:5}")
    private long lockTtlMinutes;

    public void lockSeats(UUID showId, List<UUID> seatIds, UUID userId) {
        if (seatIds == null || seatIds.isEmpty())
            return;

        List<UUID> sorted = seatIds.stream().distinct().sorted().toList();
        List<String> keys = sorted.stream().map(id -> buildKey(showId, id)).toList();
        long ttlSeconds = TimeUnit.MINUTES.toSeconds(lockTtlMinutes);

        List<?> result = redisTemplate.execute(ATOMIC_LOCK_SCRIPT, keys, userId.toString(), ttlSeconds);
        if (result == null || result.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Failed to acquire seat locks");
        }

        if (((Number) result.get(0)).longValue() == 0L) {
            UUID conflictSeat = sorted.get(((Number) result.get(1)).intValue() - 1);
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Seat " + conflictSeat + " is currently held by another user.");
        }

        List<UUID> newlyLocked = new ArrayList<>();
        for (int i = 1; i < result.size(); i++) {
            newlyLocked.add(sorted.get(((Number) result.get(i)).intValue() - 1));
        }
        newlyLocked.forEach(id -> broadcastService.broadcastSeatStatus(showId, id, "LOCKED"));
    }

    public void extendLocks(UUID showId, List<UUID> seatIds, UUID userId) {
        if (seatIds == null || seatIds.isEmpty() || userId == null)
            return;
        long ttlSeconds = TimeUnit.MINUTES.toSeconds(lockTtlMinutes);
        for (UUID seatId : seatIds.stream().distinct().toList()) {
            redisTemplate.execute(EXTEND_IF_OWNER_SCRIPT, List.of(buildKey(showId, seatId)), userId.toString(),
                    ttlSeconds);
        }
    }

    public void releaseSeats(UUID showId, List<UUID> seatIds, UUID userId) {
        for (UUID seatId : seatIds) {
            Long res = redisTemplate.execute(RELEASE_IF_OWNER_SCRIPT, List.of(buildKey(showId, seatId)),
                    userId.toString());
            if (Long.valueOf(-1L).equals(res)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not hold lock on seat " + seatId);
            }
            if (Long.valueOf(1L).equals(res)) {
                broadcastService.broadcastSeatStatus(showId, seatId, "AVAILABLE");
            }
        }
    }

    public void releaseSeatsIfOwned(UUID showId, List<UUID> seatIds, UUID userId) {
        if (seatIds == null || userId == null)
            return;
        for (UUID seatId : seatIds) {
            Long res = redisTemplate.execute(RELEASE_IF_OWNER_SCRIPT, List.of(buildKey(showId, seatId)),
                    userId.toString());
            if (Long.valueOf(1L).equals(res)) {
                broadcastService.broadcastSeatStatus(showId, seatId, "AVAILABLE");
            }
        }
    }

    public void broadcastBooked(UUID showId, List<UUID> seatIds) {
        seatIds.forEach(id -> broadcastService.broadcastSeatStatus(showId, id, "BOOKED"));
    }

    public void broadcastAvailable(UUID showId, List<UUID> seatIds) {
        seatIds.forEach(id -> broadcastService.broadcastSeatStatus(showId, id, "AVAILABLE"));
    }

    public boolean isSeatLocked(UUID showId, UUID seatId) {
        return Boolean.TRUE.equals(redisTemplate.hasKey(buildKey(showId, seatId)));
    }

    public Set<UUID> getLockedSeatIds(UUID showId) {
        Set<UUID> result = new HashSet<>();
        String pattern = LOCK_PREFIX + showId + SEAT_PART + "*";
        var keys = redisTemplate.keys(pattern);
        if (keys == null)
            return result;
        for (String key : keys) {
            int separator = key.lastIndexOf(SEAT_PART);
            if (separator >= 0) {
                try {
                    result.add(UUID.fromString(key.substring(separator + SEAT_PART.length())));
                } catch (IllegalArgumentException ignored) {
                }
            }
        }
        return result;
    }

    public Long getLockTtl(UUID showId, UUID seatId) {
        return redisTemplate.getExpire(buildKey(showId, seatId), TimeUnit.SECONDS);
    }

    private String buildKey(UUID showId, UUID seatId) {
        return LOCK_PREFIX + showId + SEAT_PART + seatId;
    }
}
