package com.cinebook.chatbot;

/** The AI provider (or its configuration) is not usable right now; the user gets a friendly message. */
public class ChatUnavailableException extends RuntimeException {
    public ChatUnavailableException(String message) { super(message); }
    public ChatUnavailableException(String message, Throwable cause) { super(message, cause); }
}
