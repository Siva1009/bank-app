/* =========================================
   BANK APPLICATION - PHASE 5
   AUTHENTICATION MANAGEMENT
   ========================================= */

(() => {

    "use strict";

    // Check whether customer is logged in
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

            return false;

        }

    }


    // Protect banking pages
    if (!isAuthenticated()) {

        sessionStorage.removeItem("bank.customer");

        window.location.replace("index.html");

        return;

    }


    // Handle logout
    document.addEventListener("click", function(event) {

        const logoutLink = event.target.closest(
            'a[href="index.html"]'
        );

        if (!logoutLink) return;

        event.preventDefault();

        sessionStorage.removeItem("bank.customer");

        window.location.replace("index.html");

    });


    // Handle browser back/forward navigation
    window.addEventListener("pageshow", function(event) {

        if (event.persisted && !isAuthenticated()) {

            window.location.replace("index.html");

        }

    });


    console.log("Authentication management initialized.");

})();