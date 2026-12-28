/* =========================================
   BANK APPLICATION - PHASE 6
   TRANSFER FORM CARD COMPONENT
   Web Component + Shadow DOM
   ========================================= */

import { bankApi } from "../../api/bankApi.js";

import {
    newIdempotencyKey,
    validateField
} from "../../js/forms.js";


class TransferFormCard extends HTMLElement {

    constructor() {

        super();

        this.attachShadow({ mode: "open" });

        this.accounts = [];

        this.loading = false;

        // Phase 6 callback contract
        this.onSubmitTransfer = null;

        // Idempotency management
        this.idempotencyKey = newIdempotencyKey();

        this.previousPayload = null;

    }


    // =========================================
    // COMPONENT INITIALIZATION
    // =========================================

    connectedCallback() {

        this.render();

        this.loadAccounts();

    }


    // =========================================
    // LOAD ACCOUNTS
    // =========================================

    async loadAccounts() {

        const select =
            this.shadowRoot.querySelector("#fromAccount");

        try {

            this.accounts = await bankApi.getAccounts();

            select.innerHTML =
                '<option value="">Select source account</option>';

            this.accounts.forEach(account => {

                const option = document.createElement("option");

                option.value = account.accountNumber;

                option.textContent =
                    `${account.accountNumber} - ${account.accountType} (₹${Number(account.balance).toFixed(2)})`;

                select.appendChild(option);

            });

            this.dispatchEvent(
                new CustomEvent("accounts-loaded", {
                    bubbles: true,
                    composed: true,
                    detail: {
                        accounts: this.accounts
                    }
                })
            );

        } catch (error) {

            this.showMessage(
                "error",
                "Unable to load accounts: " + error.message
            );

            this.dispatchEvent(
                new CustomEvent("transfer-error", {
                    bubbles: true,
                    composed: true,
                    detail: { error }
                })
            );

        }

    }


    // =========================================
    // HANDLE TRANSFER SUBMISSION
    // =========================================

    async handleSubmit(event) {

        event.preventDefault();

        if (this.loading) return;

        const fromAccount =
            this.shadowRoot.querySelector("#fromAccount").value;

        const toAccount =
            this.shadowRoot.querySelector("#toAccount").value
                .trim()
                .toUpperCase();

        const amount =
            Number(this.shadowRoot.querySelector("#amount").value);


        // VALIDATION

        if (!fromAccount || !toAccount) {

            this.showMessage(
                "error",
                "Please enter both account numbers."
            );

            return;

        }


        if (fromAccount === toAccount) {

            this.showMessage(
                "error",
                "Source and destination accounts must be different."
            );

            return;

        }


        if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            Math.round(amount * 100) !== amount * 100
        ) {

            this.showMessage(
                "error",
                "Enter a valid amount with up to two decimal places."
            );

            return;

        }


        const amountError = validateField(
            "amount",
            String(amount)
        );

        if (amountError) {

            this.showMessage("error", amountError);

            return;

        }


        // TRANSFER PAYLOAD

        const payload = {
            fromAccount,
            toAccount,
            amount
        };


        const currentPayload = JSON.stringify(payload);


        // IDEMPOTENCY MANAGEMENT

        if (
            this.previousPayload !== null &&
            this.previousPayload !== currentPayload
        ) {

            this.idempotencyKey = newIdempotencyKey();

        }

        this.previousPayload = currentPayload;


        // LOCK SUBMIT BUTTON

        this.setLoading(true);

        this.showMessage(
            "info",
            "Processing transfer..."
        );


        try {

            // PHASE 6 CALLBACK SUPPORT
            // Use parent callback when provided.
            // Otherwise, use the existing bank API.

            const result =
                typeof this.onSubmitTransfer === "function"
                    ? await this.onSubmitTransfer(
                        payload,
                        this.idempotencyKey
                    )
                    : await bankApi.transfer(
                        payload,
                        this.idempotencyKey
                    );


            // SUCCESS MESSAGE

            this.showMessage(
                "success",
                `Successfully transferred ₹${amount.toFixed(2)} from ${fromAccount} to ${toAccount}.`
            );


            // SUCCESS EVENT

            this.dispatchEvent(
                new CustomEvent("transfer-success", {
                    bubbles: true,
                    composed: true,
                    detail: {
                        payload,
                        result
                    }
                })
            );


            // RESET FORM

            this.shadowRoot.querySelector("form").reset();

            this.idempotencyKey = newIdempotencyKey();

            this.previousPayload = null;


        } catch (error) {

            // ERROR MESSAGE

            this.showMessage(
                "error",
                error.message || "Transfer failed."
            );


            // ERROR EVENT

            this.dispatchEvent(
                new CustomEvent("transfer-error", {
                    bubbles: true,
                    composed: true,
                    detail: {
                        error,
                        payload
                    }
                })
            );

        } finally {

            this.setLoading(false);

        }

    }


    // =========================================
    // LOADING STATE
    // =========================================

    setLoading(loading) {

        this.loading = loading;

        const button =
            this.shadowRoot.querySelector("#transferButton");

        button.disabled = loading;

        button.textContent = loading
            ? "Processing..."
            : "Transfer Money";

    }


    // =========================================
    // DISPLAY MESSAGE
    // =========================================

    showMessage(type, message) {

        const element =
            this.shadowRoot.querySelector("#transferMessage");

        element.className = "message message--" + type;

        element.textContent = message;

    }


    // =========================================
    // RENDER COMPONENT
    // =========================================

    render() {

        this.shadowRoot.innerHTML = `

            <link
                rel="stylesheet"
                href="./components/TransferFormCard/TransferFormCard.css"
            >

            <section class="transfer-card">

                <h2>Transfer Money</h2>

                <p class="description">
                    Transfer money securely between bank accounts.
                </p>

                <form novalidate>

                    <div class="field">

                        <label for="fromAccount">
                            From Account
                        </label>

                        <select id="fromAccount" required>

                            <option value="">
                                Loading accounts...
                            </option>

                        </select>

                    </div>


                    <div class="field">

                        <label for="toAccount">
                            To Account Number
                        </label>

                        <input
                            type="text"
                            id="toAccount"
                            placeholder="Enter destination account"
                            required
                        >

                    </div>


                    <div class="field">

                        <label for="amount">
                            Transfer Amount (₹)
                        </label>

                        <input
                            type="number"
                            id="amount"
                            min="0.01"
                            step="0.01"
                            placeholder="Enter amount"
                            required
                        >

                    </div>


                    <div
                        id="transferMessage"
                        class="message"
                        role="status"
                        aria-live="polite">
                    </div>


                    <button
                        type="submit"
                        id="transferButton">

                        Transfer Money

                    </button>

                </form>

            </section>

        `;


        const form =
            this.shadowRoot.querySelector("form");

        form.addEventListener(
            "submit",
            event => this.handleSubmit(event)
        );

    }

}


// =========================================
// REGISTER COMPONENT
// =========================================

if (!customElements.get("transfer-form-card")) {

    customElements.define(
        "transfer-form-card",
        TransferFormCard
    );

}


// =========================================
// EXPORT COMPONENT
// =========================================

export default TransferFormCard;