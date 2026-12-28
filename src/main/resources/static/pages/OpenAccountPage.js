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

        const customer = sessionStore.getCustomer();

        if (!customer) {
            message.textContent = "Please log in again.";
            return;
        }

        button.disabled = true;
        message.textContent = "Creating account...";

        try {

            const result = await bankApi.createAccount({
                customerId: customer.id,
                accountType
            });

            message.textContent =
                "Account created successfully!";

            console.log("New account:", result);

            form.reset();

        } catch (error) {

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