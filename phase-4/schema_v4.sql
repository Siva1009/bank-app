-- ==========================================
-- PHASE 4: FINAL DATABASE SCHEMA
-- ==========================================

USE bank;

-- 1. Add authentication details to customer
ALTER TABLE customer
ADD COLUMN password_hash VARCHAR(255) NULL,
ADD COLUMN role ENUM('CUSTOMER','ADMIN')
NOT NULL DEFAULT 'CUSTOMER',
ADD COLUMN created_at DATETIME
NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD CONSTRAINT uq_customer_email UNIQUE (email);

-- 2. Add account creation timestamp
ALTER TABLE account
ADD COLUMN created_at DATETIME
NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 3. Add transaction reporting index
CREATE INDEX idx_tx_type
ON transaction (tx_type);

-- ==========================================
-- PHASE 4 DATABASE UPDATE COMPLETED
-- ==========================================
