/* =========================================
   BANK APPLICATION - PHASE 6
   TRANSFER PAGE CONTROLLER
   ========================================= */

import "./shell-boot.js";

import "../components/TransferFormCard/TransferFormCard.js";


// =========================================
// GET COMPONENT ELEMENTS
// =========================================

const card = document.getElementById("transfer");

const output = document.getElementById("last-transfer");


// Verify component elements

if (!card || !output) {

    throw new Error("Transfer page elements not found.");

}


// =========================================
// TRANSFER SUCCESS EVENT
// =========================================

card.addEventListener("transfer-success", async (event) => {

    const result = event.detail.result;

    output.textContent =
        "Transfer Successful!\n\n" +
        JSON.stringify(result, null, 2);


    // Refresh account balances

    try {

        await card.loadAccounts();

        console.log("Account balances refreshed.");

    } catch (error) {

        console.error("Account refresh failed:", error);

    }

});


// =========================================
// TRANSFER ERROR EVENT
// =========================================

card.addEventListener("transfer-error", (event) => {

    const error = event.detail.error;

    output.textContent =
        "Transfer Failed!\n\n" +
        (error?.message || "Unknown error.");

    console.error("Transfer error:", error);

});


// =========================================
// ACCOUNTS LOADED EVENT
// =========================================

card.addEventListener("accounts-loaded", (event) => {

    console.log(
        "Transfer accounts loaded:",
        event.detail.accounts
    );

});


console.log("Phase 6 Transfer Page initialized.");