package com.cinebook.booking.client;

import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.service.annotation.HttpExchange;
import org.springframework.web.service.annotation.PostExchange;

import java.math.BigDecimal;
import java.util.UUID;

@HttpExchange("/internal/payments")
public interface PaymentClient {

    record ChargeRequest(UUID bookingId, String bookingReference, BigDecimal amount,
            String idempotencyKey, String paymentMethod) {
    }

    record ChargeResponse(UUID paymentId, String status, String providerTransactionId, String failureReason) {
    }

    @PostExchange("/charge")
    ChargeResponse charge(@RequestBody ChargeRequest request);
}
