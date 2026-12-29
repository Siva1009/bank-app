package com.example.bank.service;

import com.example.bank.jpa.entity.IdempotencyKeyEntity;
import com.example.bank.jpa.repository.IdempotencyKeyRepository;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Optional;

@Service
public class IdempotencyService {

    private static final int TTL_HOURS = 24;

    private final IdempotencyKeyRepository repository;
    private final ObjectMapper objectMapper;

    public IdempotencyService(
            IdempotencyKeyRepository repository,
            ObjectMapper objectMapper) {

        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    // Generate SHA-256 hash of the request
    public String hashRequest(Object request) {

        try {
            String json = objectMapper.writeValueAsString(request);

            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    json.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hash);

        } catch (JsonProcessingException |
                 NoSuchAlgorithmException e) {

            throw new IllegalStateException(
                    "Unable to generate request hash", e
            );
        }
    }

    // Find and deserialize a previously stored response
    @Transactional
    public <T> Optional<T> getCachedResponse(
            String key,
            String endpoint,
            String requestHash,
            Class<T> responseType) {

        if (key == null || key.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Idempotency-Key header is required"
            );
        }

        Optional<IdempotencyKeyEntity> existing =
                repository.findById(key);

        if (existing.isEmpty()) {
            return Optional.empty();
        }

        IdempotencyKeyEntity entity = existing.get();

        // Remove expired key
        if (entity.getExpiresAt().isBefore(LocalDateTime.now())) {
            repository.delete(entity);
            return Optional.empty();
        }

        // Prevent reusing the same key for another request
        if (!entity.getEndpoint().equals(endpoint)
                || !entity.getRequestHash().equals(requestHash)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Idempotency key was already used with a different request"
            );
        }

        try {
            return Optional.of(
                    objectMapper.readValue(
                            entity.getResponseJson(),
                            responseType
                    )
            );

        } catch (JsonProcessingException e) {

            throw new IllegalStateException(
                    "Unable to read cached response", e
            );
        }
    }

    // Store the successful response for 24 hours
    @Transactional
    public void storeResponse(
            String key,
            String endpoint,
            String requestHash,
            Object response) {

        try {
            String responseJson =
                    objectMapper.writeValueAsString(response);

            LocalDateTime now = LocalDateTime.now();

            IdempotencyKeyEntity entity =
                    new IdempotencyKeyEntity(
                            key,
                            endpoint,
                            requestHash,
                            responseJson,
                            now,
                            now.plusHours(TTL_HOURS)
                    );

            repository.save(entity);

        } catch (JsonProcessingException e) {

            throw new IllegalStateException(
                    "Unable to store cached response", e
            );
        }
    }

    // Remove expired keys
    @Transactional
    public int cleanupExpiredKeys() {

        return repository.deleteExpiredKeys(
                LocalDateTime.now()
        );
    }
}