package com.cinebook.booking.service;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SeatMapBroadcastService {

    private final SimpMessagingTemplate messagingTemplate;

    public void broadcastSeatStatus(UUID showId, UUID seatId, String status) {
        messagingTemplate.convertAndSend(
            "/topic/shows/" + showId + "/seats",
            Map.of("showId", showId.toString(), "seatId", seatId.toString(), "status", status)
        );
    }
}

