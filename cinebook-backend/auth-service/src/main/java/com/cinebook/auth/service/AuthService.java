package com.cinebook.auth.service;

import com.cinebook.auth.config.RabbitMQConfig;
import com.cinebook.auth.entity.RefreshToken;
import com.cinebook.auth.entity.User;
import com.cinebook.auth.repository.RefreshTokenRepository;
import com.cinebook.auth.repository.UserRepository;
import com.cinebook.auth.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final RabbitTemplate rabbitTemplate;

    @Value("${jwt.refresh-token-expiry-ms:604800000}")
    private long refreshTokenExpiryMs;

    @Transactional
    public Map<String, Object> register(String name, String email, String password) {
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        User user = userRepository.save(User.builder()
            .name(name)
            .email(email.toLowerCase())
            .passwordHash(passwordEncoder.encode(password))
            .role("CUSTOMER")
            .build());
        Map<String, Object> tokens = issueTokens(user);
        publishUserRegistered(user);
        return tokens;
    }

    // Sent only after the registration transaction commits, so a welcome email
    // never goes out for a rolled-back signup. notification-service consumes
    // `user.registered` and emails the new user.
    private void publishUserRegistered(User user) {
        Runnable publish = () -> {
            try {
                rabbitTemplate.convertAndSend(
                    RabbitMQConfig.BOOKING_EXCHANGE,
                    RabbitMQConfig.USER_REGISTERED_KEY,
                    Map.of(
                        "userId", user.getId().toString(),
                        "name", user.getName(),
                        "userEmail", user.getEmail()));
            } catch (Exception e) {
                log.warn("Could not publish user.registered for {}: {}", user.getEmail(), e.getMessage());
            }
        };
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    publish.run();
                }
            });
        } else {
            publish.run();
        }
    }

    @Transactional
    public Map<String, Object> login(String email, String password) {
        User user = userRepository.findByEmail(email.toLowerCase())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        return issueTokens(user);
    }

    @Transactional
    public Map<String, Object> refresh(String tokenValue) {
        RefreshToken existing = refreshTokenRepository.findByToken(tokenValue)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));

        if (existing.isRevoked() || existing.getExpiresAt().isBefore(LocalDateTime.now())) {
            // Replay detection: revoke all tokens for this user
            refreshTokenRepository.revokeAllForUser(existing.getUser().getId());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token expired or revoked");
        }

        existing.setRevoked(true);
        refreshTokenRepository.save(existing);
        return issueTokens(existing.getUser());
    }

    private Map<String, Object> issueTokens(User user) {
        String accessToken = jwtTokenProvider.generateAccessToken(user.getEmail(), user.getRole(), user.getId());
        String refreshTokenValue = UUID.randomUUID().toString();
        refreshTokenRepository.save(RefreshToken.builder()
            .user(user)
            .token(refreshTokenValue)
            .expiresAt(LocalDateTime.now().plusSeconds(refreshTokenExpiryMs / 1000))
            .build());

        return Map.of(
            "accessToken", accessToken,
            "refreshToken", refreshTokenValue,
            "userId", user.getId().toString(),
            "email", user.getEmail(),
            "role", user.getRole()
        );
    }

    /** Public user profile for the admin console — never exposes password hashes. */
    public record UserSummary(UUID id, String name, String email, String role,
                              boolean enabled, LocalDateTime createdAt) {}

    @Transactional(readOnly = true)
    public List<UserSummary> listUsers() {
        return userRepository.findAllByOrderByCreatedAtAsc().stream()
            .map(u -> new UserSummary(u.getId(), u.getName(), u.getEmail(), u.getRole(),
                u.isEnabled(), u.getCreatedAt()))
            .toList();
    }

    @Scheduled(cron = "0 0 2 * * ?")
    @Transactional
    public void cleanupOldTokens() {
        refreshTokenRepository.deleteExpiredAndRevoked(LocalDateTime.now().minusDays(1));
    }
}

