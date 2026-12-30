import MOCK_DB from "../js/fixtures.js";
import { sessionStore } from "../auth/sessionStore.js";

"use strict";

// =========================================
// CONFIGURATION
// =========================================

const API_BASE = "/api/v1";

const API_MODE =
    new URLSearchParams(location.search).get("mode") ||
    localStorage.getItem("API_MODE") ||
    "live";

const API_DEBUG = localStorage.getItem("API_DEBUG") === "1";

const STORAGE_KEY = "OOP_BANK_MOCK_DB";

// =========================================
// PAGE RESPONSE HANDLER
// =========================================

function unwrapPageResponse(data) {
    if (
        data &&
        typeof data === "object" &&
        Array.isArray(data.content) &&
        typeof data.totalElements === "number"
    ) {
        return data.content;
    }

    return data;
}

// =========================================
// CUSTOM API ERROR
// =========================================

export class ApiError extends Error {
    constructor(code, message, field = null, status = 0) {
        super(message);
        this.name = "ApiError";
        this.code = code;
        this.field = field;
        this.status = status;
    }
}

// =========================================
// HELPERS
// =========================================

const clone = value => JSON.parse(JSON.stringify(value));

function fail(code, message, field = null, status = 400) {
    throw new ApiError(code, message, field, status);
}

function sanitizeLogData(value) {
    const sensitiveKeys = new Set([
        "password",
        "token",
        "authorization",
        "setupkey",
        "secret",
        "apikey",
        "refreshtoken"
    ]);

    if (Array.isArray(value)) {
        return value.map(sanitizeLogData);
    }

    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => {
                const normalizedKey = key
                    .toLowerCase()
                    .replace(/[-_]/g, "");

                return [
                    key,
                    sensitiveKeys.has(normalizedKey)
                        ? "[REDACTED]"
                        : sanitizeLogData(item)
                ];
            })
        );
    }

    return value;
}

function log(direction, method, path, data) {
    if (API_DEBUG || API_MODE === "live") {
        console.log(
            `[api:${API_MODE}] ${direction} ${method} ${path}`,
            sanitizeLogData(data) || ""
        );
    }
}

function validateAmount(amount) {
    const value = Number(amount);

    if (
        !Number.isFinite(value) ||
        value <= 0 ||
        Math.round(value * 100) !== value * 100
    ) {
        fail(
            "INVALID_AMOUNT",
            "Amount must be positive and have at most 2 decimal places",
            "amount",
            400
        );
    }

    return value;
}

// =========================================
// MOCK DATABASE
// =========================================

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

        return clone(MOCK_DB);
    }

    return null;
})();

function persistDatabase() {
    if (API_MODE === "mock") {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(db)
        );
    }
}

let nextTransactionId = db
    ? Math.max(
        0,
        ...db.transactions.map(tx => Number(tx.id) || 0)
    ) + 1
    : 1;

// Mock-only idempotency cache
const idempotencyCache = new Map();

// =========================================
// MOCK ACCOUNT HELPERS
// =========================================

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
        balanceAfter: Number(account.balance),
        description,
        createdAt: new Date().toISOString()
    };

    db.transactions.push(tx);
    persistDatabase();

    return tx;
}

// =========================================
// MOCK API
// =========================================

