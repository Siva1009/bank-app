package com.example.bank.web;

import com.example.bank.Account;
import com.example.bank.AccountNotFoundException;
import com.example.bank.BankService;
import com.example.bank.InsufficientFundsException;
import com.example.bank.Transaction;
import com.example.bank.jpa.entity.TransactionEntity;
import com.example.bank.service.IdempotencyService;
import com.example.bank.web.dto.*;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/v1/transactions")
public class TransactionController {

    private static final String TRANSFER_ENDPOINT =
            "/api/v1/transactions/transfer";

    private final BankService service;
    private final IdempotencyService idempotencyService;

    public TransactionController(
            BankService service,
            IdempotencyService idempotencyService) {

        this.service = service;
        this.idempotencyService = idempotencyService;
    }

    // =====================================================
    // DEPOSIT
    // =====================================================

    @PreAuthorize("hasAnyRole('ADMIN', 'TELLER')")
    @PostMapping("/deposit")
    public TransactionResult deposit(
            @Valid @RequestBody DepositRequest req)
            throws AccountNotFoundException {

        service.deposit(req.accountNumber(), req.amount());

        Account account = service.getAccount(req.accountNumber());

        List<Transaction> transactions = account.getTransactions();

        Transaction last = transactions.get(transactions.size() - 1);

        return new TransactionResult(
                AccountDto.from(account),
                TransactionDto.from(last, transactions.size())
        );
    }

    // =====================================================
    // WITHDRAW
    // =====================================================

    @PreAuthorize("hasAnyRole('ADMIN', 'TELLER')")
    @PostMapping("/withdraw")
    public TransactionResult withdraw(
            @Valid @RequestBody WithdrawRequest req)
            throws AccountNotFoundException, InsufficientFundsException {

        service.withdraw(req.accountNumber(), req.amount());

        Account account = service.getAccount(req.accountNumber());

        List<Transaction> transactions = account.getTransactions();

        Transaction last = transactions.get(transactions.size() - 1);

        return new TransactionResult(
                AccountDto.from(account),
                TransactionDto.from(last, transactions.size())
        );
    }

    // =====================================================
    // TRANSFER WITH PERSISTED IDEMPOTENCY
    // =====================================================

    @PreAuthorize("hasAnyRole('ADMIN', 'TELLER', 'CUSTOMER')")
    @PostMapping("/transfer")
    public TransferResult transfer(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody TransferRequest req)
            throws AccountNotFoundException, InsufficientFundsException {

        String requestHash = idempotencyService.hashRequest(req);

        // Check whether this request was already processed.
        Optional<TransferResult> cached =
                idempotencyService.getCachedResponse(
                        idempotencyKey,
                        TRANSFER_ENDPOINT,
                        requestHash,
                        TransferResult.class
                );

        if (cached.isPresent()) {
            return cached.get();
        }

        // Execute transfer.
        // JpaBankingService manages the database transaction.
        service.transfer(
                req.fromAccount(),
                req.toAccount(),
                req.amount()
        );

        // Retrieve updated accounts.
        Account from = service.getAccount(req.fromAccount());

        Account to = service.getAccount(req.toAccount());

        // Retrieve transactions with actual database IDs.
        List<TransactionEntity> fromTransactions =
                service.getStatementWithIds(req.fromAccount());

        List<TransactionEntity> toTransactions =
                service.getStatementWithIds(req.toAccount());

        TransactionEntity txOut =
                fromTransactions.get(fromTransactions.size() - 1);

        TransactionEntity txIn =
                toTransactions.get(toTransactions.size() - 1);

        // Build response.
        TransferResult result = new TransferResult(
                AccountDto.from(from),
                AccountDto.from(to),
                TransactionDto.fromEntity(txOut),
                TransactionDto.fromEntity(txIn)
        );

        // Save response for future duplicate requests.
        idempotencyService.storeResponse(
                idempotencyKey,
                TRANSFER_ENDPOINT,
                requestHash,
                result
        );

        return result;
    }
}