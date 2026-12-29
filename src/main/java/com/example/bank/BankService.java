package com.example.bank;

import com.example.bank.service.JpaBankingService;
import com.example.bank.jpa.entity.TransactionEntity;
import com.example.bank.web.dto.AccountDto;
import com.example.bank.web.dto.TransactionDto;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Service
public class BankService {

    private final AccountRepository repository;
    private final ObjectProvider<JpaBankingService> jpaProvider;

    public BankService(AccountRepository repository) {
        this.repository = repository;
        this.jpaProvider = null;
    }

    @Autowired
    public BankService(
            AccountRepository repository,
            ObjectProvider<JpaBankingService> jpaProvider) {

        this.repository = repository;
        this.jpaProvider = jpaProvider;
    }

    private JpaBankingService jpa() {
        return jpaProvider != null
                ? jpaProvider.getIfAvailable()
                : null;
    }

    // GET ACCOUNT

    public Account getAccount(String accountNumber)
            throws AccountNotFoundException {

        return repository.findByNumber(accountNumber);
    }

    // DEPOSIT

    public void deposit(String accountNumber, double amount)
            throws AccountNotFoundException {

        JpaBankingService j = jpa();

        if (j != null) {
            j.deposit(accountNumber, amount);
            return;
        }

        Account account = repository.findByNumber(accountNumber);
        account.deposit(amount);
        repository.save(account);
    }

    // WITHDRAW

    public void withdraw(String accountNumber, double amount)
            throws AccountNotFoundException, InsufficientFundsException {

        JpaBankingService j = jpa();

        if (j != null) {
            j.withdraw(accountNumber, amount);
            return;
        }

        Account account = repository.findByNumber(accountNumber);
        account.withdraw(amount);
        repository.save(account);
    }

    // TRANSFER

    public void transfer(String fromAcc, String toAcc, double amount)
            throws AccountNotFoundException, InsufficientFundsException {

        JpaBankingService j = jpa();

        if (j != null) {
            j.transfer(fromAcc, toAcc, amount);
            return;
        }

        Account from = repository.findByNumber(fromAcc);
        Account to = repository.findByNumber(toAcc);

        from.withdraw(amount);
        to.deposit(amount);

        from.addTransaction(
                TransactionType.TRANSFER_OUT,
                amount,
                "Transfer to " + toAcc
        );

        to.addTransaction(
                TransactionType.TRANSFER_IN,
                amount,
                "Transfer from " + fromAcc
        );

        repository.save(from);
        repository.save(to);
    }

    // APPLY INTEREST

    public void applyInterest(String accountNumber)
            throws AccountNotFoundException {

        JpaBankingService j = jpa();

        if (j != null) {
            j.applyInterest(accountNumber);
            return;
        }

        Account account = repository.findByNumber(accountNumber);

        if (account instanceof SavingsAccount savingsAccount) {
            savingsAccount.applyInterest();
        } else {
            throw new IllegalArgumentException(
                    "Interest applies only to savings accounts"
            );
        }

        repository.save(account);
    }

    // TOP TRANSACTIONS

    public List<Transaction> getTopTransactions(int n) {

        JpaBankingService j = jpa();

        if (j != null) {
            return j.getTopTransactions(n);
        }

        return repository.findAll().stream()
                .flatMap(account -> account.getTransactions().stream())
                .sorted(
                        Comparator.comparingDouble(Transaction::getAmount)
                                .reversed()
                )
                .limit(n)
                .toList();
    }

    // OPEN SAVINGS ACCOUNT

    public Account openSavingsAccount(
            Customer customer,
            double initialDeposit) {

        Account account = new SavingsAccount(customer, initialDeposit);
        repository.save(account);
        return account;
    }

    // OPEN CURRENT ACCOUNT

    public Account openCurrentAccount(
            Customer customer,
            double initialDeposit,
            double overdraftLimit) {

        Account account = new CurrentAccount(
                customer,
                initialDeposit,
                overdraftLimit
        );

        repository.save(account);
        return account;
    }

    // CHECK BALANCE

    public double checkBalance(String accountNumber)
            throws AccountNotFoundException {

        return repository.findByNumber(accountNumber).getBalance();
    }

    // GET TRANSACTIONS WITH DATABASE IDS

    public List<TransactionEntity> getStatementWithIds(String accountNumber)
            throws AccountNotFoundException {

        JpaBankingService j = jpa();

        if (j != null) {
            return j.getTransactionsByAccount(accountNumber);
        }

        return List.of();
    }

    // GET STATEMENT

    public List<Transaction> getStatement(String accountNumber)
            throws AccountNotFoundException {

        return repository.findByNumber(accountNumber).getTransactions();
    }

    // GET ALL ACCOUNTS

    public List<Account> getAllAccounts() {
        return repository.findAll();
    }

    // GET ACCOUNTS BY CUSTOMER

    public List<Account> getAccountsByCustomer(String customerId) {
        return repository.findByCustomer(customerId);
    }

    // GET HIGH VALUE ACCOUNTS

