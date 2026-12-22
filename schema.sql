-- Run once: mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS bank
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE bank;

CREATE TABLE IF NOT EXISTS customer (
    id VARCHAR(32) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS account (
    account_number VARCHAR(16) PRIMARY KEY,
    customer_id VARCHAR(32) NOT NULL,
    account_type ENUM('SAVINGS', 'CURRENT') NOT NULL,
    balance DECIMAL(15, 2) NOT NULL,
    overdraft_limit DECIMAL(15, 2) NULL, -- Only set for CURRENT

    CONSTRAINT fk_account_customer
        FOREIGN KEY (customer_id)
        REFERENCES customer(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `transaction` (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    account_number VARCHAR(16) NOT NULL,
    tx_type ENUM(
        'DEPOSIT',
        'WITHDRAW',
        'TRANSFER_IN',
        'TRANSFER_OUT',
        'INTEREST'
    ) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    balance_after DECIMAL(15, 2) NOT NULL,
    description VARCHAR(255) NULL,
    created_at DATETIME NOT NULL,

    CONSTRAINT fk_tx_account
        FOREIGN KEY (account_number)
        REFERENCES account(account_number)
        ON DELETE CASCADE,

    INDEX idx_tx_account_created (account_number, created_at)
) ENGINE=InnoDB;

-- Reporting-friendly index
CREATE INDEX idx_account_type_balance
    ON account (account_type, balance);