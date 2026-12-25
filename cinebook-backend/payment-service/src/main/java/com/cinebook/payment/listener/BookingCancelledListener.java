package com.cinebook.payment.listener;

import com.cinebook.payment.service.PaymentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.ExchangeBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@Slf4j
public class BookingCancelledListener {

    private final PaymentService paymentService;

    @Bean
    public Queue paymentRefundQueue() {
        return QueueBuilder.durable("cinebook.payment.refund").build();
    }

    // Self-declare the exchange/binding (idempotent) instead of relying solely on
    // booking-service to create them — refunds must work even if booking restarts later.
    @Bean
    public TopicExchange bookingExchange() {
        return ExchangeBuilder.topicExchange("cinebook.booking.exchange").durable(true).build();
    }

    @Bean
    public Binding paymentRefundBinding(Queue paymentRefundQueue, TopicExchange bookingExchange) {
        return BindingBuilder.bind(paymentRefundQueue).to(bookingExchange).with("booking.cancelled");
    }

    @Bean
    public MessageConverter jacksonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @RabbitListener(queues = "cinebook.payment.refund")
    public void onBookingCancelled(Map<String, Object> event) {
        Object idObj = event.get("bookingId");
        if (idObj != null) {
            paymentService.refundByBookingId(UUID.fromString(idObj.toString()));
        }
    }
}

