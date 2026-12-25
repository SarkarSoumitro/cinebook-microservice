package com.cinebook.booking.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String BOOKING_EXCHANGE = "cinebook.booking.exchange";
    public static final String BOOKING_CONFIRMED_KEY = "booking.confirmed";
    public static final String BOOKING_CANCELLED_KEY = "booking.cancelled";
    public static final String BOOKING_EXPIRED_KEY = "booking.expired";
    public static final String SHOW_CANCELLED_KEY = "show.cancelled";
    public static final String SHOW_CANCELLED_QUEUE = "cinebook.booking.showcancelled";
    public static final String PAYMENT_REFUND_QUEUE = "cinebook.payment.refund";

    @Bean
    public TopicExchange bookingExchange() {
        return ExchangeBuilder.topicExchange(BOOKING_EXCHANGE).durable(true).build();
    }

    @Bean
    public Queue paymentRefundQueue() {
        return QueueBuilder.durable(PAYMENT_REFUND_QUEUE).build();
    }

    @Bean
    public Binding paymentRefundBinding(Queue paymentRefundQueue, TopicExchange bookingExchange) {
        return BindingBuilder.bind(paymentRefundQueue).to(bookingExchange).with(BOOKING_CANCELLED_KEY);
    }

    @Bean
    public Queue showCancelledQueue() {
        return QueueBuilder.durable(SHOW_CANCELLED_QUEUE).build();
    }

    @Bean
    public Binding showCancelledBinding(Queue showCancelledQueue, TopicExchange bookingExchange) {
        return BindingBuilder.bind(showCancelledQueue).to(bookingExchange).with(SHOW_CANCELLED_KEY);
    }

    @Bean
    public MessageConverter jacksonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}

