
/* =========================================
   BANK APPLICATION - PHASE 6
   UI UTILITIES MODULE
   ========================================= */

// Format currency
export function money(n) {

    return "₹" + Number(n).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}


// Transaction badge class
export function badgeClass(type) {

    return ({
        DEPOSIT: "success",
        WITHDRAW: "danger",
        TRANSFER_IN: "info",
        TRANSFER_OUT: "warn",
        INTEREST: "warn"

    }[type]) || "";

}


// Transaction badge label
export function badgeLabel(type) {

    return String(type || "")
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/^\w/, c => c.toUpperCase());

}


// Format date
export function formatDate(iso) {

    return new Date(iso).toLocaleString("en-IN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    });

}


// Read URL query parameter
export function query(name) {

    return new URLSearchParams(location.search).get(name);

}


// Check debit transaction
export function isDebit(type) {

    return type === "WITHDRAW" ||
           type === "TRANSFER_OUT";

}


// Default export
export default {

    money,
    badgeClass,
    badgeLabel,
    formatDate,
    query,
    isDebit

};