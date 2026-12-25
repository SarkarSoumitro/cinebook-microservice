package com.cinebook.chatbot;

import com.cinebook.chatbot.client.GeminiClient;
import com.cinebook.chatbot.model.ChatModels.ChatResponse;
import com.cinebook.chatbot.service.ChatService;
import com.cinebook.chatbot.session.SessionStore;
import com.cinebook.chatbot.tools.ToolDeclarations;
import com.cinebook.chatbot.tools.ToolExecutor;
import com.cinebook.chatbot.tools.TurnContext;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class ChatServiceTest {
    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void cardsComeOnlyFromFetchedToolData() throws Exception {
        GeminiClient gemini = mock(GeminiClient.class);
        ToolExecutor tools = mock(ToolExecutor.class);
        SessionStore sessions = mock(SessionStore.class);
        when(sessions.load(anyString())).thenReturn(new ArrayList<>());

        JsonNode callResponse = mapper.readTree("""
            {"candidates":[{"content":{"role":"model","parts":[
              {"functionCall":{"name":"search_movies","args":{"genre":"Thriller"}}}]}}]}""");
        JsonNode finalResponse = mapper.readTree("""
            {"candidates":[{"content":{"role":"model","parts":[{"text":"Here is a thriller."}]}}]}""");
        when(gemini.generate(anyString(), any(), any())).thenReturn(callResponse, finalResponse);

        JsonNode movie = mapper.readTree("""
            {"id":"m1","title":"Midnight Harbor","genre":"Thriller","language":"English",
             "durationMinutes":128,"rating":8.4,"censorRating":"PG-13","ticketPrice":12.5}""");
        when(tools.execute(anyString(), any(), any(TurnContext.class))).thenAnswer(inv -> {
            TurnContext ctx = inv.getArgument(2);
            ctx.movies.put("m1", movie);
            ctx.cardMovieIds.add("m1");
            ctx.cardMovieIds.add("invented-id"); // model-invented id must be ignored
            return mapper.createObjectNode().put("count", 1);
        });

        ChatService service = new ChatService(gemini, tools, new ToolDeclarations(mapper), sessions, mapper);
        ChatResponse res = service.chat("chat:ip:test:session-1", "thrillers?", null, null);

        assertEquals("Here is a thriller.", res.text());
        assertEquals(1, res.cards().size());
        assertEquals("movie", res.cards().get(0).type());
        assertEquals("Midnight Harbor", res.cards().get(0).data().get("title"));
        assertEquals("/movie/m1", res.cards().get(0).actions().get(0).to());
        verify(sessions).save(eq("chat:ip:test:session-1"), any());
    }

    @Test
    void fallsBackWhenModelReturnsNothing() throws Exception {
        GeminiClient gemini = mock(GeminiClient.class);
        SessionStore sessions = mock(SessionStore.class);
        when(sessions.load(anyString())).thenReturn(new ArrayList<>());
        when(gemini.generate(anyString(), any(), any())).thenReturn(mapper.readTree("{\"candidates\":[]}"));

        ChatService service = new ChatService(gemini, mock(ToolExecutor.class), new ToolDeclarations(mapper), sessions, mapper);
        ChatResponse res = service.chat("k", "hi", null, null);

        assertFalse(res.text().isBlank());
        assertTrue(res.cards().isEmpty());
    }
}
