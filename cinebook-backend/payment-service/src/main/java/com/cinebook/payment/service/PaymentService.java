package com.cinebook.payment.service;

import com.cinebook.payment.entity.Payment;
import com.cinebook.payment.repository.PaymentRepository;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentRepository paymentRepository;

    @Value("${payment.gateway.base-url:}")
    private String gatewayBaseUrl;

    @Value("${payment.gateway.api-key:}")
    private String gatewayApiKey;

    @Value("${payment.gateway.mode:mock}")
    private String gatewayMode;

    @CircuitBreaker(name = "paymentGateway", fallbackMethod = "chargeFallback")
    @Retry(name = "paymentGateway")
    public Payment charge(UUID bookingId, String bookingReference, BigDecimal amount,
            String idempotencyKey, String paymentMethod) {
        if (idempotencyKey != null) {
            var existing = paymentRepository.findByIdempotencyKey(idempotencyKey);
            if (existing.isPresent()) {
                return existing.get();
            }
        }

        if (!"mock".equalsIgnoreCase(gatewayMode)) {
            throw new IllegalStateException("Only mock payment gateway mode is allowed");
        }
        String provider = "MOCK_GATEWAY";
        Payment payment = paymentRepository.save(Payment.builder()
                .bookingId(bookingId)
                .bookingReference(bookingReference)
                .idempotencyKey(idempotencyKey)
                .amount(amount)
                .provider(provider)
                .status("INITIATED")
                .build());

        // External gateway call runs OUTSIDE any long-lived database transaction
        boolean forceFail = bookingReference != null && bookingReference.startsWith("FAILPAY");
        if (!forceFail) {
            payment.setStatus("SUCCESS");
            payment.setProviderTransactionId("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        } else {
            payment.setStatus("FAILED");
            payment.setFailureReason("Insufficient funds");
        }

        return paymentRepository.save(payment);
    }

    public Payment chargeFallback(UUID bookingId, String bookingReference, BigDecimal amount,
            String idempotencyKey, String paymentMethod, Throwable ex) {
        log.error("Payment circuit breaker open for booking {}: {}", bookingReference, ex.getMessage());
        return paymentRepository.save(Payment.builder()
                .bookingId(bookingId)
                .bookingReference(bookingReference)
                .idempotencyKey(idempotencyKey)
                .amount(amount)
                .provider("CIRCUIT_FALLBACK")
                .status("FAILED")
                .failureReason("Payment service unavailable: " + ex.getMessage())
                .build());
    }

    @Transactional
    public void refundByBookingId(UUID bookingId) {
        paymentRepository.findByBookingId(bookingId).ifPresent(p -> {
            if ("SUCCESS".equals(p.getStatus())) {
                p.setStatus("REFUNDED");
                paymentRepository.save(p);
                log.info("Refunded payment {} for booking {}", p.getId(), bookingId);
            }
        });
    }
}
