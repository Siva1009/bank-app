
/* =========================================
   BANK APPLICATION - PHASE 6
   KPI CARD WEB COMPONENT
   Shadow DOM + Component Properties
   ========================================= */

class KpiCard extends HTMLElement {

    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this._data = {
            label: "Statistic",
            value: "0",
            delta: "",
            loading: false,
            icon: "📊"
        };

        this._css = "";
        this._renderVersion = 0;
    }

    static get observedAttributes() {
        return ["label", "value", "delta", "loading", "icon", "trend"];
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

    syncAttributes() {

        this._data.label =
            this.getAttribute("label") || "Statistic";

        this._data.value =
            this.getAttribute("value") || "0";

        this._data.delta =
            this.getAttribute("delta") ||
            this.getAttribute("trend") ||
            "";

        this._data.icon =
            this.getAttribute("icon") || "📊";

        this._data.loading =
            this.getAttribute("loading") === "true";
    }

    // =====================================
    // COMPONENT DATA PROPERTY
    // =====================================

    get data() {
        return { ...this._data };
    }

    set data(value) {

        if (!value || typeof value !== "object") {
            return;
        }

        this._data = {
            ...this._data,
            ...value
        };

        this.render();
    }

    // =====================================
    // INDIVIDUAL PROPERTIES
    // =====================================

    get label() {
        return this._data.label;
    }

    set label(value) {
        this._data.label = value;
        this.render();
    }

    get value() {
        return this._data.value;
    }

    set value(value) {
        this._data.value = value;
        this.render();
    }

    get delta() {
        return this._data.delta;
    }

    set delta(value) {
        this._data.delta = value;
        this.render();
    }

    get loading() {
        return this._data.loading;
    }

    set loading(value) {
        this._data.loading = Boolean(value);
        this.render();
    }

    get icon() {
        return this._data.icon;
    }

    set icon(value) {
        this._data.icon = value;
        this.render();
    }

    get trend() {
        return this._data.delta;
    }

    set trend(value) {
        this.delta = value;
    }

    // =====================================
    // RENDER COMPONENT
    // =====================================

    async render() {

        const renderVersion = ++this._renderVersion;

        try {

            if (!this._css) {

                const response = await fetch(
                    new URL("./KpiCard.css", import.meta.url)
                );

                if (!response.ok) {
                    throw new Error("Unable to load KpiCard.css");
                }

                this._css = await response.text();
            }

            if (renderVersion !== this._renderVersion) {
                return;
            }

            const data = this._data;

            this.shadowRoot.innerHTML = `

                <style>
                    ${this._css}
                </style>

                <article
                    class="kpi-card"
                    aria-busy="${data.loading}"
                >

                    <div class="kpi-content">

                        <div class="kpi-label">
                            ${this.escapeHTML(data.label)}
                        </div>

                        <div class="kpi-value">

                            ${
                                data.loading
                                    ? "Loading..."
                                    : this.escapeHTML(data.value)
                            }

                        </div>

                        <div class="kpi-trend">
                            ${this.escapeHTML(data.delta)}
                        </div>

                    </div>

                    <div
                        class="kpi-icon"
                        aria-hidden="true"
                    >
                        ${this.escapeHTML(data.icon)}
                    </div>

                </article>

            `;

        } catch (error) {

            console.error("KpiCard rendering failed:", error);

        }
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

if (!customElements.get("kpi-card")) {

    customElements.define(
        "kpi-card",
        KpiCard
    );

}

export default KpiCard;

console.log("KpiCard Web Component registered.");