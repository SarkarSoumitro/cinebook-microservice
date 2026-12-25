package com.cinebook.chatbot.session;

import com.cinebook.chatbot.model.ChatModels.Turn;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

/** Short-lived conversation memory (plain user/model text turns only) kept in Redis. */
@Component
public class SessionStore {
    private final StringRedisTemplate redis;
    private final ObjectMapper mapper;
    private final int maxTurns;
    private final Duration ttl;

    public SessionStore(StringRedisTemplate redis, ObjectMapper mapper,
                        @Value("${chat.history-turns}") int maxTurns,
                        @Value("${chat.history-ttl-minutes}") long ttlMinutes) {
        this.redis = redis;
        this.mapper = mapper;
        this.maxTurns = maxTurns;
        this.ttl = Duration.ofMinutes(ttlMinutes);
    }

    public List<Turn> load(String key) {
        try {
            String json = redis.opsForValue().get(key);
            if (json == null) return new ArrayList<>();
            return new ArrayList<>(mapper.readValue(json, new TypeReference<List<Turn>>() {}));
        } catch (Exception e) {
            return new ArrayList<>(); // memory is best-effort; chat still works without Redis
        }
    }

    public void save(String key, List<Turn> turns) {
        try {
            List<Turn> trimmed = turns.size() > maxTurns ? turns.subList(turns.size() - maxTurns, turns.size()) : turns;
            redis.opsForValue().set(key, mapper.writeValueAsString(trimmed), ttl);
        } catch (Exception ignored) {
            // best-effort
        }
    }

    public void clear(String key) {
        try { redis.delete(key); } catch (Exception ignored) { }
    }
}
