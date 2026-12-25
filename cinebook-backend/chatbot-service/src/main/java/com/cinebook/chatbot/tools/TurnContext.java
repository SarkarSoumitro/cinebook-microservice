package com.cinebook.chatbot.tools;

import com.fasterxml.jackson.databind.JsonNode;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Everything gathered during ONE chat turn. Cards are built only from data the tools really fetched
 * (never from model-written values), so titles, prices and links cannot be invented.
 */
public class TurnContext {
    public final String userId;
    public final String jwt;
    public final Map<String, JsonNode> movies = new LinkedHashMap<>();
    public final Map<String, JsonNode> shows = new LinkedHashMap<>();
    public final Map<String, JsonNode> bookings = new LinkedHashMap<>();
    public final List<String> cardMovieIds = new ArrayList<>();
    public final List<String> cardShowIds = new ArrayList<>();
    public final List<String> cardBookingIds = new ArrayList<>();
    public final List<String> suggestions = new ArrayList<>();
    public boolean needsLogin;

    public TurnContext(String userId, String jwt) {
        this.userId = userId;
        this.jwt = jwt;
    }

    public boolean signedIn() {
        return jwt != null && userId != null;
    }
}
