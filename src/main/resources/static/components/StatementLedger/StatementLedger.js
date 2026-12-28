/* =========================================
   BANK APPLICATION - PHASE 6
   STATEMENT LEDGER WEB COMPONENT
   Shadow DOM + Responsive Table
   Top Transactions + CSV Export
   ========================================= */

class StatementLedger extends HTMLElement {

    static get observedAttributes() {
        return ["loading", "error", "title", "highlight-top", "currency"];
    }

    constructor() {

        super();

        this.attachShadow({ mode: "open" });

        this._transactions = [];
        this._loading = false;
        this._error = "";
        this._currency = "INR";
        this._highlightTop = 3;

    }


    connectedCallback() {
        this.render();
    }


    attributeChangedCallback(name, oldValue, newValue) {

        if (oldValue === newValue) return;

        if (name === "loading") {
            this._loading = newValue !== null;
        }

        if (name === "error") {
            this._error = newValue || "";
        }

        if (name === "currency") {
            this._currency = newValue || "INR";
        }

        if (name === "highlight-top") {
            this._highlightTop = Math.max(0, Number(newValue) || 0);
        }

        if (this.isConnected) {
            this.render();
        }

    }


    // TRANSACTIONS

    set transactions(value) {

        this._transactions = Array.isArray(value)
            ? [...value]
            : [];

        this.render();

    }


    get transactions() {
        return this._transactions;
    }


    // LOADING

    set loading(value) {

        this._loading = Boolean(value);

        if (this._loading) {
            this.setAttribute("loading", "");
        } else {
            this.removeAttribute("loading");
        }

    }


    get loading() {
        return this._loading;
    }


    // ERROR

    set error(value) {

        this._error = value || "";

        if (this._error) {
            this.setAttribute("error", this._error);
        } else {
            this.removeAttribute("error");
        }

    }


    get error() {
        return this._error;
    }


    // CURRENCY

    set currency(value) {

        this._currency = value || "INR";

        this.setAttribute("currency", this._currency);

    }


    get currency() {
        return this._currency;
    }


    // TOP TRANSACTIONS

    set highlightTop(value) {

        this._highlightTop = Math.max(0, Number(value) || 0);

        this.setAttribute("highlight-top", this._highlightTop);

    }


    get highlightTop() {
        return this._highlightTop;
    }


    // CURRENCY FORMATTER

    formatCurrency(amount) {

        return new Intl.NumberFormat("en-IN", {

            style: "currency",
            currency: this._currency

        }).format(Number(amount) || 0);

    }


    // DATE FORMATTER

    formatDate(date) {

        if (!date) return "N/A";

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) {
            return "N/A";
        }

        return parsed.toLocaleString("en-IN");

    }


    // HTML ESCAPING

    escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, character => ({

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"

        })[character]);

    }


    // TRANSACTION BADGE

    badgeClass(type) {

        return ({

            DEPOSIT: "success",
            WITHDRAW: "danger",
            WITHDRAWAL: "danger",
            TRANSFER_IN: "info",
            TRANSFER_OUT: "warning",
            INTEREST: "warning"

        })[type] || "";

    }


    // CSV EXPORT EVENT

    exportCSV() {

        this.dispatchEvent(
            new CustomEvent("export-csv", {

                detail: {
                    transactions: [...this._transactions],
                    currency: this._currency
                },

                bubbles: true,
                composed: true

            })
        );

    }


    // RENDER

    async render() {

        let css = "";

        try {

            const response = await fetch(
                new URL("./StatementLedger.css", import.meta.url)
            );

            if (!response.ok) {
                throw new Error("Unable to load StatementLedger.css");
            }

            css = await response.text();

        } catch (error) {

            console.error("StatementLedger CSS error:", error);

        }


        const title =
            this.getAttribute("title") || "Transaction History";


        let content = "";


        // LOADING STATE

        if (this._loading) {

            content = `
                <tr>
                    <td colspan="5" class="message">
                        Loading transactions...
                    </td>
                </tr>
            `;

        }


        // ERROR STATE

        else if (this._error) {

            content = `
                <tr>
                    <td colspan="5" class="error">
                        ${this.escapeHTML(this._error)}
                    </td>
                </tr>
            `;

        }


        // EMPTY STATE

        else if (this._transactions.length === 0) {

            content = `
                <tr>
                    <td colspan="5" class="message">
                        No transactions available.
                    </td>
                </tr>
            `;

        }


        // TRANSACTION ROWS

        else {

            const topTransactions = [...this._transactions]
                .sort((a, b) =>
                    Math.abs(Number(b.amount) || 0) -
                    Math.abs(Number(a.amount) || 0)
                )
                .slice(0, this._highlightTop);

            const topIds = new Set(
                topTransactions.map(tx => tx.id)
            );


            content = this._transactions.map(tx => {

                const type = String(tx.type || "");

                const highlighted = topIds.has(tx.id);

                return `

                    <tr class="${highlighted ? "top-transaction" : ""}">

                        <td>
                            ${this.escapeHTML(tx.id)}
                            ${highlighted
                                ? '<span class="top-label">TOP</span>'
                                : ""}
                        </td>

                        <td>
                            ${this.escapeHTML(tx.accountNumber)}
                        </td>

                        <td>
                            <span class="badge ${this.badgeClass(type)}">
                                ${this.escapeHTML(type.replace(/_/g, " "))}
                            </span>
                        </td>

                        <td class="amount">
                            ${this.formatCurrency(tx.amount)}
                        </td>

                        <td>
                            ${this.escapeHTML(
                                this.formatDate(tx.createdAt)
                            )}
                        </td>

                    </tr>

                `;

            }).join("");

        }


        this.shadowRoot.innerHTML = `

            <style>

                ${css}

                .ledger-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 12px;
                }

                .ledger-actions {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .export-button {
                    padding: 9px 16px;
                    border: none;
                    border-radius: 6px;
                    background: var(--color-primary, #2563eb);
                    color: white;
                    cursor: pointer;
                    font-weight: 600;
                }

                .export-button:hover {
                    opacity: 0.9;
                }

                .export-button:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                tr.top-transaction {
                    background: #eff6ff;
                }

                .top-label {
                    display: inline-block;
                    margin-left: 5px;
                    padding: 2px 5px;
                    border-radius: 4px;
                    background: #dbeafe;
                    color: #1d4ed8;
                    font-size: 10px;
                    font-weight: bold;
                }

            </style>


            <section class="ledger">

                <div class="ledger-header">

                    <h2>
                        ${this.escapeHTML(title)}
                    </h2>

                    <div class="ledger-actions">

                        <span class="count">
                            ${this._transactions.length} Transactions
                        </span>

                        <button
                            type="button"
                            class="export-button"
                            id="exportButton"
                            ${this._transactions.length === 0 || this._loading
                                ? "disabled"
                                : ""}>
                            Export CSV
                        </button>

                    </div>

                </div>


                <div class="table-wrapper">

                    <table>

                        <thead>

                            <tr>
                                <th>Transaction ID</th>
                                <th>Account Number</th>
                                <th>Transaction Type</th>
                                <th>Amount</th>
                                <th>Date</th>
                            </tr>

                        </thead>

                        <tbody>
                            ${content}
                        </tbody>

                    </table>

                </div>

            </section>

        `;


        this.shadowRoot
            .getElementById("exportButton")
            .addEventListener("click", () => this.exportCSV());

    }

}


// REGISTER COMPONENT

if (!customElements.get("statement-ledger")) {

    customElements.define(
        "statement-ledger",
        StatementLedger
    );

}


console.log("StatementLedger Web Component registered.");


export default StatementLedger;