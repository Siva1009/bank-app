/* =========================================
   PHASE 7 - OPERATIONS PAGE
   Deposit + Withdraw + Transfer
   ========================================= */

import { bankApi } from "../api/bankApi.js";

function createIdempotencyKey() {
    return "TRANSFER-" +
        Date.now() + "-" +
        Math.random().toString(36).slice(2);
}

export async function OperationsPage(outlet) {

    outlet.innerHTML = `
        <section class="operations-page">

            <h1>Banking Operations</h1>
            <p>Perform deposits, withdrawals and transfers.</p>

            <div class="operation-grid">

                <div class="operation-card">
                    <h2>Deposit</h2>

                    <form id="depositForm">

                        <label>Account Number</label>
                        <input id="depositAccount" required
                            placeholder="ACC1001">

                        <label>Amount</label>
                        <input id="depositAmount" type="number"
                            min="0.01" step="0.01" required>

                        <button type="submit">Deposit</button>

                    </form>
                </div>

                <div class="operation-card">
                    <h2>Withdraw</h2>

                    <form id="withdrawForm">

                        <label>Account Number</label>
                        <input id="withdrawAccount" required
                            placeholder="ACC1001">

                        <label>Amount</label>
                        <input id="withdrawAmount" type="number"
                            min="0.01" step="0.01" required>

                        <button type="submit">Withdraw</button>

                    </form>
                </div>

                <div class="operation-card">
                    <h2>Transfer</h2>

                    <form id="transferForm">

                        <label>From Account</label>
                        <input id="fromAccount" required
                            placeholder="ACC1001">

                        <label>To Account</label>
                        <input id="toAccount" required
                            placeholder="ACC1002">

                        <label>Amount</label>
                        <input id="transferAmount" type="number"
                            min="0.01" step="0.01" required>

                        <button type="submit">Transfer</button>

                    </form>
                </div>

            </div>

            <div id="operationMessage" role="status"></div>

        </section>
    `;

    const message = outlet.querySelector("#operationMessage");

    const forms = [
        outlet.querySelector("#depositForm"),
        outlet.querySelector("#withdrawForm"),
        outlet.querySelector("#transferForm")
    ];

    async function handleDeposit(event) {

        event.preventDefault();

        const accountNumber =
            outlet.querySelector("#depositAccount").value.trim();

        const amount =
            Number(outlet.querySelector("#depositAmount").value);

        try {

            message.textContent = "Processing deposit...";

            const result = await bankApi.deposit({
                accountNumber,
                amount
            });

            message.textContent = "Deposit successful!";
            console.log("Deposit result:", result);

            event.target.reset();

        } catch (error) {

            message.textContent =
                error.message || "Deposit failed.";

        }
    }

    async function handleWithdraw(event) {

        event.preventDefault();

        const accountNumber =
            outlet.querySelector("#withdrawAccount").value.trim();

        const amount =
            Number(outlet.querySelector("#withdrawAmount").value);

        try {

            message.textContent = "Processing withdrawal...";

            const result = await bankApi.withdraw({
                accountNumber,
                amount
            });

            message.textContent = "Withdrawal successful!";
            console.log("Withdrawal result:", result);

            event.target.reset();

        } catch (error) {

            message.textContent =
                error.message || "Withdrawal failed.";

        }
    }

    async function handleTransfer(event) {

        event.preventDefault();

        const fromAccount =
            outlet.querySelector("#fromAccount").value.trim();

        const toAccount =
            outlet.querySelector("#toAccount").value.trim();

        const amount =
            Number(outlet.querySelector("#transferAmount").value);

        if (fromAccount === toAccount) {
            message.textContent =
                "Source and destination accounts must be different.";
            return;
        }

        try {

            message.textContent = "Processing transfer...";

            const key = createIdempotencyKey();

            const result = await bankApi.transfer(
                {
                    fromAccount,
                    toAccount,
                    amount
                },
                key
            );

            message.textContent = "Transfer successful!";
            console.log("Transfer result:", result);

            event.target.reset();

        } catch (error) {

            message.textContent =
                error.message || "Transfer failed.";

        }
    }

    forms[0].addEventListener("submit", handleDeposit);
    forms[1].addEventListener("submit", handleWithdraw);
    forms[2].addEventListener("submit", handleTransfer);

    return function cleanup() {

        forms[0].removeEventListener("submit", handleDeposit);
        forms[1].removeEventListener("submit", handleWithdraw);
        forms[2].removeEventListener("submit", handleTransfer);

        console.log("[operations] cleanup");
    };
}