package com.example.bank.web;

import com.example.bank.Account;
import com.example.bank.AccountNotFoundException;
import com.example.bank.BankService;
import com.example.bank.InsufficientFundsException;
import com.example.bank.Transaction;
import com.example.bank.web.dto.*;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final BankService service;

    public TransactionController(BankService service) {
        this.service = service;
    }

    @PostMapping("/deposit")
    public TransactionResult deposit(
            @Valid @RequestBody DepositRequest req)
            throws AccountNotFoundException {

        service.deposit(req.accountNumber(), req.amount());

        Account a = service.getAccount(req.accountNumber());
        List<Transaction> txs = a.getTransactions();
        Transaction last = txs.get(txs.size() - 1);

        return new TransactionResult(
                AccountDto.from(a),
                TransactionDto.from(last, txs.size())
        );
    }

    @PostMapping("/withdraw")
    public TransactionResult withdraw(
            @Valid @RequestBody WithdrawRequest req)
            throws AccountNotFoundException, InsufficientFundsException {

        service.withdraw(req.accountNumber(), req.amount());

        Account a = service.getAccount(req.accountNumber());
        List<Transaction> txs = a.getTransactions();
        Transaction last = txs.get(txs.size() - 1);

        return new TransactionResult(
                AccountDto.from(a),
                TransactionDto.from(last, txs.size())
        );
    }

    @PostMapping("/transfer")
    public TransferResult transfer(
            @Valid @RequestBody TransferRequest req)
            throws AccountNotFoundException, InsufficientFundsException {

        service.transfer(
                req.fromAccount(),
                req.toAccount(),
                req.amount()
        );

        Account from = service.getAccount(req.fromAccount());
        Account to = service.getAccount(req.toAccount());

        List<Transaction> ftxs = from.getTransactions();
        List<Transaction> ttxs = to.getTransactions();

        return new TransferResult(
                AccountDto.from(from),
                AccountDto.from(to),
                TransactionDto.from(
                        ftxs.get(ftxs.size() - 1), ftxs.size()),
                TransactionDto.from(
                        ttxs.get(ttxs.size() - 1), ttxs.size())
        );
    }
}