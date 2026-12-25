package com.cinebook.notification.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private static final int MAX_ATTEMPTS = 3;

    private final JavaMailSender mailSender;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${cinebook.mail.from:onboarding@resend.dev}")
    private String mailFrom;

    public void send(String to, String subject, String body) {
        if (to == null || to.isBlank()) {
            log.warn("[EMAIL] Skipping email '{}' — recipient address is empty", subject);
            return;
        }
        // Local catchers (Mailpit/localhost) need no credentials. Any real
        // provider (Gmail/Resend SMTP) requires MAIL_USERNAME to be set.
        if ((mailUsername == null || mailUsername.isBlank()) && !isLocalCatcher()) {
            log.info("[EMAIL-DEV-FALLBACK] MAIL_USERNAME not configured. Would send to {}: [{}] {}", to, subject, body);
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailFrom);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);

        Exception lastError = null;
        for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            try {
                mailSender.send(message);
                log.info("[EMAIL] Sent '{}' to {} (attempt {})", subject, to, attempt);
                return;
            } catch (Exception e) {
                lastError = e;
                log.warn("[EMAIL] Attempt {}/{} to {} failed: {}", attempt, MAX_ATTEMPTS, to, e.getMessage());
                if (attempt < MAX_ATTEMPTS) {
                    try {
                        Thread.sleep(1000L * attempt);
                    } catch (InterruptedException interrupted) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
            }
        }
        log.warn("[EMAIL] Could not send to {} after {} attempts ({}). Body logged:\n{}", to, MAX_ATTEMPTS,
            lastError == null ? "unknown" : lastError.getMessage(), body);
    }

    private boolean isLocalCatcher() {
        return mailHost != null && (mailHost.contains("mailpit")
            || mailHost.contains("localhost") || mailHost.startsWith("127."));
    }
}
