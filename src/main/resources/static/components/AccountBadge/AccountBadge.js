/* =========================================
   BANK APPLICATION - PHASE 6
   ACCOUNT BADGE WEB COMPONENT
   Shadow DOM + Component Properties
   ========================================= */

class AccountBadge extends HTMLElement {

    static get observedAttributes() {
        return [
            "type",
            "account-type",
            "tx-type",
            "status",
            "label"
        ];
    }

    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this._accountType = "";
        this._txType = "";
        this._status = "";
        this._label = "";
    }

    connectedCallback() {
        this.syncAttributes();
        this.render();
    }

    attributeChangedCallback() {
        if (this.isConnected) {
            this.syncAttributes();
            this.render();
        }
    }

    // =====================================
    // SYNC HTML ATTRIBUTES
    // =====================================

    syncAttributes() {

        this._accountType =
            this.getAttribute("account-type") || "";

        this._txType =
            this.getAttribute("tx-type") || "";

        this._status =
            this.getAttribute("status") || "";

        this._label =
            this.getAttribute("label") || "";
    }

    // =====================================
    // ACCOUNT TYPE PROPERTY
    // =====================================

    get accountType() {
        return this._accountType;
    }

    set accountType(value) {
        this._accountType = value || "";
        this.render();
    }

    // =====================================
    // TRANSACTION TYPE PROPERTY
    // =====================================

    get txType() {
        return this._txType;
    }

    set txType(value) {
        this._txType = value || "";
        this.render();
    }

    // =====================================
    // STATUS PROPERTY
    // =====================================

    get status() {
        return this._status;
    }

    set status(value) {
        this._status = value || "";
        this.render();
    }

    // =====================================
    // LABEL PROPERTY
    // =====================================

    get label() {
        return this._label;
    }

    set label(value) {
        this._label = value || "";
        this.render();
    }

    // =====================================
    // RENDER COMPONENT
    // =====================================

    render() {

        if (!this.shadowRoot) {
            return;
        }

        const type = (

            this._accountType ||
            this._txType ||
            this._status ||
            this.getAttribute("type") ||
            "INFO"

        ).toUpperCase();

        const labels = {

            SAVINGS: "Savings",
            CURRENT: "Current",

            SUCCESS: "Success",
            FAILED: "Failed",
            PENDING: "Pending",

            ACTIVE: "Active",
            INACTIVE: "Inactive",
            CLOSED: "Closed",

            DEPOSIT: "Deposit",
            WITHDRAWAL: "Withdrawal",
            TRANSFER: "Transfer",

            INFO: "Info"
        };

        const colors = {

            SAVINGS: "blue",
            CURRENT: "purple",

            SUCCESS: "green",
            FAILED: "red",
            PENDING: "yellow",

            ACTIVE: "green",
            INACTIVE: "gray",
            CLOSED: "red",

            DEPOSIT: "green",
            WITHDRAWAL: "red",
            TRANSFER: "blue",

            INFO: "gray"
        };

        const label =
            this._label ||
            labels[type] ||
            type;

        const color =
            colors[type] || "gray";

        this.shadowRoot.innerHTML = `

            <style>

                :host {
                    display: inline-block;
                    font-family: var(--font-family, Arial, sans-serif);
                }

                .badge {
                    display: inline-block;
                    padding: 5px 11px;
                    border-radius: 20px;
                    font-size: var(--font-xs, 12px);
                    font-weight: 600;
                    white-space: nowrap;
                }

                .blue {
                    background: #dbeafe;
                    color: #1d4ed8;
                }

                .purple {
                    background: #ede9fe;
                    color: #6d28d9;
                }

                .green {
                    background: var(--color-success-bg, #dcfce7);
                    color: var(--color-success, #16a34a);
                }

                .red {
                    background: var(--color-danger-bg, #fee2e2);
                    color: var(--color-danger, #dc2626);
                }

                .yellow {
                    background: var(--color-warning-bg, #fef3c7);
                    color: var(--color-warning, #d97706);
                }

                .gray {
                    background: #f1f5f9;
                    color: #475569;
                }

            </style>

            <span class="badge ${color}">
                ${this.escapeHTML(label)}
            </span>

        `;
    }

    // =====================================
    // HTML ESCAPING
    // =====================================

    escapeHTML(value) {

        return String(value ?? "").replace(
            /[&<>"']/g,
            character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[character]
        );
    }

}


// =========================================
// REGISTER COMPONENT
// =========================================

if (!customElements.get("account-badge")) {

    customElements.define(
        "account-badge",
        AccountBadge
    );

}

export default AccountBadge;

console.log("AccountBadge Web Component registered.");