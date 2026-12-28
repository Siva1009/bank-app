/* =========================================
   BANK APPLICATION - PHASE 5
   API CLIENT
   ========================================= */

(() => {

    "use strict";

    const API_BASE = "/api";

    const API_MODE =
        new URLSearchParams(location.search).get("mode") ||
        localStorage.getItem("API_MODE") ||
        "mock";

    const API_DEBUG = localStorage.getItem("API_DEBUG") === "1";

    class ApiError extends Error {

        constructor(code, message, field, status) {
            super(message);
            this.name = "ApiError";
            this.code = code;
            this.field = field;
            this.status = status;
        }

    }

    const STORAGE_KEY = "OOP_BANK_MOCK_DB";

const clone = value => JSON.parse(JSON.stringify(value));

const db = (() => {

    if (API_MODE === "mock") {

        const savedData = localStorage.getItem(STORAGE_KEY);

        if (savedData) {
            try {
                return JSON.parse(savedData);
            } catch (error) {
                console.error("Saved database is corrupted.", error);
            }
        }

        if (!window.MOCK_DB) {
            throw new Error(
                "fixtures.js must load before api-client.js"
            );
        }

        return clone(window.MOCK_DB);
    }

    return window.MOCK_DB;

})();

function persistDatabase() {

    if (API_MODE === "mock") {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(db)
        );
    }

}
    const idempotencyCache = new Map();

    let nextTransactionId = Math.max(
        0,
        ...db.transactions.map(tx => Number(tx.id) || 0)
    ) + 1;

    function fail(code, message, field, status) {
        throw new ApiError(code, message, field, status);
    }

    function log(direction, method, path, data) {

        if (API_DEBUG || API_MODE === "live") {
            console.log(
                `[api:${API_MODE}] ${direction} ${method} ${path}`,
                data || ""
            );
        }

    }

    function validateAmount(amount) {

        const value = Number(amount);

        if (!Number.isFinite(value) || value <= 0 ||
            Math.round(value * 100) !== value * 100) {

            fail(
                "INVALID_AMOUNT",
                "Amount must be positive and have at most 2 decimal places",
                "amount",
                400
            );

        }

        return value;

    }

    function getAccount(number) {

        const account = db.accounts.find(
            a => a.accountNumber === number
        );

        if (!account) {
            fail(
                "ACCOUNT_NOT_FOUND",
                "Account not found",
                "accountNumber",
                404
            );
        }

        return account;

    }

    function addTransaction(account, type, amount, description) {

        const tx = {
            id: nextTransactionId++,
            accountNumber: account.accountNumber,
            type,
            amount,
            balanceAfter: account.balance,
            description,
            createdAt: new Date().toISOString()
        };

        db.transactions.push(tx);

        persistDatabase();

        return tx;
    }

    function mockRequest(method, path, body = {}, headers = {}) {

        // LOGIN

        if (method === "POST" && path === "/auth/login") {

            const customer = db.customers.find(
                c => c.email === body.email
            );

            if (!customer ||
                customer.passwordHash !== "$mock$" + body.password) {

                fail(
                    "UNAUTHORIZED",
                    "Invalid email or password",
                    "email",
                    401
                );

            }

            return {
                customer: {
                    id: customer.id,
                    name: customer.name,
                    email: customer.email
                },
                token: "mock-token"
            };

        }

        // ACCOUNT LIST

        if (method === "GET" && path === "/accounts") {
            return clone(db.accounts);
        }

        // ACCOUNT DETAILS

        let match = path.match(/^\/accounts\/([^/]+)$/);

        if (method === "GET" && match) {
            return clone(getAccount(match[1]));
        }

        // ACCOUNT TRANSACTIONS

        match = path.match(/^\/accounts\/([^/]+)\/transactions$/);

        if (method === "GET" && match) {

            getAccount(match[1]);

            return clone(
                db.transactions.filter(
                    tx => tx.accountNumber === match[1]
                )
            );

        }

        // DEPOSIT

        if (method === "POST" && path === "/transactions/deposit") {

            const amount = validateAmount(body.amount);
            const account = getAccount(body.accountNumber);

            account.balance = Number(
                (account.balance + amount).toFixed(2)
            );

            const tx = addTransaction(
                account,
                "DEPOSIT",
                amount,
                "Cash deposit"
            );

            return {
                account: clone(account),
                transaction: clone(tx)
            };

        }

        // WITHDRAW

        if (method === "POST" && path === "/transactions/withdraw") {

            const amount = validateAmount(body.amount);
            const account = getAccount(body.accountNumber);

            const minimum = account.accountType === "SAVINGS"
                ? 1000
                : -(account.overdraftLimit || 0);

            if (account.balance - amount < minimum) {

                fail(
                    "INSUFFICIENT_FUNDS",
                    "Withdrawal denied: minimum balance or overdraft limit would be exceeded",
                    "amount",
                    422
                );

            }

            account.balance = Number(
                (account.balance - amount).toFixed(2)
            );

            const tx = addTransaction(
                account,
                "WITHDRAW",
                amount,
                "Cash withdrawal"
            );

            return {
                account: clone(account),
                transaction: clone(tx)
            };

        }

        // TRANSFER

        if (method === "POST" && path === "/transactions/transfer") {

            const key = headers["Idempotency-Key"];

            if (!key) {
                fail(
                    "VALIDATION_ERROR",
                    "Idempotency-Key is required",
                    null,
                    400
                );
            }

            const payload = JSON.stringify(body);
            const cached = idempotencyCache.get(key);

            if (cached) {

                if (cached.payload !== payload) {
                    fail(
                        "VALIDATION_ERROR",
                        "Idempotency key reused with different data",
                        null,
                        409
                    );
                }

                return clone(cached.result);

            }

            const amount = validateAmount(body.amount);

            if (body.fromAccount === body.toAccount) {
                fail(
                    "VALIDATION_ERROR",
                    "Source and destination accounts must be different",
                    "toAccount",
                    400
                );
            }

            const from = getAccount(body.fromAccount);
            const to = getAccount(body.toAccount);

            const minimum = from.accountType === "SAVINGS"
                ? 1000
                : -(from.overdraftLimit || 0);

            if (from.balance - amount < minimum) {
                fail(
                    "INSUFFICIENT_FUNDS",
                    "Insufficient available balance",
                    "amount",
                    422
                );
            }

            from.balance = Number(
                (from.balance - amount).toFixed(2)
            );

            to.balance = Number(
                (to.balance + amount).toFixed(2)
            );

            const txOut = addTransaction(
                from,
                "TRANSFER_OUT",
                amount,
                "Transfer to " + to.accountNumber
            );

            const txIn = addTransaction(
                to,
                "TRANSFER_IN",
                amount,
                "Transfer from " + from.accountNumber
            );

            const result = {
                from: clone(from),
                to: clone(to),
                txOut: clone(txOut),
                txIn: clone(txIn)
            };

            idempotencyCache.set(key, {
                payload,
                result: clone(result)
            });

            return result;

        }

        // HIGH VALUE REPORT

        if (method === "GET" && path.startsWith("/reports/high-value")) {

            const params = new URLSearchParams(path.split("?")[1] || "");
            const threshold = Number(params.get("threshold") || 0);

            return clone(
                db.accounts.filter(a => a.balance >= threshold)
            );

        }

        // TOTALS BY ACCOUNT TYPE

        if (method === "GET" && path === "/reports/totals-by-type") {

            return ["SAVINGS", "CURRENT"].map(type => {

                const accounts = db.accounts.filter(
                    a => a.accountType === type
                );

                return {
                    accountType: type,
                    count: accounts.length,
                    totalBalance: accounts.reduce(
                        (sum, a) => sum + a.balance,
                        0
                    )
                };

            });

        }

        // DEPOSITS BY TYPE

        if (method === "GET" && path === "/reports/deposits-by-type") {

            return ["SAVINGS", "CURRENT"].map(type => {

                const numbers = db.accounts
                    .filter(a => a.accountType === type)
                    .map(a => a.accountNumber);

                return {
                    accountType: type,
                    totalDeposits: db.transactions
                        .filter(tx =>
                            numbers.includes(tx.accountNumber) &&
                            tx.type === "DEPOSIT"
                        )
                        .reduce((sum, tx) => sum + tx.amount, 0)
                };

            });

        }

        // TOP TRANSACTIONS

        if (method === "GET" && path.startsWith("/reports/top-transactions")) {

            const params = new URLSearchParams(path.split("?")[1] || "");
            const n = Math.max(1, Number(params.get("n")) || 5);

            return clone(
                [...db.transactions]
                    .sort((a, b) => b.amount - a.amount)
                    .slice(0, n)
            );

        }

        // TOP CUSTOMERS

        if (method === "GET" && path.startsWith("/reports/top-customers")) {

            return clone(
                db.customers.map(customer => {

                    const accounts = db.accounts.filter(
                        a => a.customerId === customer.id
                    );

                    return {
                        customerId: customer.id,
                        name: customer.name,
                        email: customer.email,
                        totalBalance: accounts.reduce(
                            (sum, a) => sum + a.balance,
                            0
                        )
                    };

                }).sort((a, b) => b.totalBalance - a.totalBalance)
            );

        }

        fail(
            "NOT_FOUND",
            "API endpoint not implemented: " + path,
            null,
            404
        );

    }

    async function request(method, path, body, headers = {}) {

        log("→", method, path, body);

        try {

            let result;

            if (API_MODE === "mock") {

                await new Promise(resolve => setTimeout(resolve, 200));

                result = mockRequest(method, path, body, headers);

            } else if (API_MODE === "live") {

                const response = await fetch(API_BASE + path, {
                    method,
                    headers: {
                        "Content-Type": "application/json",
                        ...headers
                    },
                    body: body ? JSON.stringify(body) : undefined
                });

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    fail(
                        data.code || "HTTP_ERROR",
                        data.message || response.statusText,
                        data.field,
                        response.status
                    );
                }

                result = data;

            } else {

                throw new Error("Invalid API_MODE: " + API_MODE);

            }

            log("←", method, path, result);

            return clone(result);

        } catch (error) {

            log("ERROR", method, path, error.message);

            if (error instanceof ApiError) {
                throw error;
            }

            throw new ApiError(
                "NETWORK_ERROR",
                error.message || "Network request failed",
                null,
                0
            );

        }

    }

    window.api = {

        mode: API_MODE,

        request,

        login: body =>
            request("POST", "/auth/login", body),

        getAccounts: () =>
            request("GET", "/accounts"),

        getAccount: number =>
            request("GET", "/accounts/" + encodeURIComponent(number)),

        getTransactions: number =>
            request(
                "GET",
                "/accounts/" + encodeURIComponent(number) + "/transactions"
            ),

        deposit: body =>
            request("POST", "/transactions/deposit", body),

        withdraw: body =>
            request("POST", "/transactions/withdraw", body),

        transfer: (body, key) =>
            request(
                "POST",
                "/transactions/transfer",
                body,
                { "Idempotency-Key": key }
            ),

        highValue: threshold =>
            request(
                "GET",
                "/reports/high-value?threshold=" + encodeURIComponent(threshold)
            ),

        totalsByType: () =>
            request("GET", "/reports/totals-by-type"),

        depositsByType: () =>
            request("GET", "/reports/deposits-by-type"),

        topTransactions: n =>
            request("GET", "/reports/top-transactions?n=" + encodeURIComponent(n)),

        topCustomers: n =>
            request("GET", "/reports/top-customers?n=" + encodeURIComponent(n))

    };

    window.ApiError = ApiError;

    console.log("Bank API Client initialized. Mode:", API_MODE);

})();