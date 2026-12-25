package com.cinebook.catalog.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;

@RestController
@RequestMapping("/api/media")
public class CloudinaryController {

    @Value("${cloudinary.cloud-name:}")
    private String cloudName;

    @Value("${cloudinary.api-key:}")
    private String apiKey;

    @Value("${cloudinary.api-secret:}")
    private String apiSecret;

    @Value("${cloudinary.upload-preset:}")
    private String uploadPreset;

    /**
     * Generates a signed Cloudinary upload payload so the Admin UI can upload
     * movie posters and banners directly to Cloudinary without routing image bytes through the backend.
     */
    @GetMapping("/cloudinary-signature")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'THEATER_ADMIN')")
    public Map<String, Object> getUploadSignature(@RequestParam(defaultValue = "cinebook/posters") String folder) {
        if (cloudName.isBlank() || apiKey.isBlank() || apiSecret.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Cloudinary credentials are not configured yet (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)."
            );
        }

        long timestamp = Instant.now().getEpochSecond();
        // Cloudinary requires signed parameters in alphabetical order
        StringBuilder params = new StringBuilder();
        params.append("folder=").append(folder);
        params.append("&timestamp=").append(timestamp);
        if (!uploadPreset.isBlank()) {
            params.append("&upload_preset=").append(uploadPreset);
        }
        String signature = sha1Hex(params.toString() + apiSecret);

        return Map.of(
            "cloudName", cloudName,
            "apiKey", apiKey,
            "uploadPreset", uploadPreset,
            "uploadUrl", "https://api.cloudinary.com/v1_1/" + cloudName + "/image/upload",
            "folder", folder,
            "timestamp", timestamp,
            "signature", signature
        );
    }

    private String sha1Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to sign Cloudinary request", e);
        }
    }
}

