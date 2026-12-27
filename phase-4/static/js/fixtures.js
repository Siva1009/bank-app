
/* =========================================
   BANK APPLICATION - PHASE 6
   MOCK BANKING DATABASE MODULE
   ========================================= */

const MOCK_DB = {

    customers: [
    {
        id: "C001",
        name: "Alice Johnson",
        email: "alice@mail.com",
        passwordHash: "$mock$alice123",
        role: "CUSTOMER"
    },
    {
        id: "C002",
        name: "Bank Admin",
        email: "admin@mail.com",
        passwordHash: "$mock$admin123",
        role: "ADMIN"
    },
    {
        id: "C003",
        name: "Bank Teller",
        email: "teller@mail.com",
        passwordHash: "$mock$teller123",
        role: "TELLER"
    }
],

    accounts: [

        {
            accountNumber: "ACC1001",
            customerId: "C001",
            accountType: "SAVINGS",
            balance: 5500,
            overdraftLimit: null,
            createdAt: "2026-12-10T11:00:00"
        },

        {
            accountNumber: "ACC1002",
            customerId: "C001",
            accountType: "CURRENT",
            balance: 7250,
            overdraftLimit: 1000,
            createdAt: "2026-12-10T11:05:00"
        },

        {
            accountNumber: "ACC1003",
            customerId: "C001",
            accountType: "SAVINGS",
            balance: 1500,
            overdraftLimit: null,
            createdAt: "2026-12-12T09:30:00"
        }

    ],

    transactions: [

        {
            id: 1,
            accountNumber: "ACC1001",
            type: "DEPOSIT",
            amount: 2412,
            balanceAfter: 2412,
            description: "Initial deposit",
            createdAt: "2026-12-10T11:00:00"
        },

        {
            id: 2,
            accountNumber: "ACC1001",
            type: "WITHDRAW",
            amount: 200,
            balanceAfter: 2212,
            description: "Withdrawal",
            createdAt: "2026-12-12T14:30:00"
        },

        {
            id: 3,
            accountNumber: "ACC1001",
            type: "INTEREST",
            amount: 88,
            balanceAfter: 2300,
            description: "Annual interest @ 4%",
            createdAt: "2026-12-13T09:12:00"
        },

        {
            id: 4,
            accountNumber: "ACC1001",
            type: "TRANSFER_IN",
            amount: 1000,
            balanceAfter: 3300,
            description: "Transfer from ACC1002",
            createdAt: "2026-12-14T18:03:00"
        },

        {
            id: 5,
            accountNumber: "ACC1002",
            type: "DEPOSIT",
            amount: 5000,
            balanceAfter: 5000,
            description: "Initial deposit",
            createdAt: "2026-12-10T11:05:00"
        },

        {
            id: 6,
            accountNumber: "ACC1002",
            type: "WITHDRAW",
            amount: 500,
            balanceAfter: 4500,
            description: "ATM withdrawal",
            createdAt: "2026-12-11T12:00:00"
        },

        {
            id: 7,
            accountNumber: "ACC1002",
            type: "TRANSFER_OUT",
            amount: 1000,
            balanceAfter: 3500,
            description: "Transfer to ACC1001",
            createdAt: "2026-12-14T18:03:00"
        },

        {
            id: 8,
            accountNumber: "ACC1003",
            type: "DEPOSIT",
            amount: 1500,
            balanceAfter: 1500,
            description: "Initial deposit",
            createdAt: "2026-12-12T09:30:00"
        },

        {
            id: 9,
            accountNumber: "ACC1003",
            type: "WITHDRAW",
            amount: 100,
            balanceAfter: 1400,
            description: "Online payment",
            createdAt: "2026-12-15T10:15:00"
        },

        {
            id: 10,
            accountNumber: "ACC1003",
            type: "DEPOSIT",
            amount: 100,
            balanceAfter: 1500,
            description: "Refund",
            createdAt: "2026-12-16T16:45:00"
        }

    ],

    nextTxId: 11

};

// Optional debugging access
window.MOCK_DB = MOCK_DB;

// ES Module export
export default MOCK_DB;