    public List<Account> getHighValueAccounts(double threshold) {

        return repository.findAll().stream()
                .filter(account -> account.getBalance() >= threshold)
                .sorted(
                        Comparator.comparingDouble(Account::getBalance)
                                .reversed()
                )
                .toList();
    }

    // TOTAL BALANCE BY ACCOUNT TYPE

    public Map<AccountType, Double> getTotalBalanceByAccountType() {

        return repository.findAll().stream()
                .collect(Collectors.groupingBy(
                        Account::getType,
                        TreeMap::new,
                        Collectors.summingDouble(Account::getBalance)
                ));
    }

    // TOTAL DEPOSITS BY ACCOUNT TYPE

    public Map<AccountType, Double> getTotalDepositsByAccountType() {

        JpaBankingService j = jpa();

        if (j != null) {
            return j.getTotalDepositsByAccountType();
        }

        return repository.findAll().stream()
                .collect(Collectors.groupingBy(
                        Account::getType,
                        Collectors.flatMapping(
                                account -> account.getTransactions().stream()
                                        .filter(transaction ->
                                                transaction.getType()
                                                        == TransactionType.DEPOSIT
                                        ),
                                Collectors.summingDouble(
                                        Transaction::getAmount
                                )
                        )
                ));
    }

    // GET RICHEST ACCOUNT

    public Optional<Account> getRichestAccount() {

        return repository.findAll().stream()
                .max(
                        Comparator.comparingDouble(Account::getBalance)
                );
    }

    // GROUP ACCOUNTS BY TYPE

    public Map<AccountType, List<Account>> groupAccountsByType() {

        return repository.findAll().stream()
                .collect(Collectors.groupingBy(Account::getType));
    }

    // SORT ACCOUNTS BY BALANCE

    public List<Account> getAccountsSortedByBalance() {

        return repository.findAll().stream()
                .sorted(
                        Comparator.comparingDouble(Account::getBalance)
                                .reversed()
                )
                .toList();
    }

    // CUSTOMER TOTAL BALANCE

    public Map<String, Double> getCustomerTotalBalance() {

        return repository.findAll().stream()
                .collect(Collectors.groupingBy(
                        account -> account.getCustomer().getId()
                                + " - "
                                + account.getCustomer().getName(),
                        Collectors.summingDouble(Account::getBalance)
                ));
    }

    // TOP CUSTOMERS BY BALANCE

    public List<String> getTopCustomersByBalance(int n) {

        return getCustomerTotalBalance().entrySet().stream()
                .sorted(
                        Map.Entry.<String, Double>comparingByValue()
                                .reversed()
                )
                .limit(n)
                .map(entry -> String.format(
                        "%-30s : %10.2f",
                        entry.getKey(),
                        entry.getValue()
                ))
                .toList();
    }

    // =====================================================
    // PHASE 10 METHODS
    // =====================================================

    // GET FILTERED AND PAGINATED ACCOUNTS

    public Page<AccountDto> getAccountsPage(
            String accountNumber,
            String customerName,
            String email,
            BigDecimal minBalance,
            BigDecimal maxBalance,
            Pageable pageable) {

        JpaBankingService j = jpa();

        if (j == null) {
            throw new IllegalStateException(
                    "Paginated accounts require JPA repository mode"
            );
        }

        return j.getAccountsPage(
                accountNumber,
                customerName,
                email,
                minBalance,
                maxBalance,
                pageable
        );
    }

    // UPDATE ACCOUNT

    public AccountDto patchAccount(
            String accountNumber,
            Double overdraftLimit)
            throws AccountNotFoundException {

        JpaBankingService j = jpa();

        if (j == null) {
            throw new IllegalStateException(
                    "Account update requires JPA repository mode"
            );
        }

        return j.patchAccount(accountNumber, overdraftLimit);
    }

    // DELETE ACCOUNT

    public void deleteAccount(String accountNumber)
            throws AccountNotFoundException {

        JpaBankingService j = jpa();

        if (j == null) {
            throw new IllegalStateException(
                    "Account deletion requires JPA repository mode"
            );
        }

        j.deleteAccount(accountNumber);
    }

    // PAGINATED ACCOUNT STATEMENT

    public Page<TransactionDto> getStatementPage(
            String accountNumber,
            Pageable pageable) {

        JpaBankingService j = jpa();

        if (j == null) {
            throw new IllegalStateException(
                    "Paginated statements require JPA repository mode"
            );
        }

        return j.getStatementPage(accountNumber, pageable);
    }

    // PAGINATED TOP TRANSACTIONS

    public Page<TransactionDto> getTopTransactionsPage(
            Pageable pageable) {

        JpaBankingService j = jpa();

        if (j == null) {
            throw new IllegalStateException(
                    "Paginated transactions require JPA repository mode"
            );
        }

        return j.getTopTransactionsPage(pageable);
    }

    // PAGINATED HIGH VALUE ACCOUNTS

    public Page<AccountDto> getHighValuePaged(
            BigDecimal threshold,
            Pageable pageable) {

        JpaBankingService j = jpa();

        if (j == null) {
            throw new IllegalStateException(
                    "Paginated reports require JPA repository mode"
            );
        }

        return j.getHighValuePaged(threshold, pageable);
    }
}