function mockRequest(method, path, body = {}, headers = {}) {

    // LOGIN
    if (method === "POST" && path === "/auth/login") {
        const customer = db.customers.find(
            c => c.email === body.email
        );

        if (
            !customer ||
            customer.passwordHash !== "$mock$" + body.password
        ) {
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
                email: customer.email,
                role: customer.role || "CUSTOMER"
            },
            token: "mock-token"
        };
    }

    // GET ALL ACCOUNTS
    if (method === "GET" && path === "/accounts") {
        return clone(db.accounts);
    }

    // CREATE ACCOUNT
    if (method === "POST" && path === "/accounts") {
        const customer = db.customers.find(
            c => c.id === body.customerId
        );

        if (!customer) {
            fail(
                "CUSTOMER_NOT_FOUND",
                "Customer not found",
                "customerId",
                404
            );
        }

        const accountType =
            String(body.accountType || "").toUpperCase();

        if (!["SAVINGS", "CURRENT"].includes(accountType)) {
            fail(
                "VALIDATION_ERROR",
                "Account type must be SAVINGS or CURRENT",
                "accountType",
                400
            );
        }

        const highestNumber = db.accounts.reduce(
            (max, account) => {
                const number = Number(
                    account.accountNumber.replace("ACC", "")
                );

                return Math.max(max, number || 0);
            },
            1000
        );

        const accountNumber = "ACC" + (highestNumber + 1);

        const initialBalance =
            accountType === "SAVINGS" ? 1000 : 0;

        const account = {
            accountNumber,
            customerId: customer.id,
            accountType,
            balance: initialBalance,
            nickname: "",
            overdraftLimit:
                accountType === "CURRENT" ? 5000 : null,
            createdAt: new Date().toISOString()
        };

        db.accounts.push(account);

        if (initialBalance > 0) {
            addTransaction(
                account,
                "DEPOSIT",
                initialBalance,
                "Initial account funding"
            );
        } else {
            persistDatabase();
        }

        return clone(account);
    }

    // UPDATE ACCOUNT NICKNAME
    if (method === "PUT" && path === "/accounts/update") {
        if (!body.accountNumber) {
            fail(
                "VALIDATION_ERROR",
                "Account number is required",
                "accountNumber",
                400
            );
        }

        const account = getAccount(body.accountNumber);

        if (
            !body.customerId ||
            account.customerId !== body.customerId
        ) {
            fail(
                "UNAUTHORIZED",
                "You cannot update another customer's account",
                "customerId",
                403
            );
        }

        const nickname = String(body.nickname || "").trim();

        if (nickname.length < 2 || nickname.length > 30) {
            fail(
                "VALIDATION_ERROR",
                "Nickname must contain 2 to 30 characters",
                "nickname",
                400
            );
        }

        account.nickname = nickname;
        persistDatabase();

        return {
            success: true,
            account: clone(account),
            message: "Account nickname updated successfully"
        };
    }

    // CLOSE ACCOUNT
    if (method === "POST" && path === "/accounts/close") {
        if (!body.accountNumber) {
            fail(
                "VALIDATION_ERROR",
                "Account number is required",
                "accountNumber",
                400
            );
        }

        const account = getAccount(body.accountNumber);

        if (
            !body.customerId ||
            account.customerId !== body.customerId
        ) {
            fail(
                "UNAUTHORIZED",
                "You cannot close another customer's account",
                "customerId",
                403
            );
        }

        if (Number(account.balance) !== 0) {
            fail(
                "ACCOUNT_BALANCE_NOT_ZERO",
                "Account balance must be zero before closure",
                "balance",
                422
            );
        }

        db.accounts = db.accounts.filter(
            a => a.accountNumber !== body.accountNumber
        );

        persistDatabase();

        return {
            success: true,
            accountNumber: body.accountNumber,
            message: "Account closed successfully"
        };
    }

    // GET ACCOUNT DETAILS
    let match = path.match(/^\/accounts\/([^/]+)$/);

    if (method === "GET" && match) {
        return clone(getAccount(match[1]));
    }

    // GET ACCOUNT TRANSACTIONS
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
            (Number(account.balance) + amount).toFixed(2)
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

        if (Number(account.balance) - amount < minimum) {
            fail(
                "INSUFFICIENT_FUNDS",
                "Withdrawal denied: minimum balance or overdraft limit would be exceeded",
                "amount",
                422
            );
        }

        account.balance = Number(
            (Number(account.balance) - amount).toFixed(2)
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

    // TRANSFER WITH MOCK IDEMPOTENCY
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

        if (Number(from.balance) - amount < minimum) {
            fail(
                "INSUFFICIENT_FUNDS",
                "Insufficient available balance",
                "amount",
                422
            );
        }

        from.balance = Number(
            (Number(from.balance) - amount).toFixed(2)
        );

        to.balance = Number(
            (Number(to.balance) + amount).toFixed(2)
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
        const params = new URLSearchParams(
            path.split("?")[1] || ""
        );

        const threshold = Number(
            params.get("threshold") || 0
        );

        return clone(
            db.accounts.filter(
                a => Number(a.balance) >= threshold
            )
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
                    (sum, a) => sum + Number(a.balance),
                    0
                )
            };
        });
    }

    // DEPOSITS BY ACCOUNT TYPE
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
                    .reduce(
                        (sum, tx) => sum + Number(tx.amount),
                        0
                    )
            };
        });
    }

    // TOP TRANSACTIONS
    if (method === "GET" && path.startsWith("/reports/top-transactions")) {
        const params = new URLSearchParams(
            path.split("?")[1] || ""
        );

        const n = Math.max(
            1,
            Number(params.get("n")) || 5
        );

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
                        (sum, a) => sum + Number(a.balance),
                        0
                    )
                };
            }).sort((a, b) => b.totalBalance - a.totalBalance)
        );
    }

    // UNKNOWN ENDPOINT
    fail(
        "NOT_FOUND",
        "API endpoint not implemented: " + path,
        null,
        404
    );
}

