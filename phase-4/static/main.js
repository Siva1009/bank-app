/* =========================================
   PHASE 7 - MAIN APPLICATION ENTRY
   Router + App Shell + Authentication
   ========================================= */


import { sessionStore } from "./auth/sessionStore.js";
import { Router } from "./router/Router.js";
import { routes } from "./router/routes.js";
import { AppShell } from "./shells/AppShell.js";

// ROOT ELEMENT
const root = document.getElementById("app");

if (!root) {
    throw new Error("Application root element #app not found.");
}

// ROUTER INSTANCE
let router;

// SHARED APPLICATION SHELL
const shell = new AppShell(root, {

    onLogout: () => {

        sessionStore.clear();

        router.navigate("/login", {
            replace: true
        });

        console.log("User logged out successfully.");

    }

});

// INITIALIZE ROUTER
router = new Router({

    outlet: shell.outlet,

    shell: shell,

    fallback: () => {

        return sessionStore.isAuthenticated()
            ? "/accounts"
            : "/login";

    }

});

// REGISTER ROUTES
router.routes(routes);

// START APPLICATION
router.start();

console.log("Phase 7 SPA initialized successfully.");