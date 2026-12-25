package com.cinebook.auth.config;

import org.springframework.amqp.core.ExchangeBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Declares the shared booking topic exchange (also declared by booking/notification/
 * catalog services) so auth can publish {@code user.registered} events that
 * notification-service consumes to send the welcome email.
 */
@Configuration
public class RabbitMQConfig {

    public static final String BOOKING_EXCHANGE = "cinebook.booking.exchange";
    public static final String USER_REGISTERED_KEY = "user.registered";

    @Bean
    public TopicExchange bookingExchange() {
        return ExchangeBuilder.topicExchange(BOOKING_EXCHANGE).durable(true).build();
    }

    @Bean
    public MessageConverter jacksonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
