/* =========================================
   PHASE 7 - REPORTS PAGE
   Banking Analytics
   ========================================= */

import { bankApi } from "../api/bankApi.js";

export async function ReportsPage(outlet) {

    outlet.innerHTML = `
        <section class="reports-page">

            <h1>Bank Reports & Analytics</h1>

            <div class="report-controls">

                <label for="threshold">High Value Threshold</label>
                <input
                    type="number"
                    id="threshold"
                    value="10000"
                    min="0"
                >

                <label for="topCount">Top N</label>
                <input
                    type="number"
                    id="topCount"
                    value="5"
                    min="1"
                >

                <button id="loadReports">
                    Load Reports
                </button>

            </div>

            <p id="reportMessage">Loading reports...</p>

            <div id="reportsContainer"></div>

        </section>
    `;

    const message = outlet.querySelector("#reportMessage");
    const container = outlet.querySelector("#reportsContainer");
    const loadButton = outlet.querySelector("#loadReports");

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function showData(title, result) {

        const data = Array.isArray(result)
            ? result
            : result?.data || result?.accounts ||
              result?.transactions || result?.customers ||
              [result];

        if (!data.length) {
            return `
                <div class="report-card">
                    <h2>${title}</h2>
                    <p>No data available.</p>
                </div>
            `;
        }

        return `
            <div class="report-card">

                <h2>${title}</h2>

                <pre>${escapeHTML(
                    JSON.stringify(data, null, 2)
                )}</pre>

            </div>
        `;
    }

    async function loadReports() {

        const threshold = Number(
            outlet.querySelector("#threshold").value
        );

        const topCount = Number(
            outlet.querySelector("#topCount").value
        );

        if (!Number.isFinite(threshold) || threshold < 0 ||
            !Number.isInteger(topCount) || topCount < 1) {

            message.textContent = "Enter valid report values.";
            return;
        }

        loadButton.disabled = true;
        message.textContent = "Loading banking reports...";
        container.innerHTML = "";

        try {

            const results = await Promise.allSettled([

                bankApi.highValue(threshold),

                bankApi.totalsByType(),

                bankApi.depositsByType(),

                bankApi.topTransactions(topCount),

                bankApi.topCustomers(topCount)

            ]);

            const titles = [
                "High Value Accounts",
                "Totals by Account Type",
                "Deposits by Account Type",
                "Top Transactions",
                "Top Customers"
            ];

            let html = "";

            results.forEach((result, index) => {

                if (result.status === "fulfilled") {

                    html += showData(
                        titles[index],
                        result.value
                    );

                } else {

                    html += `
                        <div class="report-card">
                            <h2>${titles[index]}</h2>
                            <p>
                                ${escapeHTML(
                                    result.reason?.message ||
                                    "Unable to load this report."
                                )}
                            </p>
                        </div>
                    `;

                }

            });

            container.innerHTML = html;

            message.textContent = "Reports loaded.";

            console.log("Reports:", results);

        } catch (error) {

            message.textContent =
                error.message || "Unable to load reports.";

        } finally {

            loadButton.disabled = false;

        }
    }

    loadButton.addEventListener("click", loadReports);

    await loadReports();

    return function cleanup() {

        loadButton.removeEventListener("click", loadReports);

        console.log("[reports] cleanup");

    };
}