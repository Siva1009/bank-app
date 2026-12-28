/* =========================================
   BANK APPLICATION - PHASE 6
   APPLICATION SHELL BOOTSTRAP
   Authentication + Logout
   ========================================= */

import "../components/AppShell/AppShell.js";

"use strict";


// =========================================
// AUTHENTICATION CHECK
// =========================================

function isAuthenticated() {

    const customerData =
        sessionStorage.getItem("bank.customer");

    if (!customerData) {
        return false;
    }

    try {

        const customer = JSON.parse(customerData);

        return Boolean(
            customer &&
            customer.id &&
            customer.email
        );

    } catch (error) {

        console.error("Invalid customer session:", error);

        return false;

    }

}


// =========================================
// PROTECT BANKING PAGES
// =========================================

if (!isAuthenticated()) {

    sessionStorage.removeItem("bank.customer");

    window.location.replace("index.html");

} else {

    console.log("Customer authentication verified.");

}


// =========================================
// LOGOUT EVENT
// =========================================

document.addEventListener("bank-logout", () => {

    console.log("Logout requested.");

    sessionStorage.removeItem("bank.customer");

    window.location.replace("index.html");

});


// =========================================
// BROWSER BACK/FORWARD PROTECTION
// =========================================

window.addEventListener("pageshow", (event) => {

    if (event.persisted && !isAuthenticated()) {

        window.location.replace("index.html");

    }

});


console.log("Phase 6 Shell Bootstrap initialized.");