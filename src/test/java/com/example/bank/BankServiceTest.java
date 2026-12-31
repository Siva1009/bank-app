package com.example.bank;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class BankServiceTest {

    private InMemoryAccountRepository repository;
    private BankService bankService;
    private Customer customer;

    @BeforeEach
    void setUp() {
        repository = new InMemoryAccountRepository();
        bankService = new BankService(repository);
        customer = new Customer(
                "TEST001",
                "Test Customer",
                "test@example.com"
        );
    }

    // TEST 1: Open a savings account successfully.

    @Test
    void shouldOpenSavingsAccount() throws Exception {

        Account account = bankService.openSavingsAccount(
                customer,
                2000.0
        );

        assertNotNull(account);
        assertEquals(AccountType.SAVINGS, account.getType());
        assertEquals(2000.0, account.getBalance(), 0.001);
        assertEquals(
                account.getAccountNumber(),
                repository.findByNumber(account.getAccountNumber())
                        .getAccountNumber()
        );
        assertEquals(1, account.getTransactions().size());
    }

    // TEST 2: Reject savings account below minimum deposit.

    @Test
    void shouldRejectSavingsAccountBelowMinimumDeposit() {

        assertThrows(
                IllegalArgumentException.class,
                () -> bankService.openSavingsAccount(customer, 500.0)
        );

        assertTrue(repository.findAll().isEmpty());
    }

    // TEST 3: Open a current account successfully.

    @Test
    void shouldOpenCurrentAccount() {

        Account account = bankService.openCurrentAccount(
                customer,
                500.0,
                1000.0
        );

        assertNotNull(account);
        assertEquals(AccountType.CURRENT, account.getType());
        assertEquals(500.0, account.getBalance(), 0.001);

        CurrentAccount currentAccount = (CurrentAccount) account;

        assertEquals(
                1000.0,
                currentAccount.getOverdraftLimit(),
                0.001
        );
    }

    // TEST 4: Deposit money successfully.

    @Test
    void shouldDepositMoney() throws AccountNotFoundException {

        Account account = bankService.openSavingsAccount(
                customer,
                1000.0
        );

        bankService.deposit(account.getAccountNumber(), 250.0);

        assertEquals(1250.0, account.getBalance(), 0.001);
        assertEquals(2, account.getTransactions().size());
    }

    // TEST 5: Withdraw money successfully.

    @Test
    void shouldWithdrawMoney() throws Exception {

        Account account = bankService.openSavingsAccount(
                customer,
                2000.0
        );

        bankService.withdraw(account.getAccountNumber(), 500.0);

        assertEquals(1500.0, account.getBalance(), 0.001);
        assertEquals(2, account.getTransactions().size());
    }

    // TEST 6: Reject withdrawal that violates savings minimum balance.

    @Test
    void shouldRejectWithdrawalBelowMinimumBalance() throws Exception {

        Account account = bankService.openSavingsAccount(
                customer,
                1500.0
        );

        assertThrows(
                InsufficientFundsException.class,
                () -> bankService.withdraw(
                        account.getAccountNumber(),
                        600.0
                )
        );

        assertEquals(1500.0, account.getBalance(), 0.001);
    }

    // TEST 7: Transfer money between two accounts.

    @Test
    void shouldTransferMoneyBetweenAccounts() throws Exception {

        Account source = bankService.openSavingsAccount(
                customer,
                2000.0
        );

        Account destination = bankService.openSavingsAccount(
                new Customer(
                        "TEST002",
                        "Second Customer",
                        "second@example.com"
                ),
                1000.0
        );

        bankService.transfer(
                source.getAccountNumber(),
                destination.getAccountNumber(),
                500.0
        );

        assertEquals(1500.0, source.getBalance(), 0.001);
        assertEquals(1500.0, destination.getBalance(), 0.001);

        assertTrue(source.getTransactions().stream()
                .anyMatch(t -> t.getType() == TransactionType.TRANSFER_OUT));

        assertTrue(destination.getTransactions().stream()
                .anyMatch(t -> t.getType() == TransactionType.TRANSFER_IN));
    }

    // TEST 8: Apply interest to a savings account.

    @Test
    void shouldApplySavingsInterest() throws Exception {

        Account account = bankService.openSavingsAccount(
                customer,
                1000.0
        );

        bankService.applyInterest(account.getAccountNumber());

        assertEquals(1040.0, account.getBalance(), 0.001);

        assertEquals(
                TransactionType.INTEREST,
                account.getTransactions()
                        .get(account.getTransactions().size() - 1)
                        .getType()
        );
    }

    // TEST 9: Return high-value accounts in descending balance order.

    @Test
    void shouldReturnHighValueAccountsInDescendingOrder() {

        bankService.openSavingsAccount(customer, 2000.0);

        bankService.openSavingsAccount(
                new Customer("TEST002", "Customer Two", "two@example.com"),
                3000.0
        );

        bankService.openCurrentAccount(
                new Customer("TEST003", "Customer Three", "three@example.com"),
                500.0,
                1000.0
        );

        List<Account> result =
                bankService.getHighValueAccounts(1500.0);

        assertEquals(2, result.size());
        assertEquals(3000.0, result.get(0).getBalance(), 0.001);
        assertEquals(2000.0, result.get(1).getBalance(), 0.001);
    }

    // TEST 10: Return top transactions by amount.

    @Test
    void shouldReturnTopTransactionsByAmount() throws Exception {

        Account first = bankService.openSavingsAccount(
                customer,
                1000.0
        );

        Account second = bankService.openSavingsAccount(
                new Customer("TEST002", "Customer Two", "two@example.com"),
                2000.0
        );

        bankService.deposit(first.getAccountNumber(), 500.0);

        List<Transaction> result =
                bankService.getTopTransactions(2);

        assertEquals(2, result.size());
        assertEquals(2000.0, result.get(0).getAmount(), 0.001);
        assertEquals(1000.0, result.get(1).getAmount(), 0.001);
    }
}
