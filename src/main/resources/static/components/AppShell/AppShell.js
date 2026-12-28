
/* =========================================
   BANK APPLICATION - PHASE 6
   APP SHELL WEB COMPONENT
   Shadow DOM + Custom Events
   ========================================= */

class AppShell extends HTMLElement {

    static get observedAttributes() {
        return ["brand", "active-route", "user-role"];
    }

    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this.isMenuOpen = false;

        this.brand = "OOP Bank";

        this.activeRoute = "";

        this.userRole = "customer";

        this.navItems = [
            {
                label: "Dashboard",
                href: "dashboard.html",
                route: "dashboard"
            },
            {
                label: "Accounts",
                href: "account.html",
                route: "account"
            },
            {
                label: "Transfer",
                href: "transfer.html",
                route: "transfer"
            },
            {
                label: "Reports",
                href: "reports.html",
                route: "reports"
            }
        ];

        this.handleEscape = this.handleEscape.bind(this);
    }

    async connectedCallback() {

        this.brand = this.getAttribute("brand") || this.brand;

        this.activeRoute =
            this.getAttribute("active-route") ||
            location.pathname.split("/").pop().replace(".html", "");

        this.userRole =
            this.getAttribute("user-role") || this.userRole;

        await this.render();
    }

    attributeChangedCallback(name, oldValue, newValue) {

        if (oldValue === newValue || !this.shadowRoot) {
            return;
        }

        if (name === "brand") {
            this.brand = newValue || "OOP Bank";
        }

        if (name === "active-route") {
            this.activeRoute = newValue || "";
        }

        if (name === "user-role") {
            this.userRole = newValue || "customer";
        }

        if (this.shadowRoot.innerHTML) {
            this.updateProperties();
        }
    }

    async render() {

        try {

            const cssResponse = await fetch(
                new URL("./AppShell.css", import.meta.url)
            );

            if (!cssResponse.ok) {
                throw new Error("Unable to load AppShell.css");
            }

            const css = await cssResponse.text();

            const navigationHTML = this.navItems
                .filter(item =>
                    !item.roles ||
                    item.roles.includes(this.userRole)
                )
                .map(item => `
                    <a
                        href="${item.href}"
                        data-page="${item.route}"
                    >
                        <span>${item.icon || "▪"}</span>
                        ${item.label}
                    </a>
                `)
                .join("");

            this.shadowRoot.innerHTML = `

                <style>
                    ${css}
                </style>

                <div class="app-shell">

                    <header class="topbar">

                        <button
                            class="menu-toggle"
                            aria-label="Open navigation"
                            aria-expanded="false"
                        >
                            ☰
                        </button>

                        <a href="dashboard.html" class="brand">
                            <span class="brand-icon">🏦</span>
                            <span class="brand-name"></span>
                        </a>

                        <button class="mobile-logout">
                            Logout
                        </button>

                    </header>

                    <div class="layout">

                        <aside class="sidebar">

                            <div class="sidebar-heading">
                                MENU
                            </div>

                            <nav class="navigation">
                                ${navigationHTML}
                            </nav>

                            <button class="logout-button">
                                ↪ Logout
                            </button>

                        </aside>

                        <main class="main-content">
                            <slot></slot>
                        </main>

                    </div>

                    <div class="backdrop"></div>

                </div>

            `;

            this.updateProperties();

            this.bindEvents();

            this.highlightActivePage();

        } catch (error) {

            console.error(
                "AppShell rendering failed:",
                error
            );

        }
    }

    updateProperties() {

        const brandName =
            this.shadowRoot.querySelector(".brand-name");

        if (brandName) {
            brandName.textContent = this.brand;
        }

        this.highlightActivePage();
    }

    bindEvents() {

        const menuButton =
            this.shadowRoot.querySelector(".menu-toggle");

        const backdrop =
            this.shadowRoot.querySelector(".backdrop");

        const logoutButtons =
            this.shadowRoot.querySelectorAll(
                ".logout-button, .mobile-logout"
            );

        menuButton.addEventListener("click", () => {
            this.toggleMenu();
        });

        backdrop.addEventListener("click", () => {
            this.closeMenu();
        });

        logoutButtons.forEach(button => {

            button.addEventListener("click", () => {

                this.dispatchEvent(
                    new CustomEvent("logout", {
                        bubbles: true,
                        composed: true
                    })
                );

                // Backward compatibility with existing shell-boot.js
                this.dispatchEvent(
                    new CustomEvent("bank-logout", {
                        bubbles: true,
                        composed: true
                    })
                );

            });

        });

        this.shadowRoot
            .querySelectorAll(".navigation a")
            .forEach(link => {

                link.addEventListener("click", event => {

                    this.closeMenu();

                    const route =
                        link.dataset.page;

                    this.dispatchEvent(
                        new CustomEvent("navigate", {
                            detail: {
                                route,
                                href: link.getAttribute("href")
                            },
                            bubbles: true,
                            composed: true
                        })
                    );

                });

            });

        document.addEventListener(
            "keydown",
            this.handleEscape
        );
    }

    toggleMenu() {

        this.isMenuOpen = !this.isMenuOpen;

        this.updateMenu();
    }

    closeMenu() {

        this.isMenuOpen = false;

        this.updateMenu();
    }

    updateMenu() {

        const sidebar =
            this.shadowRoot.querySelector(".sidebar");

        const backdrop =
            this.shadowRoot.querySelector(".backdrop");

        const button =
            this.shadowRoot.querySelector(".menu-toggle");

        if (!sidebar || !backdrop || !button) {
            return;
        }

        sidebar.classList.toggle(
            "open",
            this.isMenuOpen
        );

        backdrop.classList.toggle(
            "visible",
            this.isMenuOpen
        );

        button.setAttribute(
            "aria-expanded",
            String(this.isMenuOpen)
        );
    }

    handleEscape(event) {

        if (event.key === "Escape") {
            this.closeMenu();
        }
    }

    highlightActivePage() {

        if (!this.shadowRoot) {
            return;
        }

        const currentRoute =
            this.activeRoute ||
            location.pathname.split("/").pop().replace(".html", "");

        this.shadowRoot
            .querySelectorAll(".navigation a")
            .forEach(link => {

                link.classList.toggle(
                    "active",
                    link.dataset.page === currentRoute
                );

            });
    }

    disconnectedCallback() {

        document.removeEventListener(
            "keydown",
            this.handleEscape
        );
    }
}


// Register Web Component

if (!customElements.get("app-shell")) {

    customElements.define(
        "app-shell",
        AppShell
    );

}

console.log("AppShell Web Component registered.");