package com.example.bank;
public class Main {

    public static void main(String[] args) {

        // Phase 3: Repository configuration

        AccountRepository repository =
                "jdbc".equalsIgnoreCase(System.getenv("BANK_MODE"))
                        ? new JdbcAccountRepository()
                        : new InMemoryAccountRepository();

        // Dependency injection

        BankService service = new BankService(repository);

        // Start banking application

        new BankUI(service).run();
    }
}
