package com.example.bank;

import com.example.bank.service.JpaBankingService;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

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

    // Constructor for the original console application
    public BankService(AccountRepository repository) {
        this.repository = repository;
        this.jpaProvider = null;
    }

    // Constructor for the Spring Boot application
    @Autowired
    public BankService(
            AccountRepository repository,
            ObjectProvider<JpaBankingService> jpaProvider) {

        this.repository = repository;
        this.jpaProvider = jpaProvider;
    }

    // Get JPA service when available
    private JpaBankingService jpa() {
        return jpaProvider != null
                ? jpaProvider.getIfAvailable()
                : null;
    }

    // Get account details
    public Account getAccount(String accountNumber)
            throws AccountNotFoundException {

        return repository.findByNumber(accountNumber);
    }

    // Deposit money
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

    // Withdraw money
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

    // Transfer money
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

    // Apply interest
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

    // Get top transactions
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

    // Open savings account
    public Account openSavingsAccount(
            Customer customer,
            double initialDeposit) {

        Account account = new SavingsAccount(customer, initialDeposit);

        repository.save(account);

        return account;
    }

    // Open current account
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

    // Check balance
    public double checkBalance(String accountNumber)
            throws AccountNotFoundException {

        return repository.findByNumber(accountNumber).getBalance();
    }

    // Get account statement
    public List<Transaction> getStatement(String accountNumber)
            throws AccountNotFoundException {

        return repository.findByNumber(accountNumber).getTransactions();
    }

    // Get all accounts
    public List<Account> getAllAccounts() {
        return repository.findAll();
    }

    // Get accounts by customer
    public List<Account> getAccountsByCustomer(String customerId) {
        return repository.findByCustomer(customerId);
    }

    // Get high-value accounts
    public List<Account> getHighValueAccounts(double threshold) {

        return repository.findAll().stream()
                .filter(account -> account.getBalance() >= threshold)
                .sorted(
                        Comparator.comparingDouble(Account::getBalance)
                                .reversed()
                )
                .toList();
    }

    // Get total balance by account type
    public Map<AccountType, Double> getTotalBalanceByAccountType() {

        return repository.findAll().stream()
                .collect(Collectors.groupingBy(
                        Account::getType,
                        TreeMap::new,
                        Collectors.summingDouble(Account::getBalance)
                ));
    }

    // Get total deposits by account type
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

    // Get richest account
    public Optional<Account> getRichestAccount() {

        return repository.findAll().stream()
                .max(
                        Comparator.comparingDouble(Account::getBalance)
                );
    }

    // Group accounts by type
    public Map<AccountType, List<Account>> groupAccountsByType() {

        return repository.findAll().stream()
                .collect(Collectors.groupingBy(Account::getType));
    }

    // Get accounts sorted by balance
    public List<Account> getAccountsSortedByBalance() {

        return repository.findAll().stream()
                .sorted(
                        Comparator.comparingDouble(Account::getBalance)
                                .reversed()
                )
                .toList();
    }

    // Calculate total balance for each customer
    public Map<String, Double> getCustomerTotalBalance() {

        return repository.findAll().stream()
                .collect(Collectors.groupingBy(
                        account -> account.getCustomer().getId()
                                + " - "
                                + account.getCustomer().getName(),
                        Collectors.summingDouble(Account::getBalance)
                ));
    }

    // Get top customers by balance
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
}