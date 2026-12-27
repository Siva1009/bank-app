/* =========================================
   BANK APPLICATION - PHASE 6
   ACCOUNTS TABLE WEB COMPONENT
   ========================================= */

import "../AccountBadge/AccountBadge.js";

class AccountsTable extends HTMLElement {

    static get observedAttributes() {
        return ["title"];
    }

    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this._accounts = [];
        this._filteredAccounts = [];
        this._search = "";
        this._filter = "ALL";
    }

    connectedCallback() {
        this.render();
    }

    attributeChangedCallback() {
        if (this.isConnected) {
            this.render();
        }
    }

    set accounts(value) {

        this._accounts = Array.isArray(value)
            ? [...value]
            : [];

        this.applyFilters();
    }

    get accounts() {
        return this._accounts;
    }

    applyFilters() {

        this._filteredAccounts = this._accounts.filter(account => {

            const searchMatch =
                account.accountNumber.toLowerCase().includes(this._search) ||
                account.nickname?.toLowerCase().includes(this._search) ||
                account.customerName?.toLowerCase().includes(this._search) ||
                account.accountHolder?.toLowerCase().includes(this._search);

            const typeMatch =
                this._filter === "ALL" ||
                account.accountType === this._filter;

            return searchMatch && typeMatch;
        });

        if (this.isConnected) {
            this.render();
        }
    }

    render() {

        const title =
            this.getAttribute("title") || "Bank Accounts";

        const rows = this._filteredAccounts.map(account => `

            <tr>

                <td>
                    <strong>
                        ${this.escapeHTML(account.nickname || account.accountNumber)}
                    </strong>

                    ${account.nickname ? `
                        <small class="account-number">
                            ${this.escapeHTML(account.accountNumber)}
                        </small>
                    ` : ""}
                </td>

                <td>
                    ${this.escapeHTML(
                        account.customerName ||
                        account.accountHolder ||
                        account.customerId ||
                        "Customer"
                    )}
                </td>

                <td>
                    <account-badge
                        type="${this.escapeHTML(account.accountType)}">
                    </account-badge>
                </td>

                <td>
                    ${Number(account.balance).toLocaleString("en-IN", {
                        style: "currency",
                        currency: "INR"
                    })}
                </td>

                <td class="action-buttons">

                    <button
                        class="statement-btn"
                        data-account="${this.escapeHTML(account.accountNumber)}">
                        View Statement
                    </button>

                    <button
                        class="edit-btn"
                        data-account="${this.escapeHTML(account.accountNumber)}">
                        Edit
                    </button>

                    <button
                        class="close-btn"
                        data-account="${this.escapeHTML(account.accountNumber)}">
                        Close Account
                    </button>

                </td>

            </tr>

        `).join("");

        this.shadowRoot.innerHTML = `

            <link
                rel="stylesheet"
                href="${new URL("./AccountsTable.css", import.meta.url)}"
            >

            <section class="accounts-container">

                <div class="table-header">

                    <h2>${this.escapeHTML(title)}</h2>

                    <button class="create-btn">
                        + Create Account
                    </button>

                </div>

                <div class="filters">

                    <input
                        type="search"
                        id="search"
                        placeholder="Search account number or nickname..."
                        value="${this.escapeHTML(this._search)}"
                    >

                    <select id="type-filter">

                        <option value="ALL">All Accounts</option>

                        <option value="SAVINGS"
                            ${this._filter === "SAVINGS" ? "selected" : ""}>
                            Savings
                        </option>

                        <option value="CURRENT"
                            ${this._filter === "CURRENT" ? "selected" : ""}>
                            Current
                        </option>

                    </select>

                </div>

                <div class="table-wrapper">

                    <table>

                        <thead>
                            <tr>
                                <th>Account / Nickname</th>
                                <th>Customer</th>
                                <th>Account Type</th>
                                <th>Balance</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>

                            ${rows || `
                                <tr>
                                    <td colspan="5">
                                        No accounts found.
                                    </td>
                                </tr>
                            `}

                        </tbody>

                    </table>

                </div>

                <div class="mobile-cards">

                    ${this._filteredAccounts.map(account => `

                        <article class="mobile-card">

                            <h3>
                                ${this.escapeHTML(account.nickname || account.accountNumber)}
                            </h3>

                            ${account.nickname ? `
                                <p class="account-number">
                                    ${this.escapeHTML(account.accountNumber)}
                                </p>
                            ` : ""}

                            <p>Customer:
                                ${this.escapeHTML(
                                    account.customerName ||
                                    account.accountHolder ||
                                    account.customerId ||
                                    "Customer"
                                )}
                            </p>

                            <account-badge
                                type="${this.escapeHTML(account.accountType)}">
                            </account-badge>

                            <p class="balance">
                                ${Number(account.balance).toLocaleString("en-IN", {
                                    style: "currency",
                                    currency: "INR"
                                })}
                            </p>

                            <button
                                class="statement-btn"
                                data-account="${this.escapeHTML(account.accountNumber)}">
                                View Statement
                            </button>

                            <button
                                class="edit-btn"
                                data-account="${this.escapeHTML(account.accountNumber)}">
                                Edit
                            </button>

                            <button
                                class="close-btn"
                                data-account="${this.escapeHTML(account.accountNumber)}">
                                Close Account
                            </button>

                        </article>

                    `).join("")}

                </div>

            </section>

        `;

        this.bindEvents();
    }

    bindEvents() {

        const search =
            this.shadowRoot.querySelector("#search");

        const filter =
            this.shadowRoot.querySelector("#type-filter");


        // Search

        search.addEventListener("input", event => {

            this._search = event.target.value.toLowerCase();

            this.applyFilters();

        });


        // Filter

        filter.addEventListener("change", event => {

            this._filter = event.target.value;

            this.applyFilters();

        });


        // View Statement

        this.shadowRoot.querySelectorAll(".statement-btn")
            .forEach(button => {

                button.addEventListener("click", () => {

                    this.dispatchEvent(new CustomEvent(
                        "account-statement",
                        {
                            bubbles: true,
                            composed: true,
                            detail: {
                                accountNumber: button.dataset.account
                            }
                        }
                    ));

                });

            });


        // Create Account

        this.shadowRoot.querySelector(".create-btn")
            .addEventListener("click", () => {

                this.dispatchEvent(new CustomEvent(
                    "account-create",
                    {
                        bubbles: true,
                        composed: true
                    }
                ));

            });


        // Edit Account

        this.shadowRoot.querySelectorAll(".edit-btn")
            .forEach(button => {

                button.addEventListener("click", () => {

                    this.dispatchEvent(new CustomEvent(
                        "account-edit",
                        {
                            bubbles: true,
                            composed: true,
                            detail: {
                                accountNumber: button.dataset.account
                            }
                        }
                    ));

                });

            });


        // Close Account

        this.shadowRoot.querySelectorAll(".close-btn")
            .forEach(button => {

                button.addEventListener("click", () => {

                    this.dispatchEvent(new CustomEvent(
                        "account-close",
                        {
                            bubbles: true,
                            composed: true,
                            detail: {
                                accountNumber: button.dataset.account
                            }
                        }
                    ));

                });

            });

    }

    escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);

    }

}

if (!customElements.get("accounts-table")) {

    customElements.define("accounts-table", AccountsTable);

}

export default AccountsTable;