// =========================================
// MAIN REQUEST FUNCTION
// =========================================

export async function request(
    method,
    path,
    body,
    headers = {},
    preservePage = false
) {
    log("->", method, path, body);

    try {
        let result;

        if (API_MODE === "mock") {
            await new Promise(
                resolve => setTimeout(resolve, 200)
            );

            result = mockRequest(
                method,
                path,
                body,
                headers
            );

        } else if (API_MODE === "live") {

            const token = sessionStore.getToken();

            const requestHeaders = {
                "Content-Type": "application/json",
                ...headers
            };

            if (token && !requestHeaders.Authorization) {
                requestHeaders.Authorization = `Bearer ${token}`;
            }

            const response = await fetch(API_BASE + path, {
                method,
                headers: requestHeaders,
                body: body
                    ? JSON.stringify(body)
                    : undefined
            });

            const data = await response
                .json()
                .catch(() => ({}));

            if (response.status === 401
                    && !path.startsWith("/auth/")) {

                sessionStore.clear();

                if (window.location.hash !== "#/login") {
                    window.location.hash = "#/login";
                }
            }

            if (!response.ok) {
                fail(
                    data.code || "HTTP_ERROR",
                    data.message || response.statusText,
                    data.field,
                    response.status
                );
            }

            result = preservePage
                ? data
                : unwrapPageResponse(data);

        } else {
            throw new Error(
                "Invalid API_MODE: " + API_MODE
            );
        }

        log("<-", method, path, result);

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
// =========================================
// PUBLIC BANK API
// =========================================

export const bankApi = {

    mode: API_MODE,

    request,

    // AUTHENTICATION
    login: body =>
        request("POST", "/auth/login", body),

    register: body =>
        request("POST", "/auth/register", body),

    // ACCOUNTS
    getAccounts: () =>
        request("GET", "/accounts"),

    getAccountsPage: (page = 0, size = 10, filters = {}) => {
        const params = new URLSearchParams({
            page: String(page),
            size: String(size)
        });

        Object.entries(filters || {}).forEach(([key, value]) => {
            if (
                value !== undefined &&
                value !== null &&
                value !== ""
            ) {
                params.set(key, String(value));
            }
        });

        return request(
            "GET",
            "/accounts?" + params.toString(),
            undefined,
            {},
            true
        );
    },

    getAccountsPaged: (page = 0, size = 10, filters = {}) => {
        const params = new URLSearchParams({
            page: String(page),
            size: String(size)
        });

        Object.entries(filters || {}).forEach(([key, value]) => {
            if (
                value !== undefined &&
                value !== null &&
                value !== ""
            ) {
                params.set(key, String(value));
            }
        });

        return request(
            "GET",
            "/accounts?" + params.toString(),
            undefined,
            {},
            true
        );
    },

    createAccount: body =>
        request("POST", "/accounts", body),

    updateAccount: body => {
        if (API_MODE === "mock") {
            return request("PUT", "/accounts/update", body);
        }

        throw new ApiError(
            "UNSUPPORTED_OPERATION",
            "Account nickname updates are not supported by the live backend.",
            "nickname",
            501
        );
    },

    closeAccount: body => {
        if (API_MODE === "mock") {
            return request("POST", "/accounts/close", body);
        }

        if (!body?.accountNumber) {
            throw new ApiError(
                "VALIDATION_ERROR",
                "Account number is required",
                "accountNumber",
                400
            );
        }

        return request(
            "DELETE",
            "/accounts/" + encodeURIComponent(body.accountNumber)
        );
    },

    getAccount: number =>
        request(
            "GET",
            "/accounts/" + encodeURIComponent(number)
        ),

    patchAccount: (number, body) =>
        request(
            "PATCH",
            "/accounts/" + encodeURIComponent(number),
            body
        ),

    deleteAccount: number =>
        request(
            "DELETE",
            "/accounts/" + encodeURIComponent(number)
        ),

    // TRANSACTIONS
    getTransactions: number =>
        request(
            "GET",
            "/accounts/" +
            encodeURIComponent(number) +
            "/transactions"
        ),

    getTransactionsPage: (number, page = 0, size = 5) =>
        request(
            "GET",
            "/accounts/" +
            encodeURIComponent(number) +
            "/transactions?page=" +
            encodeURIComponent(page) +
            "&size=" +
            encodeURIComponent(size),
            undefined,
            {},
            true
        ),

    getTransactionsPaged: (number, page = 0, size = 5) =>
        request(
            "GET",
            "/accounts/" +
            encodeURIComponent(number) +
            "/transactions?page=" +
            encodeURIComponent(page) +
            "&size=" +
            encodeURIComponent(size),
            undefined,
            {},
            true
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
            {
                "Idempotency-Key": key
            }
        ),

    // REPORTS
    highValue: threshold =>
        request(
            "GET",
            "/reports/high-value?threshold=" +
            encodeURIComponent(threshold)
        ),

    highValuePage: (threshold = 0, page = 0, size = 10) =>
        request(
            "GET",
            "/reports/high-value?threshold=" +
            encodeURIComponent(threshold) +
            "&page=" +
            encodeURIComponent(page) +
            "&size=" +
            encodeURIComponent(size),
            undefined,
            {},
            true
        ),

    highValuePaged: (threshold = 0, page = 0, size = 10) =>
        request(
            "GET",
            "/reports/high-value?threshold=" +
            encodeURIComponent(threshold) +
            "&page=" +
            encodeURIComponent(page) +
            "&size=" +
            encodeURIComponent(size),
            undefined,
            {},
            true
        ),

    totalsByType: () =>
        request("GET", "/reports/totals-by-type"),

    depositsByType: () =>
        request("GET", "/reports/deposits-by-type"),

    topTransactions: n =>
        request(
            "GET",
            "/reports/top-transactions?n=" +
            encodeURIComponent(n)
        ),

    topTransactionsPage: (page = 0, size = 10) =>
        request(
            "GET",
            "/reports/top-transactions?page=" +
            encodeURIComponent(page) +
            "&size=" +
            encodeURIComponent(size),
            undefined,
            {},
            true
        ),

    topTransactionsPaged: (page = 0, size = 10) =>
        request(
            "GET",
            "/reports/top-transactions?page=" +
            encodeURIComponent(page) +
            "&size=" +
            encodeURIComponent(size),
            undefined,
            {},
            true
        ),

    topCustomers: n =>
        request(
            "GET",
            "/reports/top-customers?n=" +
            encodeURIComponent(n)
        )
};

// =========================================
// DEFAULT EXPORT
// =========================================

export default bankApi;

console.log(
    "Bank API Module initialized. Mode:",
    API_MODE
);