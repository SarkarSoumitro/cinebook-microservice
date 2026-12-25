package com.cinebook.chatbot.tools;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.stream.StreamSupport;

/** Read-only tools the model may call. Each one queries an existing Cinebook service. */
@Component
public class ToolExecutor {
    private static final Logger log = LoggerFactory.getLogger(ToolExecutor.class);
    private static final int MAX_MOVIES = 8;
    private static final int MAX_SHOWS = 12;
    private static final int MAX_BOOKINGS = 10;

    private final ObjectMapper mapper;
    private final RestClient catalog;
    private final RestClient booking;

    public ToolExecutor(ObjectMapper mapper,
                        @Value("${services.catalog-url}") String catalogUrl,
                        @Value("${services.booking-url}") String bookingUrl) {
        this.mapper = mapper;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(10));
        this.catalog = RestClient.builder().baseUrl(catalogUrl).requestFactory(factory).build();
        this.booking = RestClient.builder().baseUrl(bookingUrl).requestFactory(factory).build();
    }

    public ObjectNode execute(String name, JsonNode args, TurnContext ctx) {
        try {
            return switch (name) {
                case "search_movies" -> searchMovies(args, ctx);
                case "get_movie" -> getMovie(args, ctx);
                case "get_showtimes" -> getShowtimes(args, ctx);
                case "get_my_bookings" -> getMyBookings(ctx);
                case "show_cards" -> showCards(args, ctx);
                default -> error("Unknown tool: " + name);
            };
        } catch (Exception e) {
            log.warn("Tool {} failed: {}", name, e.getClass().getSimpleName());
            return error("The " + name + " service is temporarily unavailable.");
        }
    }

    // ---- tools ---------------------------------------------------------------------------

    private ObjectNode searchMovies(JsonNode args, TurnContext ctx) {
        String query = text(args, "query").toLowerCase(Locale.ROOT);
        String genre = text(args, "genre").toLowerCase(Locale.ROOT);
        String language = text(args, "language").toLowerCase(Locale.ROOT);
        BigDecimal maxPrice = decimal(args, "maxPrice");

        JsonNode all = catalog.get().uri("/api/movies").retrieve().body(JsonNode.class);
        ArrayNode out = mapper.createArrayNode();
        for (JsonNode m : iterable(all)) {
            if (!query.isEmpty() && !(m.path("title").asText("").toLowerCase(Locale.ROOT).contains(query)
                    || m.path("description").asText("").toLowerCase(Locale.ROOT).contains(query))) continue;
            if (!genre.isEmpty() && !m.path("genre").asText("").toLowerCase(Locale.ROOT).contains(genre)) continue;
            if (!language.isEmpty() && !m.path("language").asText("").toLowerCase(Locale.ROOT).contains(language)) continue;
            if (maxPrice != null && m.hasNonNull("ticketPrice") && m.path("ticketPrice").decimalValue().compareTo(maxPrice) > 0) continue;
            if (out.size() >= MAX_MOVIES) break;
            ctx.movies.put(m.path("id").asText(), m);
            out.add(movieSummary(m));
        }
        ObjectNode res = mapper.createObjectNode();
        res.set("movies", out);
        res.put("count", out.size());
        return res;
    }

    private ObjectNode getMovie(JsonNode args, TurnContext ctx) {
        String id = uuid(args, "movieId");
        if (id == null) return error("movieId must be a valid id taken from a previous tool result.");
        JsonNode m = catalog.get().uri("/api/movies/{id}", id).retrieve().body(JsonNode.class);
        if (m == null || m.isMissingNode()) return error("Movie not found.");
        ctx.movies.put(id, m);
        ObjectNode res = mapper.createObjectNode();
        res.set("movie", movieSummary(m));
        return res;
    }

    private ObjectNode getShowtimes(JsonNode args, TurnContext ctx) {
        String movieId = uuid(args, "movieId");
        LocalDate date = null;
        String dateText = text(args, "date");
        if (!dateText.isEmpty()) {
            try { date = LocalDate.parse(dateText); } catch (Exception e) { return error("date must be YYYY-MM-DD."); }
        }
        BigDecimal maxPrice = decimal(args, "maxPrice");

        JsonNode all = movieId != null
                ? catalog.get().uri("/api/shows?movieId={id}", movieId).retrieve().body(JsonNode.class)
                : catalog.get().uri("/api/shows").retrieve().body(JsonNode.class);

        LocalDateTime now = LocalDateTime.now();
        final LocalDate wantedDate = date;
        List<JsonNode> matching = StreamSupport.stream(iterable(all).spliterator(), false)
                .filter(s -> !"CANCELLED".equalsIgnoreCase(s.path("status").asText()))
                .filter(s -> {
                    LocalDateTime start = parse(s.path("startTime").asText());
                    if (start == null) return false;
                    if (wantedDate != null) return start.toLocalDate().equals(wantedDate);
                    return start.isAfter(now);
                })
                .filter(s -> maxPrice == null || s.path("basePrice").decimalValue().compareTo(maxPrice) <= 0)
                .sorted(Comparator.comparing((JsonNode s) -> parse(s.path("startTime").asText())))
                .limit(MAX_SHOWS)
                .toList();

        ArrayNode out = mapper.createArrayNode();
        for (JsonNode s : matching) {
            ctx.shows.put(s.path("id").asText(), s);
            ObjectNode o = mapper.createObjectNode();
            o.put("showId", s.path("id").asText());
            o.put("movieId", s.path("movieId").asText());
            o.put("movieTitle", s.path("movieTitle").asText());
            o.put("theater", s.path("theaterName").asText());
            o.put("screen", s.path("screenName").asText());
            o.put("startTime", s.path("startTime").asText());
            o.put("price", s.path("basePrice").decimalValue());
            out.add(o);
        }
        ObjectNode res = mapper.createObjectNode();
        res.set("showtimes", out);
        res.put("count", out.size());
        return res;
    }

    private ObjectNode getMyBookings(TurnContext ctx) {
        if (!ctx.signedIn()) {
            ctx.needsLogin = true;
            return error("NOT_SIGNED_IN: tell the user to sign in to see their bookings.");
        }
        JsonNode all = booking.get().uri("/api/bookings/my")
                .header("Authorization", "Bearer " + ctx.jwt)
                .retrieve().body(JsonNode.class);
        ArrayNode out = mapper.createArrayNode();
        for (JsonNode b : iterable(all)) {
            if (out.size() >= MAX_BOOKINGS) break;
            ctx.bookings.put(b.path("id").asText(), b);
            ObjectNode o = mapper.createObjectNode();
            o.put("bookingId", b.path("id").asText());
            o.put("reference", b.path("bookingReference").asText());
            o.put("movieTitle", b.path("movieTitle").asText());
            o.put("theater", b.path("theaterName").asText());
            o.put("showTime", b.path("showTime").asText());
            o.put("status", b.path("status").asText());
            o.put("total", b.path("totalAmount").decimalValue());
            out.add(o);
        }
        ObjectNode res = mapper.createObjectNode();
        res.set("bookings", out);
        res.put("count", out.size());
        return res;
    }

    /** Terminal-style tool: records which fetched items to show as cards. Unknown ids are ignored later. */
    private ObjectNode showCards(JsonNode args, TurnContext ctx) {
        addIds(args.path("movieIds"), ctx.cardMovieIds, 4);
        addIds(args.path("showIds"), ctx.cardShowIds, 5);
        addIds(args.path("bookingIds"), ctx.cardBookingIds, 5);
        for (JsonNode s : iterable(args.path("suggestions"))) {
            String t = s.asText("").strip();
            if (!t.isEmpty() && t.length() <= 40 && ctx.suggestions.size() < 3) ctx.suggestions.add(t);
        }
        ObjectNode res = mapper.createObjectNode();
        res.put("ok", true);
        return res;
    }

    // ---- helpers -------------------------------------------------------------------------

    private ObjectNode movieSummary(JsonNode m) {
        ObjectNode o = mapper.createObjectNode();
        o.put("movieId", m.path("id").asText());
        o.put("title", m.path("title").asText());
        o.put("genre", m.path("genre").asText());
        o.put("language", m.path("language").asText());
        o.put("durationMinutes", m.path("durationMinutes").asInt());
        o.put("rating", m.path("rating").asText(""));
        o.put("certificate", m.path("censorRating").asText(""));
        if (m.hasNonNull("ticketPrice")) o.put("ticketPrice", m.path("ticketPrice").decimalValue());
        String d = m.path("description").asText("");
        o.put("description", d.length() > 200 ? d.substring(0, 200) + "..." : d);
        return o;
    }

    private static void addIds(JsonNode node, List<String> target, int max) {
        for (JsonNode n : iterable(node)) {
            String id = n.asText("");
            if (!id.isEmpty() && !target.contains(id) && target.size() < max) target.add(id);
        }
    }

    private static Iterable<JsonNode> iterable(JsonNode node) {
        return node != null && node.isArray() ? node : List.<JsonNode>of();
    }

    private static String text(JsonNode args, String field) {
        return args.path(field).asText("").strip();
    }

    private static BigDecimal decimal(JsonNode args, String field) {
        return args.hasNonNull(field) && args.path(field).isNumber() ? args.path(field).decimalValue() : null;
    }

    /** Returns the id only if it is a well-formed UUID, so model text can never become a URL path. */
    private static String uuid(JsonNode args, String field) {
        String v = text(args, field);
        if (v.isEmpty()) return null;
        try { return UUID.fromString(v).toString(); } catch (IllegalArgumentException e) { return null; }
    }

    static LocalDateTime parse(String s) {
        try { return LocalDateTime.parse(s); } catch (Exception ignored) { }
        try { return OffsetDateTime.parse(s).toLocalDateTime(); } catch (Exception ignored) { }
        return null;
    }

    private ObjectNode error(String message) {
        ObjectNode o = mapper.createObjectNode();
        o.put("error", message);
        return o;
    }
}
