/* =========================================
   BANK APPLICATION - PHASE 6
   REPORTS PAGE CONTROLLER
   ========================================= */

import "../components/AppShell/AppShell.js";
import bankApi from "../api/bankApi.js";

import ui from "./ui.js";

import "./shell-boot.js";

import "../components/ReportToolbar/ReportToolbar.js";

import "../components/AccountsTable/AccountsTable.js";

import "../components/StatementLedger/StatementLedger.js";


// =========================================
// GET COMPONENTS
// =========================================

const toolbar = document.getElementById("toolbar");

const highTbl = document.getElementById("high-value");

const topLedg = document.getElementById("top-tx");

const reportMessage = document.getElementById("reportMessage");


// =========================================
// ACCOUNT STATEMENT NAVIGATION
// =========================================

highTbl.addEventListener("account-statement", (event) => {

    const accountNumber = event.detail.accountNumber;

    window.location.href =
        `account.html?account=${encodeURIComponent(accountNumber)}`;

});


// =========================================
// RENDER BAR CHARTS
// =========================================

function renderBars(element, data, valueKey) {

    const max = Math.max(
        ...data.map(item => Number(item[valueKey]) || 0),
        1
    );

    element.replaceChildren();

    data.forEach(item => {

        const value = Number(item[valueKey]) || 0;

        const row = document.createElement("div");

        row.className = "bar-row";

        const label = document.createElement("div");

        label.textContent =
            item.accountType === "SAVINGS"
                ? "Savings"
                : "Current";

        const track = document.createElement("div");

        track.className = "bar-track";

        const fill = document.createElement("div");

        fill.className =
            "bar-fill " +
            (item.accountType === "CURRENT" ? "alt" : "");

        fill.style.width =
            Math.round(value / max * 100) + "%";

        const amount = document.createElement("div");

        amount.className = "right";

        amount.textContent = ui.money(value);

        track.appendChild(fill);

        row.append(label, track, amount);

        element.appendChild(row);

    });

}


// =========================================
// LOAD REPORTS
// =========================================

async function loadReports({
    threshold = 5000,
    topN = 3
} = {}) {

    highTbl.setAttribute("loading", "");

    reportMessage.textContent = "Loading reports...";

    try {

        // Fetch all reports simultaneously

        const [
            totals,
            deposits,
            high,
            top
        ] = await Promise.all([

            bankApi.totalsByType(),

            bankApi.depositsByType(),

            bankApi.highValue(threshold),

            bankApi.topTransactions(topN)

        ]);


        // Balance chart

        renderBars(
            document.getElementById("bars-totals"),
            totals,
            "totalBalance"
        );


        // Deposits chart

        renderBars(
            document.getElementById("bars-deposits"),
            deposits,
            "totalDeposits"
        );


        // High-value accounts

        highTbl.removeAttribute("loading");

        highTbl.accounts = high;


        // Top transactions

        topLedg.transactions = top;


        reportMessage.textContent =
            "Reports loaded successfully.";

        console.log("Phase 6 Reports loaded successfully.");

    } catch (error) {

        console.error("Reports loading failed:", error);

        highTbl.removeAttribute("loading");

        highTbl.setAttribute(
            "error",
            error.message || "Unable to load reports."
        );

        reportMessage.textContent =
            "Unable to load reports: " + error.message;

    }

}


// =========================================
// REPORT FILTER EVENTS
// =========================================

toolbar.addEventListener("report-filter-change", (event) => {

    loadReports(event.detail);

});


// =========================================
// INITIALIZE REPORTS
// =========================================

loadReports();

console.log("Phase 6 Reports Controller initialized.");