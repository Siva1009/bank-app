import bankApi from "../api/bankApi.js";

import "../components/AppShell/AppShell.js";
import "../components/KpiCard/KpiCard.js";
import "../components/StatementLedger/StatementLedger.js";

import "./shell-boot.js";

"use strict";

// =========================================
// ELEMENT REFERENCES
// =========================================

const accountDetails = document.getElementById("accountDetails");
const accountMessage = document.getElementById("accountMessage");
const statementLedger = document.getElementById("statementLedger");

const customerData = JSON.parse(
    sessionStorage.getItem("bank.customer") || "null"
);

const params = new URLSearchParams(window.location.search);
const accountNumber = params.get("account");

const statementSection = statementLedger.closest("section");


// =========================================
// HELPERS
// =========================================

function showMessage(message, type = "info") {

    accountMessage.textContent = message;
    accountMessage.className = "dashboard-message " + type;

}

function formatCurrency(value) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(Number(value) || 0);

}

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);

}


// =========================================
// DISPLAY ALL ACCOUNTS
// =========================================

async function loadAllAccounts() {

    try {

        document.querySelector(".page-heading h1").textContent =
            "My Bank Accounts";

        statementSection.hidden = true;

        accountDetails.innerHTML = "<p>Loading accounts...</p>";

        const accounts = await bankApi.getAccounts();

        const myAccounts = accounts.filter(account =>
            String(account.customerId) === String(customerData.id)
        );

        if (myAccounts.length === 0) {

            accountDetails.innerHTML = `
                <p>No bank accounts found.</p>
            `;

            showMessage("You don't have any active accounts.", "info");
            return;

        }

        accountDetails.innerHTML = `

            <div class="dashboard-kpis">

                ${myAccounts.map(account => `

                    <div class="account-card">

                        <h3>
                            ${escapeHTML(account.nickname || account.accountType)}
                        </h3>

                        <p>
                            Account Number:
                            ${escapeHTML(account.accountNumber)}
                        </p>

                        <p>
                            Account Type:
                            ${escapeHTML(account.accountType)}
                        </p>

                        <h2>
                            ${formatCurrency(account.balance)}
                        </h2>

                        <p>
                            Status:
                            ${escapeHTML(account.status || "ACTIVE")}
                        </p>

                        <a
                            class="button"
                            href="account.html?account=${encodeURIComponent(account.accountNumber)}">
                            View Statement
                        </a>

                    </div>

                `).join("")}

            </div>

        `;

        showMessage(
            `${myAccounts.length} account(s) loaded successfully.`,
            "success"
        );

    } catch (error) {

        console.error("Account loading error:", error);

        accountDetails.innerHTML = `
            <p>Unable to load your accounts.</p>
        `;

        showMessage(error.message, "error");

    }

}


// =========================================
// DISPLAY SELECTED ACCOUNT STATEMENT
// =========================================

async function loadAccountStatement() {

    try {

        document.querySelector(".page-heading h1").textContent =
            "Account Statement";

        statementSection.hidden = false;

        accountDetails.innerHTML = "<p>Loading account...</p>";

        statementLedger.loading = true;
        statementLedger.error = "";

        const account = await bankApi.getAccount(accountNumber);

        if (
            !account ||
            String(account.customerId) !== String(customerData.id)
        ) {

            throw new Error("Account not found or access denied.");

        }

        const transactions =
            await bankApi.getTransactions(accountNumber);

        accountDetails.innerHTML = `

            <div class="dashboard-kpis">

                <kpi-card
                    label="Account Number"
                    value="${escapeHTML(account.accountNumber)}">
                </kpi-card>

                <kpi-card
                    label="Account Type"
                    value="${escapeHTML(account.accountType)}">
                </kpi-card>

                <kpi-card
                    label="Available Balance"
                    value="${escapeHTML(formatCurrency(account.balance))}">
                </kpi-card>

                <kpi-card
                    label="Account Status"
                    value="${escapeHTML(account.status || "ACTIVE")}">
                </kpi-card>

            </div>

            <p>
                <a href="account.html">← Back to All Accounts</a>
            </p>

        `;

        statementLedger.currency = "INR";
        statementLedger.highlightTop = 3;
        statementLedger.transactions = transactions;
        statementLedger.error = "";
        statementLedger.loading = false;

        showMessage(
            "Account statement loaded successfully.",
            "success"
        );

    } catch (error) {

        console.error("Statement loading error:", error);

        statementLedger.loading = false;
        statementLedger.error = error.message;

        accountDetails.innerHTML = `
            <p>Unable to load account details.</p>
        `;

        showMessage(error.message, "error");

    }

}


// =========================================
// CSV EXPORT
// =========================================

statementLedger.addEventListener("export-csv", event => {

    const transactions = event.detail.transactions;

    if (!transactions || transactions.length === 0) {

        showMessage("No transactions available to export.", "error");
        return;

    }

    const headers = [
        "Transaction ID",
        "Account Number",
        "Transaction Type",
        "Amount",
        "Date"
    ];

    function escapeCSV(value) {

        let text = String(value ?? "");

        if (/^[\s]*[=+\-@]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';

    }

    const rows = transactions.map(tx => [

        escapeCSV(tx.id),
        escapeCSV(tx.accountNumber),
        escapeCSV(tx.type),
        Number(tx.amount) || 0,
        escapeCSV(tx.createdAt)

    ].join(","));

    const csvContent = [
        headers.join(","),
        ...rows
    ].join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Statement_" + accountNumber + ".csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showMessage(
        "Statement CSV downloaded successfully.",
        "success"
    );

});


// =========================================
// INITIALIZE
// =========================================

if (customerData && customerData.id) {

    if (accountNumber) {
        loadAccountStatement();
    } else {
        loadAllAccounts();
    }

}

console.log("Phase 6 Account Page initialized.");