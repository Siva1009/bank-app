/* =========================================
   PHASE 7 - ACCOUNTS PAGE
   Search + Debounce + Cleanup
   ========================================= */

import { bankApi } from "../api/bankApi.js";

export async function AccountsPage(outlet) {

    let searchTimer = null;
    let accounts = [];
    let isCleanedUp = false;

    outlet.innerHTML = `
        <section class="accounts-page">

            <h1>My Accounts</h1>
            <p>View your bank accounts and balances.</p>

            <input
                type="text"
                id="accountSearch"
                placeholder="Search account number or type..."
            >

            <div id="accountsMessage">Loading accounts...</div>

            <div id="accountsContainer"></div>

        </section>
    `;

    const message = outlet.querySelector("#accountsMessage");
    const container = outlet.querySelector("#accountsContainer");
    const searchInput = outlet.querySelector("#accountSearch");

    function displayAccounts(list) {

        if (isCleanedUp) return;

        if (list.length === 0) {
            container.innerHTML = "";
            message.textContent = "No accounts found.";
            return;
        }

        message.textContent = "";

        container.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Account Number</th>
                        <th>Account Type</th>
                        <th>Balance</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>
                    ${list.map(account => `
                        <tr>
                            <td>${account.accountNumber || account.id}</td>
                            <td>${account.accountType || account.type || "N/A"}</td>
                            <td>₹${Number(account.balance || 0).toFixed(2)}</td>
                            <td>
                                <a href="#/accounts/${encodeURIComponent(account.accountNumber || account.id)}/statement">
                                    View Statement
                                </a>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        `;
    }

    function handleSearch() {

        clearTimeout(searchTimer);

        searchTimer = setTimeout(() => {

            const keyword = searchInput.value
                .trim()
                .toLowerCase();

            const filtered = accounts.filter(account => {

                const number = String(account.accountNumber || account.id || "").toLowerCase();

                const type = String(account.accountType || account.type || "").toLowerCase();

                return number.includes(keyword) || type.includes(keyword);
            });

            displayAccounts(filtered);

        }, 300);
    }

    searchInput.addEventListener("input", handleSearch);

    try {

        const result = await bankApi.getAccounts();

        if (isCleanedUp) return;

        accounts = Array.isArray(result)
            ? result
            : result.accounts || result.data || [];

        displayAccounts(accounts);

    } catch (error) {

        if (!isCleanedUp) {
            message.textContent =
                error.message || "Unable to load accounts.";
        }

    }

    return function cleanup() {

        isCleanedUp = true;

        clearTimeout(searchTimer);

        searchInput.removeEventListener("input", handleSearch);

        console.log("[accounts] cleanup");

    };
}