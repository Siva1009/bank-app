package com.example.bank.jpa.adapter;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import com.example.bank.Account;
import com.example.bank.AccountNotFoundException;
import com.example.bank.AccountRepository;
import com.example.bank.Customer;
import com.example.bank.jpa.entity.AccountEntity;
import com.example.bank.jpa.entity.UserEntity;
import com.example.bank.jpa.mapper.BankMapper;
import com.example.bank.jpa.repository.AccountJpaRepository;
import com.example.bank.jpa.repository.TransactionJpaRepository;
import com.example.bank.jpa.repository.UserJpaRepository;

import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
@Transactional
@ConditionalOnProperty(
        name = "bank.repository",
        havingValue = "jpa",
        matchIfMissing = true
)
public class JpaAccountRepositoryAdapter implements AccountRepository {

    private final AccountJpaRepository accountRepository;
    private final UserJpaRepository userRepository;
    private final TransactionJpaRepository transactionRepository;
    private final BankMapper mapper;

    public JpaAccountRepositoryAdapter(
            AccountJpaRepository accountRepository,
            UserJpaRepository userRepository,
            TransactionJpaRepository transactionRepository,
            BankMapper mapper) {

        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.mapper = mapper;
    }

    @Override
    public void save(Account account) {

        AccountEntity entity = accountRepository
                .findByAccountNumberWithDetails(account.getAccountNumber())
                .orElse(null);

        int existingTransactionCount = 0;

        if (entity == null) {

            Customer customer = account.getCustomer();

            UserEntity owner = userRepository.findById(customer.getId())
                    .orElseGet(() -> userRepository.save(
                            mapper.toEntity(customer)
                    ));

            entity = mapper.toNewEntity(account, owner);

            entity = accountRepository.save(entity);

        } else {

            existingTransactionCount = entity.getTransactions().size();

            entity.setBalance(
                    java.math.BigDecimal.valueOf(account.getBalance())
            );

            entity = accountRepository.save(entity);
        }

        List<com.example.bank.Transaction> transactions =
                account.getTransactions();

        for (int i = existingTransactionCount;
             i < transactions.size();
             i++) {

            transactionRepository.save(
                    mapper.toNewTransactionEntity(
                            transactions.get(i),
                            entity
                    )
            );
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Account findByNumber(String accountNumber)
            throws AccountNotFoundException {

        AccountEntity entity = accountRepository
                .findByAccountNumberWithDetails(accountNumber)
                .orElseThrow(() ->
                        new AccountNotFoundException(accountNumber)
                );

        return mapper.toDomain(entity, true);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Account> findAll() {

        return accountRepository.findAllWithCustomer()
                .stream()
                .map(entity -> mapper.toDomain(entity, false))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Account> findByCustomer(String customerId) {

        return accountRepository.findAllWithCustomer()
                .stream()
                .filter(entity ->
                        entity.getCustomer().getId().equals(customerId)
                )
                .map(entity -> mapper.toDomain(entity, false))
                .toList();
    }

    @Override
    public void delete(String accountNumber) {

        accountRepository.deleteById(accountNumber);
    }
}