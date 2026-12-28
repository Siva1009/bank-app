/* =========================================
   BANK APPLICATION - PHASE 6
   REPORT TOOLBAR WEB COMPONENT
   Shadow DOM + Custom Events
   ========================================= */

class ReportToolbar extends HTMLElement {

    constructor() {

        super();

        this.attachShadow({ mode: "open" });

    }


    async connectedCallback() {

        await this.render();

    }


    async render() {

        try {

            const response = await fetch(
                new URL("./ReportToolbar.css", import.meta.url)
            );

            if (!response.ok) {
                throw new Error("Unable to load ReportToolbar.css");
            }

            const css = await response.text();

            this.shadowRoot.innerHTML = `

                <style>
                    ${css}
                </style>

                <div class="toolbar">

                    <div class="field">

                        <label for="threshold">
                            High Value Threshold (₹)
                        </label>

                        <input
                            type="number"
                            id="threshold"
                            value="10000"
                            min="0"
                            step="0.01"
                        >

                    </div>


                    <div class="field">

                        <label for="topN">
                            Number of Results
                        </label>

                        <select id="topN">

                            <option value="5">Top 5</option>
                            <option value="10">Top 10</option>
                            <option value="20">Top 20</option>

                        </select>

                    </div>


                    <div class="actions">

                        <button id="applyButton">
                            Apply Filters
                        </button>

                        <button id="resetButton">
                            Reset
                        </button>

                    </div>

                </div>

            `;


            this.shadowRoot
                .querySelector("#applyButton")
                .addEventListener("click", () => {

                    this.applyFilters();

                });


            this.shadowRoot
                .querySelector("#resetButton")
                .addEventListener("click", () => {

                    this.resetFilters();

                });


        } catch (error) {

            console.error(
                "ReportToolbar rendering failed:",
                error
            );

        }

    }


    applyFilters() {

        const threshold = Number(
            this.shadowRoot.querySelector("#threshold").value
        );

        const topN = Number(
            this.shadowRoot.querySelector("#topN").value
        );


        if (!Number.isFinite(threshold) || threshold < 0) {

            alert("Enter a valid threshold.");

            return;

        }


        this.dispatchEvent(
            new CustomEvent("report-filter-change", {

                bubbles: true,

                composed: true,

                detail: {
                    threshold,
                    topN
                }

            })
        );

    }


    resetFilters() {

        this.shadowRoot.querySelector("#threshold").value = 10000;

        this.shadowRoot.querySelector("#topN").value = 5;

        this.applyFilters();

    }

}


// Register Web Component

if (!customElements.get("report-toolbar")) {

    customElements.define(
        "report-toolbar",
        ReportToolbar
    );

}


console.log("ReportToolbar Web Component registered.");