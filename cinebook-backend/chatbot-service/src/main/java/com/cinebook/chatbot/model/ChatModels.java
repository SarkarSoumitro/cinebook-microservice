package com.cinebook.chatbot.model;

import java.util.List;
import java.util.Map;

public final class ChatModels {
    private ChatModels() {}

    public record ChatRequest(String sessionId, String message) {}

    /** One UI action button on a card; "to" is always an internal route. */
    public record Action(String label, String to) {}

    /** A card rendered by the frontend. "type" is movie | showtime | booking; data is built server-side. */
    public record Card(String type, Map<String, Object> data, List<Action> actions) {}

    public record ChatResponse(String text, List<Card> cards, List<String> suggestions, boolean needsLogin) {
        public static ChatResponse textOnly(String text) {
            return new ChatResponse(text, List.of(), List.of(), false);
        }
    }

    public record Turn(String role, String text) {}
}
