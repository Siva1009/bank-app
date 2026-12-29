package com.example.bank.service;

import com.example.bank.*;
import com.example.bank.jpa.entity.AccountEntity;
import com.example.bank.jpa.entity.CurrentAccountEntity;
import com.example.bank.jpa.entity.TransactionEntity;
import com.example.bank.jpa.mapper.BankMapper;
import com.example.bank.jpa.repository.AccountJpaRepository;
import com.example.bank.jpa.repository.TransactionJpaRepository;
import com.example.bank.jpa.spec.AccountSpecs;
import com.example.bank.web.dto.AccountDto;
import com.example.bank.web.dto.TransactionDto;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional(rollbackFor = Exception.class)
@ConditionalOnProperty(
        name = "bank.repository",
        havingValue = "jpa",
        matchIfMissing = true
)
public class JpaBankingService {

    private final AccountJpaRepository accountRepo;
    private final TransactionJpaRepository txRepo;
    private final BankMapper mapper;

    public JpaBankingService(
            AccountJpaRepository accountRepo,
            TransactionJpaRepository txRepo,
            BankMapper mapper) {

        this.accountRepo = accountRepo;
        this.txRepo = txRepo;
        this.mapper = mapper;
    }

    // DEPOSIT

    public void deposit(String accountNumber, double amount)
            throws AccountNotFoundException {

        AccountEntity entity = lockAndLoad(accountNumber);

        Account account = mapper.toDomain(entity, false);

        account.deposit(amount);

        persistMutations(account, entity);
    }

    // WITHDRAW

    public void withdraw(String accountNumber, double amount)
            throws AccountNotFoundException, InsufficientFundsException {

        AccountEntity entity = lockAndLoad(accountNumber);

        Account account = mapper.toDomain(entity, false);

        account.withdraw(amount);

        persistMutations(account, entity);
    }

    // TRANSFER

    public void transfer(
            String fromAcc,
            String toAcc,
            double amount)
            throws AccountNotFoundException, InsufficientFundsException {

        if (fromAcc.equals(toAcc)) {
            throw new IllegalArgumentException(
                    "Source and destination accounts must be different"
            );
        }

        String first = fromAcc.compareTo(toAcc) <= 0 ? fromAcc : toAcc;
        String second = fromAcc.compareTo(toAcc) <= 0 ? toAcc : fromAcc;

        AccountEntity firstEntity = lockAndLoad(first);
        AccountEntity secondEntity = lockAndLoad(second);

        AccountEntity fromEntity =
                first.equals(fromAcc) ? firstEntity : secondEntity;

        AccountEntity toEntity =
                first.equals(fromAcc) ? secondEntity : firstEntity;

        Account fromAccount = mapper.toDomain(fromEntity, false);
        Account toAccount = mapper.toDomain(toEntity, false);

        fromAccount.withdraw(amount);
        toAccount.deposit(amount);

        fromAccount.recordTransfer(
                TransactionType.TRANSFER_OUT,
                amount,
                "Transfer to " + toAcc
        );

        toAccount.recordTransfer(
                TransactionType.TRANSFER_IN,
                amount,
                "Transfer from " + fromAcc
        );

        persistMutations(fromAccount, fromEntity);
        persistMutations(toAccount, toEntity);
    }

    // APPLY INTEREST

    public void applyInterest(String accountNumber)
            throws AccountNotFoundException {

        AccountEntity entity = lockAndLoad(accountNumber);

        Account account = mapper.toDomain(entity, false);

        if (!(account instanceof SavingsAccount savingsAccount)) {
            throw new IllegalArgumentException(
                    "Interest can only be applied to savings accounts"
            );
        }

        savingsAccount.applyInterest();

        persistMutations(account, entity);
    }

    // TOP TRANSACTIONS

    @Transactional(readOnly = true)
    public List<Transaction> getTopTransactions(int n) {

        return txRepo.findTopByAmountDesc(
                        PageRequest.of(0, Math.max(1, n))
                )
                .stream()
                .map(mapper::toDomain)
                .toList();
    }

    // GET TRANSACTIONS BY ACCOUNT - WITH DATABASE IDs

    @Transactional(readOnly = true)
    public List<TransactionEntity> getTransactionsByAccount(
            String accountNumber) {

        return txRepo.findByAccountNumber(accountNumber);
    }

