package com.example.bank.web;

import com.example.bank.Account;
import com.example.bank.AccountNotFoundException;
import com.example.bank.BankService;
import com.example.bank.Customer;
import com.example.bank.web.dto.AccountDto;
import com.example.bank.web.dto.OpenAccountRequest;
import com.example.bank.web.dto.PatchAccountRequest;
import com.example.bank.web.dto.PageResponse;
import com.example.bank.web.dto.TransactionDto;

import jakarta.validation.Valid;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/accounts")
public class AccountController {

    private final BankService service;

    public AccountController(BankService service) {
        this.service = service;
    }

    // =====================================================
    // GET ALL ACCOUNTS - PAGINATION AND FILTERING
    // =====================================================

    @GetMapping
    public PageResponse<AccountDto> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String accountNumber,
            @RequestParam(required = false) String customerName,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) BigDecimal minBalance,
            @RequestParam(required = false) BigDecimal maxBalance) {

        if (page < 0) {
            throw new IllegalArgumentException(
                    "Page number cannot be negative"
            );
        }

        if (size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "Page size must be between 1 and 100"
            );
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        return PageResponse.from(
                service.getAccountsPage(
                        accountNumber,
                        customerName,
                        email,
                        minBalance,
                        maxBalance,
                        pageable
                )
        );
    }

    // =====================================================
    // GET SINGLE ACCOUNT
    // =====================================================

    @GetMapping("/{number}")
    public AccountDto get(@PathVariable String number)
            throws AccountNotFoundException {

        return AccountDto.from(service.getAccount(number));
    }

    // =====================================================
    // GET PAGINATED ACCOUNT STATEMENT
    // =====================================================

    @GetMapping("/{number}/transactions")
    public PageResponse<TransactionDto> transactions(
            @PathVariable String number,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size)
            throws AccountNotFoundException {

        // Verify account exists.
        service.getAccount(number);

        if (page < 0) {
            throw new IllegalArgumentException(
                    "Page number cannot be negative"
            );
        }

        if (size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "Page size must be between 1 and 100"
            );
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "timestamp")
        );

        return PageResponse.from(
                service.getStatementPage(number, pageable)
        );
    }

    // =====================================================
    // OPEN NEW ACCOUNT
    // =====================================================

    @PreAuthorize("hasAnyRole('ADMIN', 'TELLER')")
    @PostMapping
    public ResponseEntity<AccountDto> open(
            @Valid @RequestBody OpenAccountRequest req) {

        Customer c = new Customer(
                req.customer().id(),
                req.customer().name(),
                req.customer().email()
        );

        Account a;

        switch (req.accountType().toUpperCase()) {

            case "SAVINGS" ->
                    a = service.openSavingsAccount(
                            c,
                            req.initialDeposit()
                    );

            case "CURRENT" ->
                    a = service.openCurrentAccount(
                            c,
                            req.initialDeposit(),
                            req.overdraftLimit() == null
                                    ? 0
                                    : req.overdraftLimit()
                    );

            default ->
                    throw new IllegalArgumentException(
                            "Unknown accountType: " + req.accountType()
                    );
        }

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(AccountDto.from(a));
    }

    // =====================================================
    // UPDATE ACCOUNT - PATCH
    // =====================================================

    @PreAuthorize("hasAnyRole('ADMIN', 'TELLER')")
    @PatchMapping("/{number}")
    public AccountDto update(
            @PathVariable String number,
            @Valid @RequestBody PatchAccountRequest request)
            throws AccountNotFoundException {

        return service.patchAccount(
                number,
                request.overdraftLimit()
        );
    }

    // =====================================================
    // DELETE ACCOUNT
    // =====================================================

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{number}")
    public ResponseEntity<Void> delete(
            @PathVariable String number)
            throws AccountNotFoundException {

        service.deleteAccount(number);

        return ResponseEntity.noContent().build();
    }

    // =====================================================
    // APPLY INTEREST
    // =====================================================

    @PreAuthorize("hasAnyRole('ADMIN', 'TELLER')")
    @PostMapping("/{number}/interest")
    public AccountDto applyInterest(
            @PathVariable String number)
            throws AccountNotFoundException {

        service.applyInterest(number);

        return AccountDto.from(service.getAccount(number));
    }
}
