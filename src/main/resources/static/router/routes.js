/* =========================================
   PHASE 7 - ROUTE DEFINITIONS
   Authentication + Role Guards
   Deep-Link Redirect Support
   ========================================= */

import { sessionStore } from "../auth/sessionStore.js";

import { LoginPage } from "../pages/LoginPage.js";
import { AccountsPage } from "../pages/AccountsPage.js";
import { OpenAccountPage } from "../pages/OpenAccountPage.js";
import { OperationsPage } from "../pages/OperationsPage.js";
import { StatementPage } from "../pages/StatementPage.js";
import { ReportsPage } from "../pages/ReportsPage.js";


// =========================================
// AUTHENTICATION GUARD
// =========================================

export function requireAuth(context) {

    if (sessionStore.isAuthenticated()) {
        return true;
    }

    return `/login?next=${encodeURIComponent(context.path)}`;
}


// =========================================
// ROLE GUARD
// =========================================

export function requireRole(...roles) {

    return function (context) {

        // Redirect unauthenticated users to login
        // while preserving the requested route.

        if (!sessionStore.isAuthenticated()) {

            return `/login?next=${encodeURIComponent(context.path)}`;

        }

        // Check user permissions

        if (sessionStore.hasRole(...roles)) {
            return true;
        }

        // Unauthorized role

        return "/accounts?denied=1";
    };
}


// =========================================
// LOGIN REDIRECT GUARD
// =========================================

export function redirectIfAuthed(context) {

    if (sessionStore.isAuthenticated()) {

        const next = context.query.next;

        return next
            ? decodeURIComponent(next)
            : "/accounts";

    }

    return true;
}


// =========================================
// APPLICATION ROUTES
// =========================================

export const routes = [

    // LOGIN

    {
        name: "login",
        path: "/login",
        render: LoginPage,
        guards: [redirectIfAuthed]
    },


    // ACCOUNTS

    {
        name: "accounts",
        path: "/accounts",
        render: AccountsPage,
        guards: [requireAuth]
    },


    // OPEN ACCOUNT

    {
        name: "open-account",
        path: "/accounts/new",
        render: OpenAccountPage,
        guards: [requireRole("ADMIN", "TELLER","CUSTOMER")]
    },


    // OPERATIONS

    {
        name: "operations",
        path: "/operations",
        render: OperationsPage,
        guards: [requireRole("ADMIN", "TELLER")]
    },


    // ACCOUNT STATEMENT

    {
        name: "statement",
        path: "/accounts/:id/statement",
        render: StatementPage,
        guards: [requireAuth]
    },


    // REPORTS

    {
        name: "reports",
        path: "/reports",
        render: ReportsPage,
        guards: [requireRole("ADMIN", "TELLER")]
    }

];