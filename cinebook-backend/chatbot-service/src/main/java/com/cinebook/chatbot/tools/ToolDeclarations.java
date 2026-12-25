package com.cinebook.chatbot.tools;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

/** Gemini function declarations for the tools in {@link ToolExecutor}. */
@Component
public class ToolDeclarations {
    private static final String JSON = """
        [{"functionDeclarations":[
          {"name":"search_movies",
           "description":"Search the movies that are currently showing. All filters are optional.",
           "parameters":{"type":"object","properties":{
             "query":{"type":"string","description":"Words from the title or description"},
             "genre":{"type":"string","description":"e.g. Thriller, Drama, Sci-Fi, Comedy, Action"},
             "language":{"type":"string","description":"e.g. English, Bengali, Hindi"},
             "maxPrice":{"type":"number","description":"Maximum ticket price in dollars"}}}},
          {"name":"get_movie",
           "description":"Get details of one movie by its movieId (taken from a previous tool result).",
           "parameters":{"type":"object","properties":{"movieId":{"type":"string"}},"required":["movieId"]}},
          {"name":"get_showtimes",
           "description":"List upcoming showtimes with theater, screen, time and ticket price. Filter by movie and/or date.",
           "parameters":{"type":"object","properties":{
             "movieId":{"type":"string","description":"movieId from a previous tool result"},
             "date":{"type":"string","description":"YYYY-MM-DD"},
             "maxPrice":{"type":"number"}}}},
          {"name":"get_my_bookings",
           "description":"List the signed-in user's own bookings. Only works when the user is signed in.",
           "parameters":{"type":"object","properties":{}}},
          {"name":"show_cards",
           "description":"Display visual cards in the chat for items already returned by other tools. Call it once, right before your final answer, whenever you recommend or list specific movies, showtimes or bookings. Use only ids from tool results.",
           "parameters":{"type":"object","properties":{
             "movieIds":{"type":"array","items":{"type":"string"},"description":"max 4"},
             "showIds":{"type":"array","items":{"type":"string"},"description":"max 5"},
             "bookingIds":{"type":"array","items":{"type":"string"},"description":"max 5"},
             "suggestions":{"type":"array","items":{"type":"string"},"description":"up to 3 short follow-up questions the user could ask next"}}}}
        ]}]
        """;

    private final JsonNode tools;

    public ToolDeclarations(ObjectMapper mapper) throws Exception {
        this.tools = mapper.readTree(JSON);
    }

    public JsonNode tools() {
        return tools;
    }
}
