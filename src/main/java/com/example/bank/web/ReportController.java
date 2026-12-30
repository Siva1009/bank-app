package com.example.bank.web;

import com.example.bank.AccountType;
import com.example.bank.BankService;
import com.example.bank.web.dto.AccountDto;
import com.example.bank.web.dto.PageResponse;
import com.example.bank.web.dto.TransactionDto;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final BankService service;

    public ReportController(BankService service) {
        this.service = service;
    }

    // =====================================================
    // HIGH VALUE ACCOUNTS - PAGINATED
    // =====================================================

    @PreAuthorize("hasAnyRole('ADMIN', 'TELLER')")
    @GetMapping("/high-value")
    public PageResponse<AccountDto> highValue(
            @RequestParam(defaultValue = "0") double threshold,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        validatePagination(page, size);

        if (!Double.isFinite(threshold) || threshold < 0) {
            throw new IllegalArgumentException(
                    "Threshold must be a valid non-negative number"
            );
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "balance")
        );

        return PageResponse.from(
                service.getHighValuePaged(
                        BigDecimal.valueOf(threshold),
                        pageable
                )
        );
    }

    // =====================================================
    // TOTAL BALANCE BY ACCOUNT TYPE
    // =====================================================

    @PreAuthorize("hasAnyRole('ADMIN', 'TELLER')")
    @GetMapping("/totals-by-type")
    public Map<AccountType, Double> totalsByType() {
        return service.getTotalBalanceByAccountType();
    }

    // =====================================================
    // TOTAL DEPOSITS BY ACCOUNT TYPE
    // =====================================================

    @PreAuthorize("hasAnyRole('ADMIN', 'TELLER')")
    @GetMapping("/deposits-by-type")
    public Map<AccountType, Double> depositsByType() {
        return service.getTotalDepositsByAccountType();
    }

    // =====================================================
    // TOP TRANSACTIONS
    // Supports legacy ?n=3 and pagination
    // =====================================================

    @PreAuthorize("hasAnyRole('ADMIN', 'TELLER')")
    @GetMapping("/top-transactions")
    public Object topTransactions(
            @RequestParam(required = false) Integer n,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {

        // Legacy API: /api/reports/top-transactions?n=3
        if (page == null && size == null) {

            int limit = n == null ? 5 : n;

            if (limit < 1 || limit > 100) {
                throw new IllegalArgumentException(
                        "n must be between 1 and 100"
                );
            }

            Pageable pageable = PageRequest.of(
                    0,
                    limit,
                    Sort.by(Sort.Direction.DESC, "amount")
            );

            // Already returns TransactionDto objects.
            // Return them directly to preserve database IDs.
            return service.getTopTransactionsPage(pageable)
                    .getContent();
        }

        // New paginated API
        int pageNumber = page == null ? 0 : page;
        int pageSize = size == null ? 10 : size;

        validatePagination(pageNumber, pageSize);

        Pageable pageable = PageRequest.of(
                pageNumber,
                pageSize,
                Sort.by(Sort.Direction.DESC, "amount")
        );

        return PageResponse.from(
                service.getTopTransactionsPage(pageable)
        );
    }

    // =====================================================
    // TOP CUSTOMERS
    // =====================================================

    @PreAuthorize("hasAnyRole('ADMIN', 'TELLER')")
    @GetMapping("/top-customers")
    public List<String> topCustomers(
            @RequestParam(defaultValue = "5") int n) {

        if (n < 1 || n > 100) {
            throw new IllegalArgumentException(
                    "n must be between 1 and 100"
            );
        }

        return service.getTopCustomersByBalance(n);
    }

    // =====================================================
    // PAGINATION VALIDATION
    // =====================================================

    private void validatePagination(int page, int size) {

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
    }
}