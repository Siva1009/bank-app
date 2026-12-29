package com.example.bank.jpa.repository;

import com.example.bank.TransactionType;
import com.example.bank.jpa.entity.TransactionEntity;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TransactionJpaRepository
        extends JpaRepository<TransactionEntity, Long> {

    // Existing method: Top transactions by amount
    @Query("""
            SELECT t
            FROM TransactionEntity t
            JOIN FETCH t.account
            ORDER BY t.amount DESC
            """)
    List<TransactionEntity> findTopByAmountDesc(Pageable pageable);

    // Existing method: Find transactions by type
    @Query("""
            SELECT t
            FROM TransactionEntity t
            JOIN FETCH t.account a
            WHERE t.type = :type
            """)
    List<TransactionEntity> findAllByTypeWithAccount(
            @Param("type") TransactionType type
    );

    // Existing method: Find all transactions for an account
    @Query("""
            SELECT t
            FROM TransactionEntity t
            JOIN FETCH t.account
            WHERE t.account.accountNumber = :accountNumber
            ORDER BY t.id ASC
            """)
    List<TransactionEntity> findByAccountNumber(
            @Param("accountNumber") String accountNumber
    );

    // Phase 10: Paginated account statement
    @Query(
            value = """
                    SELECT t
                    FROM TransactionEntity t
                    JOIN FETCH t.account
                    WHERE t.account.accountNumber = :accountNumber
                    ORDER BY t.id DESC
                    """,
            countQuery = """
                    SELECT COUNT(t)
                    FROM TransactionEntity t
                    WHERE t.account.accountNumber = :accountNumber
                    """
    )
    Page<TransactionEntity> findStatementPage(
            @Param("accountNumber") String accountNumber,
            Pageable pageable
    );

    // Phase 10: Paginated top transactions
    @Query(
            value = """
                    SELECT t
                    FROM TransactionEntity t
                    JOIN FETCH t.account
                    ORDER BY t.amount DESC
                    """,
            countQuery = """
                    SELECT COUNT(t)
                    FROM TransactionEntity t
                    """
    )
    Page<TransactionEntity> findTopTransactionsPage(Pageable pageable);
}