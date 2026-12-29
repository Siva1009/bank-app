package com.example.bank.jpa.spec;

import com.example.bank.jpa.entity.AccountEntity;

import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;

public final class AccountSpecs {

    private AccountSpecs() {
    }

    // Filter accounts by account number
    public static Specification<AccountEntity> hasAccountNumber(
            String accountNumber) {

        return (root, query, criteriaBuilder) -> {

            if (accountNumber == null || accountNumber.isBlank()) {
                return criteriaBuilder.conjunction();
            }

            return criteriaBuilder.like(
                    criteriaBuilder.lower(root.get("accountNumber")),
                    "%" + accountNumber.toLowerCase() + "%"
            );
        };
    }

    // Filter accounts by customer name
    public static Specification<AccountEntity> hasCustomerName(
            String customerName) {

        return (root, query, criteriaBuilder) -> {

            if (customerName == null || customerName.isBlank()) {
                return criteriaBuilder.conjunction();
            }

            return criteriaBuilder.like(
                    criteriaBuilder.lower(
                            root.join("customer").get("name")
                    ),
                    "%" + customerName.toLowerCase() + "%"
            );
        };
    }

    // Filter accounts by customer email
    public static Specification<AccountEntity> hasCustomerEmail(
            String email) {

        return (root, query, criteriaBuilder) -> {

            if (email == null || email.isBlank()) {
                return criteriaBuilder.conjunction();
            }

            return criteriaBuilder.equal(
                    criteriaBuilder.lower(
                            root.join("customer").get("email")
                    ),
                    email.toLowerCase()
            );
        };
    }

    // Filter accounts by minimum balance
    public static Specification<AccountEntity> balanceGreaterThanOrEqual(
            BigDecimal minBalance) {

        return (root, query, criteriaBuilder) -> {

            if (minBalance == null) {
                return criteriaBuilder.conjunction();
            }

            return criteriaBuilder.greaterThanOrEqualTo(
                    root.get("balance"),
                    minBalance
            );
        };
    }

    // Filter accounts by maximum balance
    public static Specification<AccountEntity> balanceLessThanOrEqual(
            BigDecimal maxBalance) {

        return (root, query, criteriaBuilder) -> {

            if (maxBalance == null) {
                return criteriaBuilder.conjunction();
            }

            return criteriaBuilder.lessThanOrEqualTo(
                    root.get("balance"),
                    maxBalance
            );
        };
    }
}