package com.example.bank.jpa.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "idempotency_key")
public class IdempotencyKeyEntity {

    @Id
    @Column(name = "key_value", length = 64)
    private String keyValue;

    @Column(name = "endpoint", nullable = false, length = 128)
    private String endpoint;

    @Column(name = "request_hash", nullable = false, length = 64)
    private String requestHash;

    @Column(name = "response_json", nullable = false, columnDefinition = "TEXT")
    private String responseJson;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    protected IdempotencyKeyEntity() {
    }

    public IdempotencyKeyEntity(
            String keyValue,
            String endpoint,
            String requestHash,
            String responseJson,
            LocalDateTime createdAt,
            LocalDateTime expiresAt
    ) {
        this.keyValue = keyValue;
        this.endpoint = endpoint;
        this.requestHash = requestHash;
        this.responseJson = responseJson;
        this.createdAt = createdAt;
        this.expiresAt = expiresAt;
    }

    public String getKeyValue() {
        return keyValue;
    }

    public String getEndpoint() {
        return endpoint;
    }

    public String getRequestHash() {
        return requestHash;
    }

    public String getResponseJson() {
        return responseJson;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }
}