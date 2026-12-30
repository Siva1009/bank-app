/* =========================================
   PHASE 11 - JWT SESSION STORE
   Authentication + Role Management
   ========================================= */

const KEY = "BANK_SESSION";

export const ROLES = [
    "ADMIN",
    "TELLER",
    "CUSTOMER"
];

export const sessionStore = {

    get() {
        try {
            return JSON.parse(localStorage.getItem(KEY));
        } catch {
            return null;
        }
    },

    set(session) {
        localStorage.setItem(
            KEY,
            JSON.stringify(session)
        );

        window.dispatchEvent(
            new CustomEvent("session-changed")
        );
    },

    clear() {
        localStorage.removeItem(KEY);

        window.dispatchEvent(
            new CustomEvent("session-changed")
        );
    },

    getToken() {
        return this.get()?.token || null;
    },

    isAuthenticated() {
        const session = this.get();

        return !!(
            session?.token &&
            session?.customer
        );
    },

    getCustomer() {
        return this.get()?.customer || null;
    },

    getRole() {
        return this.get()?.customer?.role || null;
    },

    hasRole(...roles) {
        if (!roles.length) return true;

        const role = this.getRole();

        return !!role && roles.includes(role);
    }
};