package com.cinebook.booking.config;

import com.cinebook.booking.client.CatalogClient;
import com.cinebook.booking.client.PaymentClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.support.RestClientAdapter;
import org.springframework.web.service.invoker.HttpServiceProxyFactory;

import java.time.Duration;

@Configuration
public class ServiceClientsConfig {

    @Bean
    public CatalogClient catalogClient(@Value("${services.catalog.url}") String catalogUrl) {
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory();
        factory.setReadTimeout(Duration.ofSeconds(3));
        RestClient client = RestClient.builder().baseUrl(catalogUrl).requestFactory(factory).build();
        return HttpServiceProxyFactory.builderFor(RestClientAdapter.create(client)).build().createClient(CatalogClient.class);
    }

    @Bean
    public PaymentClient paymentClient(@Value("${services.payment.url}") String paymentUrl) {
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory();
        factory.setReadTimeout(Duration.ofSeconds(5));
        RestClient client = RestClient.builder().baseUrl(paymentUrl).requestFactory(factory).build();
        return HttpServiceProxyFactory.builderFor(RestClientAdapter.create(client)).build().createClient(PaymentClient.class);
    }
}

