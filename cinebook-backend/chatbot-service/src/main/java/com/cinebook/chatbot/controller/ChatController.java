package com.cinebook.chatbot.controller;

import com.cinebook.chatbot.ChatUnavailableException;
import com.cinebook.chatbot.model.ChatModels.ChatRequest;
import com.cinebook.chatbot.model.ChatModels.ChatResponse;
import com.cinebook.chatbot.security.JwtAuthenticationFilter;
import com.cinebook.chatbot.service.ChatService;
import com.cinebook.chatbot.session.RateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/chat")
public class ChatController {
    private static final Logger log = LoggerFactory.getLogger(ChatController.class);
    private static final Pattern SESSION_ID = Pattern.compile("^[A-Za-z0-9-]{8,64}$");

    private final ChatService chatService;
    private final RateLimiter rateLimiter;
    private final int maxLength;

    public ChatController(ChatService chatService, RateLimiter rateLimiter,
                          @Value("${chat.max-message-length}") int maxLength) {
        this.chatService = chatService;
        this.rateLimiter = rateLimiter;
        this.maxLength = maxLength;
    }

    @PostMapping
    public ResponseEntity<ChatResponse> chat(@RequestBody ChatRequest body, HttpServletRequest req) {
        String message = body.message() == null ? "" : body.message().strip();
        if (message.isEmpty()) return reply(HttpStatus.BAD_REQUEST, "Please type a message.");
        if (message.length() > maxLength) {
            return reply(HttpStatus.BAD_REQUEST, "Please keep your message under " + maxLength + " characters.");
        }
        if (body.sessionId() == null || !SESSION_ID.matcher(body.sessionId()).matches()) {
            return reply(HttpStatus.BAD_REQUEST, "Invalid chat session.");
        }

        String userId = (String) req.getAttribute(JwtAuthenticationFilter.ATTR_USER_ID);
        String jwt = (String) req.getAttribute(JwtAuthenticationFilter.ATTR_JWT);
        String subject = userId != null ? "u:" + userId : "ip:" + clientIp(req);

        if (!rateLimiter.allow(subject)) {
            return reply(HttpStatus.TOO_MANY_REQUESTS, "You're sending messages too fast. Please wait a moment.");
        }
        try {
            // Session key is scoped by user so one person can never read another's conversation.
            String key = "chat:" + subject + ":" + body.sessionId();
            return ResponseEntity.ok(chatService.chat(key, message, userId, jwt));
        } catch (ChatUnavailableException e) {
            log.warn("Chat unavailable: {}", e.getMessage());
            return reply(HttpStatus.SERVICE_UNAVAILABLE,
                    "The assistant is unavailable right now. You can still browse movies and showtimes on the site.");
        } catch (Exception e) {
            log.error("Chat failed", e);
            return reply(HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong. Please try again.");
        }
    }

    @DeleteMapping("/{sessionId}")
    public ResponseEntity<Void> reset(@PathVariable String sessionId, HttpServletRequest req) {
        if (!SESSION_ID.matcher(sessionId).matches()) return ResponseEntity.badRequest().build();
        String userId = (String) req.getAttribute(JwtAuthenticationFilter.ATTR_USER_ID);
        String subject = userId != null ? "u:" + userId : "ip:" + clientIp(req);
        chatService.reset("chat:" + subject + ":" + sessionId);
        return ResponseEntity.noContent().build();
    }

    private static String clientIp(HttpServletRequest req) {
        String real = req.getHeader("X-Real-IP");
        return real != null && !real.isBlank() ? real : req.getRemoteAddr();
    }

    private static ResponseEntity<ChatResponse> reply(HttpStatus status, String text) {
        return ResponseEntity.status(status).body(ChatResponse.textOnly(text));
    }
}
