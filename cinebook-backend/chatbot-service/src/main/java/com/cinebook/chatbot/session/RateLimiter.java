package com.cinebook.chatbot.session;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;

/** Fixed-window limiter: N messages per minute per user (or per IP for guests). */
@Component
public class RateLimiter {
    private final StringRedisTemplate redis;
    private final int limit;

    public RateLimiter(StringRedisTemplate redis, @Value("${chat.rate-limit-per-minute}") int limit) {
        this.redis = redis;
        this.limit = limit;
    }

    public boolean allow(String subject) {
        try {
            String key = "chatrate:" + subject;
            Long count = redis.opsForValue().increment(key);
            if (count != null && count == 1L) redis.expire(key, Duration.ofMinutes(1));
            return count == null || count <= limit;
        } catch (Exception e) {
            return true; // fail open: Redis trouble must not take the chatbot down
        }
    }
}
