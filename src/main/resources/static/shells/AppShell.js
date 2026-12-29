/* =========================================
   PHASE 7 - APPLICATION SHELL
   Shared Navigation + Authentication UI
   ========================================= */

import { sessionStore } from "../auth/sessionStore.js";

export class AppShell {

    constructor(root, { onLogout } = {}) {

        this.root = root;
        this.onLogout = onLogout;

        this.root.innerHTML = `
            <div class="app-shell">

                <header class="app-header">

                    <div class="app-brand">
                        <h2>OOP BANK</h2>
                    </div>

                    <nav class="app-nav">

                        <a href="#/accounts" data-route="/accounts">
                            Accounts
                        </a>

                        <a href="#/accounts/new"
                           data-route="/accounts/new"
                           data-role="ADMIN,TELLER,CUSTOMER">
                            Open Account
                        </a>

                        <a href="#/operations"
                           data-route="/operations"
                           data-role="ADMIN,TELLER">
                            Operations
                        </a>

                        <a href="#/reports"
                           data-route="/reports"
                           data-role="ADMIN,TELLER">
                            Reports
                        </a>

                    </nav>

                    <div class="app-user">

                        <span id="roleBadge"></span>

                        <button id="logoutButton" type="button">
                            Logout
                        </button>

                    </div>

                </header>

                <div id="denialBanner" hidden>
                    You do not have permission to access that page.
                </div>

                <main id="appOutlet" class="app-outlet"></main>

            </div>
        `;

        this.outlet = this.root.querySelector("#appOutlet");

        this.logoutButton =
            this.root.querySelector("#logoutButton");

        this.roleBadge =
            this.root.querySelector("#roleBadge");

        this.denialBanner =
            this.root.querySelector("#denialBanner");

        this.logoutButton.addEventListener("click", () => {

            if (typeof this.onLogout === "function") {
                this.onLogout();
            }

        });

        this.refreshAuthState();

        window.addEventListener(
            "session-changed",
            () => this.refreshAuthState()
        );
    }


    // Update login and role information
    refreshAuthState() {

        const authenticated =
            sessionStore.isAuthenticated();

        const role = sessionStore.getRole();

        this.root.querySelector(".app-header").hidden =
            !authenticated;

        this.roleBadge.textContent =
            role ? `Role: ${role}` : "";

        this.root.querySelectorAll("[data-role]")
            .forEach(link => {

                const allowedRoles =
                    link.dataset.role.split(",");

                link.hidden =
                    !allowedRoles.includes(role);

            });
    }


    // Highlight active navigation
    setActiveRoute(path) {

        this.root.querySelectorAll("[data-route]")
            .forEach(link => {

                const active =
                    link.dataset.route === path;

                if (active) {
                    link.setAttribute(
                        "aria-current",
                        "page"
                    );
                } else {
                    link.removeAttribute("aria-current");
                }

            });
    }


    // Display permission warning
    showDenialBanner() {
        this.denialBanner.hidden = false;
    }


    // Hide permission warning
    hideBanner() {
        this.denialBanner.hidden = true;
    }

}