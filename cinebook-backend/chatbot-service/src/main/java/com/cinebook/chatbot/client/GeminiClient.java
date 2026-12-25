package com.cinebook.chatbot.client;

import com.cinebook.chatbot.ChatUnavailableException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.List;

/** Thin client for the Google AI Studio (Gemini) generateContent API with function calling. */
@Component
public class GeminiClient {
    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);

    private final ObjectMapper mapper;
    private final RestClient rest;
    private final String apiKey;
    private final String path;

    public GeminiClient(ObjectMapper mapper,
                        @Value("${gemini.api-key}") String apiKey,
                        @Value("${gemini.model}") String model,
                        @Value("${gemini.base-url}") String baseUrl,
                        @Value("${gemini.timeout-seconds}") int timeoutSeconds) {
        this.mapper = mapper;
        this.apiKey = apiKey;
        this.path = "/v1beta/models/" + model + ":generateContent";
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        this.rest = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    public JsonNode generate(String systemPrompt, List<JsonNode> contents, JsonNode tools) {
        if (!isConfigured()) {
            throw new ChatUnavailableException("GEMINI_API_KEY is not configured");
        }
        ObjectNode body = mapper.createObjectNode();
        body.putObject("systemInstruction").putArray("parts").addObject().put("text", systemPrompt);
        body.putArray("contents").addAll(contents);
        body.set("tools", tools);
        ObjectNode cfg = body.putObject("generationConfig");
        cfg.put("temperature", 0.3);
        cfg.put("maxOutputTokens", 1024);

        for (int attempt = 1; ; attempt++) {
            try {
                return rest.post().uri(path)
                        .header("x-goog-api-key", apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(JsonNode.class);
            } catch (HttpStatusCodeException e) {
                int status = e.getStatusCode().value();
                boolean retryable = status == 429 || status >= 500;
                log.warn("Gemini call failed: status={} attempt={}", status, attempt);
                if (retryable && attempt < 2) {
                    sleep(700);
                    continue;
                }
                throw new ChatUnavailableException("Gemini returned HTTP " + status, e);
            } catch (Exception e) {
                log.warn("Gemini call error: {}", e.getClass().getSimpleName());
                if (attempt < 2) {
                    sleep(700);
                    continue;
                }
                throw new ChatUnavailableException("Gemini call failed", e);
            }
        }
    }

    private static void sleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); }
    }
}
