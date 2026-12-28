package com.example.bank.jpa.mapper;

import com.example.bank.*;
import com.example.bank.jpa.entity.*;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class BankMapper {

    // Customer -> UserEntity
    public UserEntity toEntity(Customer customer) {

        UserEntity entity = new UserEntity();

        entity.setId(customer.getId());
        entity.setName(customer.getName());
        entity.setEmail(customer.getEmail());
        entity.setRole(UserRole.CUSTOMER);

        return entity;
    }

    // UserEntity -> Customer
    public Customer toDomain(UserEntity entity) {

        return new Customer(
                entity.getId(),
                entity.getName(),
                entity.getEmail()
        );
    }

    // Account -> new AccountEntity
    public AccountEntity toNewEntity(
            Account account,
            UserEntity owner) {

        AccountEntity entity;

        if (account instanceof SavingsAccount) {

            entity = new SavingsAccountEntity();

        } else if (account instanceof CurrentAccount currentAccount) {

            CurrentAccountEntity currentEntity =
                    new CurrentAccountEntity();

            currentEntity.setOverdraftLimit(
                    BigDecimal.valueOf(currentAccount.getOverdraftLimit())
            );

            entity = currentEntity;

        } else {

            throw new IllegalArgumentException(
                    "Unknown account type: " + account.getClass().getName()
            );
        }

        entity.setAccountNumber(account.getAccountNumber());
        entity.setCustomer(owner);
        entity.setBalance(BigDecimal.valueOf(account.getBalance()));

        return entity;
    }

    // AccountEntity -> Account
    public Account toDomain(
            AccountEntity entity,
            boolean includeTransactions) {

        Customer customer = toDomain(entity.getCustomer());

        List<Transaction> transactions = includeTransactions
                ? entity.getTransactions()
                        .stream()
                        .map(this::toDomain)
                        .toList()
                : List.of();

        AccountType type =
                entity instanceof SavingsAccountEntity
                        ? AccountType.SAVINGS
                        : AccountType.CURRENT;

        double overdraft =
                entity instanceof CurrentAccountEntity currentEntity
                        ? currentEntity.getOverdraftLimit().doubleValue()
                        : 0.0;

        return Account.rehydrate(
                type,
                entity.getAccountNumber(),
                customer,
                entity.getBalance().doubleValue(),
                overdraft,
                transactions
        );
    }

    // TransactionEntity -> Transaction
    public Transaction toDomain(TransactionEntity entity) {

        return new Transaction(
                entity.getAccount().getAccountNumber(),
                entity.getType(),
                entity.getAmount().doubleValue(),
                entity.getBalanceAfter().doubleValue(),
                entity.getDescription(),
                entity.getTimestamp()
        );
    }

    // Transaction -> new TransactionEntity
    public TransactionEntity toNewTransactionEntity(
            Transaction transaction,
            AccountEntity owner) {

        TransactionEntity entity = new TransactionEntity();

        entity.setAccount(owner);
        entity.setType(transaction.getType());

        entity.setAmount(
                BigDecimal.valueOf(transaction.getAmount())
        );

        entity.setBalanceAfter(
                BigDecimal.valueOf(transaction.getBalanceAfter())
        );

        entity.setDescription(transaction.getDescription());

        entity.setTimestamp(
                transaction.getTimestamp() != null
                        ? transaction.getTimestamp()
                        : LocalDateTime.now()
        );

        return entity;
    }
}