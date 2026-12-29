package com.example.bank.jpa.repository;

import com.example.bank.jpa.entity.IdempotencyKeyEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface IdempotencyKeyRepository
        extends JpaRepository<IdempotencyKeyEntity, String> {

    @Modifying
    @Query("""
            DELETE FROM IdempotencyKeyEntity i
            WHERE i.expiresAt < :now
            """)
    int deleteExpiredKeys(@Param("now") LocalDateTime now);
}