package com.cinebook.payment.controller;

import com.cinebook.payment.entity.Payment;
import com.cinebook.payment.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.UUID;

@RestController
@RequestMapping("/internal/payments")
@RequiredArgsConstructor
public class InternalPaymentController {

    private final PaymentService paymentService;

    public record ChargeRequest(UUID bookingId, String bookingReference, BigDecimal amount,
            String idempotencyKey, String paymentMethod) {
    }

    public record ChargeResponse(UUID paymentId, String status, String providerTransactionId, String failureReason) {
    }

    @PostMapping("/charge")
    public ChargeResponse charge(@RequestBody ChargeRequest req) {
        Payment p = paymentService.charge(req.bookingId(), req.bookingReference(), req.amount(),
                req.idempotencyKey(), req.paymentMethod());
        return new ChargeResponse(p.getId(), p.getStatus(), p.getProviderTransactionId(), p.getFailureReason());
    }
}
