package com.example.bank.jpa.repository;

import com.example.bank.jpa.entity.AccountEntity;
import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AccountJpaRepository
        extends JpaRepository<AccountEntity, String>,
                JpaSpecificationExecutor<AccountEntity> {

    @Query("""
            SELECT DISTINCT a
            FROM AccountEntity a
            LEFT JOIN FETCH a.customer
            LEFT JOIN FETCH a.transactions
            WHERE a.accountNumber = :accountNumber
            """)
    Optional<AccountEntity> findByAccountNumberWithDetails(
            @Param("accountNumber") String accountNumber
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT a
            FROM AccountEntity a
            WHERE a.accountNumber = :accountNumber
            """)
    Optional<AccountEntity> findByAccountNumberForUpdate(
            @Param("accountNumber") String accountNumber
    );

    @Query("""
            SELECT a
            FROM AccountEntity a
            JOIN FETCH a.customer
            """)
    List<AccountEntity> findAllWithCustomer();
}