    // TOTAL DEPOSITS BY ACCOUNT TYPE

    @Transactional(readOnly = true)
    public Map<AccountType, Double> getTotalDepositsByAccountType() {

        return txRepo.findAllByTypeWithAccount(TransactionType.DEPOSIT)
                .stream()
                .collect(Collectors.groupingBy(
                        transaction -> mapper.toDomain(
                                transaction.getAccount(), false
                        ).getType(),
                        Collectors.summingDouble(
                                transaction -> transaction.getAmount()
                                        .doubleValue()
                        )
                ));
    }

    // PHASE 10: PAGINATED AND FILTERED ACCOUNTS

    @Transactional(readOnly = true)
    public Page<AccountDto> getAccountsPage(
            String accountNumber,
            String customerName,
            String email,
            BigDecimal minBalance,
            BigDecimal maxBalance,
            Pageable pageable) {

        Specification<AccountEntity> specification =
                AccountSpecs.hasAccountNumber(accountNumber)
                        .and(AccountSpecs.hasCustomerName(customerName))
                        .and(AccountSpecs.hasCustomerEmail(email))
                        .and(AccountSpecs.balanceGreaterThanOrEqual(minBalance))
                        .and(AccountSpecs.balanceLessThanOrEqual(maxBalance));

        return accountRepo.findAll(specification, pageable)
                .map(AccountDto::fromEntity);
    }

    // PHASE 10: UPDATE ACCOUNT

    public AccountDto patchAccount(
            String accountNumber,
            Double overdraftLimit)
            throws AccountNotFoundException {

        if (overdraftLimit == null || overdraftLimit < 0) {
            throw new IllegalArgumentException(
                    "Overdraft limit must be zero or greater"
            );
        }

        AccountEntity entity = lockAndLoad(accountNumber);

        if (!(entity instanceof CurrentAccountEntity current)) {
            throw new IllegalArgumentException(
                    "Overdraft limit can only be updated for current accounts"
            );
        }

        current.setOverdraftLimit(
                BigDecimal.valueOf(overdraftLimit)
        );

        accountRepo.save(current);

        return AccountDto.fromEntity(current);
    }

    // PHASE 10: DELETE ACCOUNT

    public void deleteAccount(String accountNumber)
            throws AccountNotFoundException {

        AccountEntity entity = accountRepo.findById(accountNumber)
                .orElseThrow(
                        () -> new AccountNotFoundException(accountNumber)
                );

        accountRepo.delete(entity);
    }

    // PHASE 10: PAGINATED ACCOUNT STATEMENT

    @Transactional(readOnly = true)
    public Page<TransactionDto> getStatementPage(
            String accountNumber,
            Pageable pageable) {

        return txRepo.findStatementPage(accountNumber, pageable)
                .map(TransactionDto::fromEntity);
    }

    // PHASE 10: PAGINATED TOP TRANSACTIONS

    @Transactional(readOnly = true)
    public Page<TransactionDto> getTopTransactionsPage(
            Pageable pageable) {

        return txRepo.findTopTransactionsPage(pageable)
                .map(TransactionDto::fromEntity);
    }

    // PHASE 10: PAGINATED HIGH-VALUE ACCOUNTS

    @Transactional(readOnly = true)
    public Page<AccountDto> getHighValuePaged(
            BigDecimal threshold,
            Pageable pageable) {

        Specification<AccountEntity> specification =
                AccountSpecs.balanceGreaterThanOrEqual(threshold);

        return accountRepo.findAll(specification, pageable)
                .map(AccountDto::fromEntity);
    }

    // LOCK AND LOAD ACCOUNT

    private AccountEntity lockAndLoad(String accountNumber)
            throws AccountNotFoundException {

        return accountRepo.findByAccountNumberForUpdate(accountNumber)
                .orElseThrow(
                        () -> new AccountNotFoundException(accountNumber)
                );
    }

    // SAVE CHANGES

    private void persistMutations(
            Account account,
            AccountEntity entity) {

        entity.setBalance(
                BigDecimal.valueOf(account.getBalance())
        );

        accountRepo.save(entity);

        for (Transaction transaction : account.getTransactions()) {

            txRepo.save(
                    mapper.toNewTransactionEntity(
                            transaction,
                            entity
                    )
            );
        }
    }
}