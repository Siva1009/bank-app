
/* =========================================
   BANK APPLICATION - PHASE 6
   FORM VALIDATION MODULE
   ========================================= */

const ERROR_MESSAGES = {

    ACCOUNT_NOT_FOUND:
        "That account number doesn't exist.",

    INSUFFICIENT_FUNDS:
        "Not enough funds. Minimum balance or overdraft limit would be exceeded.",

    INVALID_AMOUNT:
        "Amount must be a positive number with at most two decimals.",

    VALIDATION_ERROR:
        "Please check the highlighted field.",

    UNAUTHORIZED:
        "Invalid email or password.",

    NETWORK_ERROR:
        "Cannot reach the server. Check your connection.",

    NOT_IMPLEMENTED:
        "This action is not available yet.",

    HTTP_500:
        "Server error. Please try again."

};


// Return error message
export function messageFor(code, fallback) {

    return ERROR_MESSAGES[code] ||
        fallback ||
        "Something went wrong.";

}


// Validation rules
const rules = {

    amount: value => {

        if (value === "" || value == null) {
            return "Amount is required.";
        }

        const number = Number(value);

        if (!Number.isFinite(number) || number <= 0) {
            return "Amount must be greater than zero.";
        }

        if (Math.round(number * 100) !== number * 100) {
            return "Maximum 2 decimal places allowed.";
        }

        return null;

    },


    accountNumber: value => {

        if (!value) {
            return "Account number is required.";
        }

        if (!/^ACC\d{4,}$/.test(value)) {
            return "Format: ACC1000 (ACC + 4 or more digits).";
        }

        return null;

    },


    email: value => {

        if (!value) {
            return "Email is required.";
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            return "Enter a valid email address.";
        }

        return null;

    },


    password: value => {

        if (!value) {
            return "Password is required.";
        }

        if (value.length < 8) {
            return "Password must contain at least 8 characters.";
        }

        return null;

    }

};


// Validate individual field
export function validateField(field, value) {

    return rules[field]
        ? rules[field](value)
        : null;

}


// Display field error
export function setFieldError(input, message) {

    if (!input) return;

    const wrap = input.closest(".field");

    if (!wrap) return;

    let errorElement =
        wrap.querySelector(".field-error");

    if (!errorElement) {

        errorElement = document.createElement("div");

        errorElement.className = "field-error";

        errorElement.setAttribute("role", "alert");

        errorElement.id =
            (input.id || "field") + "-error";

        wrap.appendChild(errorElement);

        input.setAttribute(
            "aria-describedby",
            errorElement.id
        );

    }

    if (message) {

        errorElement.textContent = message;

        errorElement.hidden = false;

        input.setAttribute(
            "aria-invalid",
            "true"
        );

    } else {

        errorElement.textContent = "";

        errorElement.hidden = true;

        input.removeAttribute("aria-invalid");

    }

}


// Display message banner
export function showBanner(element, kind, text) {

    if (!element) return;

    element.className =
        "banner banner--" + kind;

    element.textContent = text || "";

    element.hidden = !text;

}


// Button loading state
export function setLoading(button, loading) {

    if (!button) return;

    button.disabled = loading;

    if (!button.dataset.label) {
        button.dataset.label = button.textContent;
    }

    button.textContent = loading
        ? "Working..."
        : button.dataset.label;

}


// Generate idempotency key
export function newIdempotencyKey() {

    if (crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return "idem-" +
        Date.now() +
        "-" +
        Math.random().toString(36).slice(2);

}


// Default export
export default {

    ERROR_MESSAGES,
    messageFor,
    validateField,
    setFieldError,
    showBanner,
    setLoading,
    newIdempotencyKey

};
