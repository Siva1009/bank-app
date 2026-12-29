package com.example.bank.web.dto;

import com.example.bank.Account;
import com.example.bank.CurrentAccount;
import com.example.bank.jpa.entity.AccountEntity;
import com.example.bank.jpa.entity.CurrentAccountEntity;

public record AccountDto(
        String accountNumber,
        String customerId,
        String accountType,
        double balance,
        Double overdraftLimit,
        String customerName,
        String customerEmail
) {

    // Convert domain Account to DTO
    public static AccountDto from(Account a) {

        return new AccountDto(
                a.getAccountNumber(),
                a.getCustomer().getId(),
                a.getType().name(),
                a.getBalance(),
                a instanceof CurrentAccount ca
                        ? ca.getOverdraftLimit()
                        : null,
                a.getCustomer().getName(),
                a.getCustomer().getEmail()
        );
    }

    // Convert JPA AccountEntity to DTO
    public static AccountDto fromEntity(AccountEntity entity) {

        return new AccountDto(
                entity.getAccountNumber(),
                entity.getCustomer().getId(),
                entity instanceof CurrentAccountEntity
                        ? "CURRENT"
                        : "SAVINGS",
                entity.getBalance().doubleValue(),
                entity instanceof CurrentAccountEntity current
                        && current.getOverdraftLimit() != null
                        ? current.getOverdraftLimit().doubleValue()
                        : null,
                entity.getCustomer().getName(),
                entity.getCustomer().getEmail()
        );
    }
}