/* =========================================
   PHASE 7 - OPEN ACCOUNT PAGE
   ========================================= */

import { bankApi } from "../api/bankApi.js";
import { sessionStore } from "../auth/sessionStore.js";

export async function OpenAccountPage(outlet) {

    outlet.innerHTML = `
        <section class="open-account-page">

            <h1>Open New Account</h1>
            <p>Create a new savings or current account.</p>

            <form id="openAccountForm">

                <label for="accountType">Account Type</label>

                <select id="accountType" required>
                    <option value="">Select account type</option>
                    <option value="SAVINGS">Savings Account</option>
                    <option value="CURRENT">Current Account</option>
                </select>

                <label for="initialDeposit">Initial Deposit (₹)</label>

                <input
                    type="number"
                    id="initialDeposit"
                    min="0.01"
                    step="0.01"
                    required
                    placeholder="Enter initial deposit"
                >

                <button type="submit" id="createButton">
                    Create Account
                </button>

                <p id="accountMessage"></p>

            </form>

        </section>
    `;

    const form = outlet.querySelector("#openAccountForm");
    const message = outlet.querySelector("#accountMessage");
    const button = outlet.querySelector("#createButton");

    async function handleSubmit(event) {

        event.preventDefault();

        const accountType =
            outlet.querySelector("#accountType").value;

        const initialDeposit = Number(
            outlet.querySelector("#initialDeposit").value
        );

        const customer = sessionStore.getCustomer();

        if (!customer || !customer.id || !customer.name || !customer.email) {
            message.textContent =
                "Customer details are missing. Please log in again.";
            return;
        }

        if (!Number.isFinite(initialDeposit) || initialDeposit <= 0) {
            message.textContent =
                "Please enter a valid initial deposit.";
            return;
        }

        if (accountType === "SAVINGS" && initialDeposit < 1000) {
            message.textContent =
                "Savings account requires a minimum deposit of ₹1000.";
            return;
        }

        button.disabled = true;
        message.textContent = "Creating account...";

        try {

            const result = await bankApi.createAccount({

                customer: {
                    id: customer.id,
                    name: customer.name,
                    email: customer.email
                },

                accountType,

                initialDeposit

            });

            message.textContent =
                `Account ${result.accountNumber} created successfully!`;

            console.log("New account:", result);

            form.reset();

        } catch (error) {

            console.error("Account creation failed:", error);

            message.textContent =
                error.message || "Unable to create account.";

        } finally {

            button.disabled = false;

        }
    }

    form.addEventListener("submit", handleSubmit);

    return function cleanup() {
        form.removeEventListener("submit", handleSubmit);
        console.log("[open-account] cleanup");
    };
}