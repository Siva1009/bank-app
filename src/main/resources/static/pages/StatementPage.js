/* =========================================
   PHASE 7 - STATEMENT PAGE
   Account Details + Transaction History
   ========================================= */

import { bankApi } from "../api/bankApi.js";

export async function StatementPage(outlet, context) {

    const accountNumber = context.params.id;

    outlet.innerHTML = `
        <section class="statement-page">

            <h1>Account Statement</h1>

            <div id="statementMessage">
                Loading account statement...
            </div>

            <div id="accountDetails"></div>

            <div id="transactionsContainer"></div>

            <button id="backButton" type="button">
                Back to Accounts
            </button>

        </section>
    `;

    const message = outlet.querySelector("#statementMessage");
    const details = outlet.querySelector("#accountDetails");
    const transactionsContainer =
        outlet.querySelector("#transactionsContainer");

    const backButton = outlet.querySelector("#backButton");

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function getDate(transaction) {
        return transaction.timestamp ||
            transaction.date ||
            transaction.createdAt ||
            "N/A";
    }

    try {

        const [accountResult, transactionResult] =
            await Promise.all([
                bankApi.getAccount(accountNumber),
                bankApi.getTransactions(accountNumber)
            ]);

        const account =
            accountResult.account || accountResult.data || accountResult;

        const transactions = Array.isArray(transactionResult)
            ? transactionResult
            : transactionResult.transactions ||
              transactionResult.data ||
              [];

        message.textContent = "";

        details.innerHTML = `
            <div class="account-summary">

                <h2>Account Information</h2>

                <p>
                    <strong>Account Number:</strong>
                    ${escapeHTML(account.accountNumber || accountNumber)}
                </p>

                <p>
                    <strong>Account Type:</strong>
                    ${escapeHTML(account.accountType || account.type || "N/A")}
                </p>

                <p>
                    <strong>Balance:</strong>
                    ₹${Number(account.balance || 0).toFixed(2)}
                </p>

            </div>
        `;

        if (transactions.length === 0) {

            transactionsContainer.innerHTML =
                "<p>No transactions found.</p>";

        } else {

            transactionsContainer.innerHTML = `
                <h2>Transaction History</h2>

                <table>
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Transaction Type</th>
                            <th>Amount</th>
                            <th>Description</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${transactions.map(tx => `
                            <tr>
                                <td>${escapeHTML(getDate(tx))}</td>

                                <td>${escapeHTML(tx.type || tx.transactionType || "N/A")}</td>

                                <td>
                                    ₹${Number(tx.amount || 0).toFixed(2)}
                                </td>

                                <td>${escapeHTML(tx.description || "N/A")}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            `;
        }

    } catch (error) {

        message.textContent =
            error.message || "Unable to load account statement.";

    }

    function goBack() {
        window.location.hash = "#/accounts";
    }

    backButton.addEventListener("click", goBack);

    return function cleanup() {

        backButton.removeEventListener("click", goBack);

        console.log("[statement] cleanup");

    };
}