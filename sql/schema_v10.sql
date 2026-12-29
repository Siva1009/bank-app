-- ============================================
-- PHASE 10 DATABASE MIGRATION
-- ============================================

USE bank;

-- 1. Create idempotency table
CREATE TABLE IF NOT EXISTS idempotency_key (
    key_value VARCHAR(64) PRIMARY KEY,
    endpoint VARCHAR(128) NOT NULL,
    request_hash VARCHAR(64) NOT NULL,
    response_json TEXT NOT NULL,
    created_at DATETIME NOT NULL,
    expires_at DATETIME NOT NULL
) ENGINE=InnoDB;

-- 2. Add index for expiry cleanup
CREATE INDEX idx_idem_expires
ON idempotency_key (expires_at);

-- 3. Add optimistic locking version column
-- Run this ALTER only once.
ALTER TABLE account
ADD COLUMN version BIGINT NOT NULL DEFAULT 0;