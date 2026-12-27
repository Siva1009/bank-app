/* =========================================
   BANK APPLICATION - PHASE 5
   ACCOUNT MANAGEMENT
   ========================================= */

(() => {

    "use strict";

    document.addEventListener("DOMContentLoaded", loadAccounts);

    async function loadAccounts() {

        const customerData =
            sessionStorage.getItem("bank.customer");

        if (!customerData) {
            window.location.href = "index.html";
            return;
        }

        const customer = JSON.parse(customerData);

        const container =
            document.getElementById("accounts-container");

        const customerName =
            document.getElementById("customer-name");

        customerName.textContent =
            "Account Holder: " + customer.name;

        try {

            const accounts = await api.getAccounts();

            container.innerHTML = "";

            if (!accounts.length) {
                container.textContent = "No accounts found.";
                return;
            }
            // =========================================
// DEPOSIT FORM
// =========================================

const depositSection = document.createElement("div");
depositSection.className = "card";

const depositHeading = document.createElement("h3");
depositHeading.textContent = "Deposit Money";

const depositForm = document.createElement("form");

const accountLabel = document.createElement("label");
accountLabel.textContent = "Select Account: ";

const accountSelect = document.createElement("select");
accountSelect.required = true;

accounts.forEach(account => {
    const option = document.createElement("option");
    option.value = account.accountNumber;
    option.textContent =
        account.accountNumber + " (" + account.accountType + ")";
    accountSelect.appendChild(option);
});

accountLabel.appendChild(accountSelect);

const amountLabel = document.createElement("label");
amountLabel.textContent = "Deposit Amount (₹): ";

const amountInput = document.createElement("input");
amountInput.type = "number";
amountInput.min = "0.01";
amountInput.step = "0.01";
amountInput.placeholder = "Enter amount";
amountInput.required = true;

amountLabel.appendChild(amountInput);

const depositButton = document.createElement("button");
depositButton.type = "submit";
depositButton.textContent = "Deposit";

depositForm.append(
    accountLabel,
    document.createElement("br"),
    amountLabel,
    document.createElement("br"),
    depositButton
);

depositForm.addEventListener("submit", async event => {

    event.preventDefault();

    const accountNumber = accountSelect.value;
    const amount = Number(amountInput.value);

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid deposit amount.");
        return;
    }

    depositButton.disabled = true;
    depositButton.textContent = "Processing...";

    try {

        await api.deposit({
            accountNumber: accountNumber,
            amount: amount
        });

        alert("Deposit successful!");

        await loadAccounts();

    } catch (error) {

        console.error("Deposit failed:", error);

        alert(
            error.message || "Unable to complete deposit."
        );

        depositButton.disabled = false;
        depositButton.textContent = "Deposit";

    }

});

depositSection.append(depositHeading, depositForm);

// Display deposit form before account cards
container.appendChild(depositSection);
container.appendChild(document.createElement("br"));

            accounts.forEach(account => {

                const card = document.createElement("div");
                card.className = "card";

                const heading = document.createElement("h3");
                heading.textContent = account.accountType;

                const number = document.createElement("p");
                number.textContent =
                    "Account Number: " + account.accountNumber;

                const balance = document.createElement("p");
                balance.textContent =
                    "Balance: " +
                    Number(account.balance).toLocaleString("en-IN", {
                        style: "currency",
                        currency: "INR"
                    });

                const status = document.createElement("p");
                status.textContent = "Status: Active";

                const button = document.createElement("button");
                button.textContent = "View Transactions";

                const history = document.createElement("div");
                history.hidden = true;

                button.addEventListener("click", async () => {

                    if (!history.hidden) {
                        history.hidden = true;
                        button.textContent = "View Transactions";
                        return;
                    }

                    history.hidden = false;
                    button.textContent = "Hide Transactions";

                    if (history.dataset.loaded === "true") {
                        return;
                    }

                    history.textContent = "Loading transactions...";

                    try {

                        const transactions =
                            await api.getTransactions(
                                account.accountNumber
                            );

                        history.innerHTML = "";

                        if (!transactions.length) {
                            history.textContent =
                                "No transactions available.";
                            history.dataset.loaded = "true";
                            return;
                        }

                        const filter = document.createElement("select");

                        filter.innerHTML = `
                            <option value="ALL">All Transactions</option>
                            <option value="DEPOSIT">Deposits</option>
                            <option value="WITHDRAW">Withdrawals</option>
                            <option value="TRANSFER_IN">Transfer In</option>
                            <option value="TRANSFER_OUT">Transfer Out</option>
                            <option value="INTEREST">Interest</option>
                        `;

                        history.appendChild(filter);

                        const table =
                            document.createElement("table");

                        const thead =
                            document.createElement("thead");

                        thead.innerHTML = `
                            <tr>
                                <th>ID</th>
                                <th>Type</th>
                                <th>Amount</th>
                                <th>Balance After</th>
                                <th>Date</th>
                            </tr>
                        `;

                        const tbody =
                            document.createElement("tbody");

                        table.append(thead, tbody);
                        history.appendChild(table);

                        function renderTransactions() {

                            tbody.innerHTML = "";

                            const selected = filter.value;

                            const filtered = transactions.filter(tx =>
                                selected === "ALL" ||
                                tx.type === selected
                            );

                            filtered.forEach(tx => {

                                const row =
                                    document.createElement("tr");

                                const values = [
                                    tx.id,
                                    tx.type,
                                    Number(tx.amount).toLocaleString(
                                        "en-IN",
                                        {
                                            style: "currency",
                                            currency: "INR"
                                        }
                                    ),
                                    Number(tx.balanceAfter).toLocaleString(
                                        "en-IN",
                                        {
                                            style: "currency",
                                            currency: "INR"
                                        }
                                    ),
                                    new Date(tx.createdAt).toLocaleString(
                                        "en-IN"
                                    )
                                ];

                                values.forEach(value => {

                                    const cell =
                                        document.createElement("td");

                                    cell.textContent = value;

                                    row.appendChild(cell);

                                });

                                tbody.appendChild(row);

                            });

                            if (!filtered.length) {

                                const row =
                                    document.createElement("tr");

                                const cell =
                                    document.createElement("td");

                                cell.colSpan = 5;

                                cell.textContent =
                                    "No transactions found for this type.";

                                row.appendChild(cell);
                                tbody.appendChild(row);

                            }

                        }

                        filter.addEventListener(
                            "change",
                            renderTransactions
                        );

                        renderTransactions();

                        history.dataset.loaded = "true";

                    } catch (error) {

                        console.error(
                            "Transaction loading failed:",
                            error
                        );

                        history.textContent =
                            "Unable to load transactions.";

                    }

                });

                card.append(
                    heading,
                    number,
                    balance,
                    status,
                    button,
                    history
                );

                container.appendChild(card);

                container.appendChild(
                    document.createElement("br")
                );

            });

        } catch (error) {

            console.error("Account loading error:", error);

            container.textContent =
                "Unable to load accounts. Please try again.";

        }

    }

})();