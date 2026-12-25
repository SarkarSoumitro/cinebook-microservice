package com.cinebook.notification.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String BOOKING_EXCHANGE = "cinebook.booking.exchange";
    public static final String BOOKING_CONFIRMED_QUEUE = "cinebook.booking.confirmed";
    public static final String BOOKING_CANCELLED_QUEUE = "cinebook.booking.cancelled";
    public static final String BOOKING_EXPIRED_QUEUE = "cinebook.booking.expired";
    public static final String WAITLIST_NOTIFIED_QUEUE = "cinebook.waitlist.notified";
    public static final String USER_REGISTERED_QUEUE = "cinebook.user.registered";

    public static final String BOOKING_CONFIRMED_KEY = "booking.confirmed";
    public static final String BOOKING_CANCELLED_KEY = "booking.cancelled";
    public static final String BOOKING_EXPIRED_KEY = "booking.expired";
    public static final String WAITLIST_NOTIFIED_KEY = "waitlist.notified";
    public static final String USER_REGISTERED_KEY = "user.registered";

    @Bean
    public TopicExchange bookingExchange() {
        return ExchangeBuilder.topicExchange(BOOKING_EXCHANGE).durable(true).build();
    }

    @Bean
    public Queue bookingConfirmedQueue() {
        return QueueBuilder.durable(BOOKING_CONFIRMED_QUEUE).build();
    }

    @Bean
    public Queue bookingCancelledQueue() {
        return QueueBuilder.durable(BOOKING_CANCELLED_QUEUE).build();
    }

    @Bean
    public Queue bookingExpiredQueue() {
        return QueueBuilder.durable(BOOKING_EXPIRED_QUEUE).build();
    }

    @Bean
    public Queue waitlistNotifiedQueue() {
        return QueueBuilder.durable(WAITLIST_NOTIFIED_QUEUE).build();
    }

    @Bean
    public Queue userRegisteredQueue() {
        return QueueBuilder.durable(USER_REGISTERED_QUEUE).build();
    }

    @Bean
    public Binding confirmedBinding(Queue bookingConfirmedQueue, TopicExchange bookingExchange) {
        return BindingBuilder.bind(bookingConfirmedQueue).to(bookingExchange).with(BOOKING_CONFIRMED_KEY);
    }

    @Bean
    public Binding cancelledBinding(Queue bookingCancelledQueue, TopicExchange bookingExchange) {
        return BindingBuilder.bind(bookingCancelledQueue).to(bookingExchange).with(BOOKING_CANCELLED_KEY);
    }

    @Bean
    public Binding expiredBinding(Queue bookingExpiredQueue, TopicExchange bookingExchange) {
        return BindingBuilder.bind(bookingExpiredQueue).to(bookingExchange).with(BOOKING_EXPIRED_KEY);
    }

    @Bean
    public Binding waitlistBinding(Queue waitlistNotifiedQueue, TopicExchange bookingExchange) {
        return BindingBuilder.bind(waitlistNotifiedQueue).to(bookingExchange).with(WAITLIST_NOTIFIED_KEY);
    }

    @Bean
    public Binding userRegisteredBinding(Queue userRegisteredQueue, TopicExchange bookingExchange) {
        return BindingBuilder.bind(userRegisteredQueue).to(bookingExchange).with(USER_REGISTERED_KEY);
    }

    @Bean
    public MessageConverter jacksonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}

