/* =========================================
   BANK APPLICATION - PHASE 6
   DASHBOARD CONTROLLER
   ES MODULE ARCHITECTURE
   ========================================= */

import "../components/AppShell/AppShell.js";
import "../components/KpiCard/KpiCard.js";
import "../components/AccountsTable/AccountsTable.js";
import "../components/ModalDrawer/ModalDrawer.js";

import bankApi from "../api/bankApi.js";
import { money } from "./ui.js";
import "./shell-boot.js";

"use strict";

document.addEventListener("DOMContentLoaded", initializeDashboard);


async function initializeDashboard() {

    // =====================================
    // CUSTOMER AUTHENTICATION
    // =====================================

    const customerData =
        sessionStorage.getItem("bank.customer");

    if (!customerData) {
        window.location.replace("index.html");
        return;
    }

    const customer = JSON.parse(customerData);


    // =====================================
    // DOM ELEMENTS
    // =====================================

    const message =
        document.getElementById("dashboardMessage");

    const accountsTable =
        document.getElementById("accountsTable");

    // Create Account Drawer

    const drawer =
        document.getElementById("createAccountDrawer");

    const createForm =
        document.getElementById("createAccountForm");

    const submitButton =
        createForm.querySelector('button[type="submit"]');


    // Edit Account Drawer

    const editDrawer =
        document.getElementById("editAccountDrawer");

    const editForm =
        document.getElementById("editAccountForm");

    const editAccountNumber =
        document.getElementById("editAccountNumber");

    const accountNickname =
        document.getElementById("accountNickname");

    const editSubmitButton =
        editForm.querySelector('button[type="submit"]');


    // =====================================
    // MESSAGE HANDLER
    // =====================================

    function showMessage(text, type = "success") {

        message.textContent = text;

        message.className =
            "dashboard-message visible " + type;

    }


    // =====================================
    // LOAD DASHBOARD DATA
    // =====================================

    async function loadDashboard() {

        showMessage("Loading dashboard...", "success");

        const accounts = await bankApi.getAccounts();

        // Filter logged-in customer's accounts

        const customerAccounts = accounts

            .filter(account =>
                account.customerId === customer.id
            )

            .map(account => ({
                ...account,

                customerName:
                    customer.name || customer.email

            }));


        // Fetch transactions

        const transactionResults = await Promise.all(

            customerAccounts.map(account =>

                bankApi.getTransactions(
                    account.accountNumber
                )

            )

        );

        const transactions =
            transactionResults.flat();


        // =================================
        // CALCULATE TOTAL BALANCE
        // =================================

        const totalBalance =
            customerAccounts.reduce(

                (sum, account) =>

                    sum + Number(account.balance || 0),

                0

            );


        // =================================
        // CALCULATE TOTAL ACCOUNTS
        // =================================

        const totalAccounts =
            customerAccounts.length;


        // =================================
        // CALCULATE TOTAL DEPOSITS
        // =================================

        const totalDeposits =

            transactions

                .filter(transaction =>
                    transaction.type === "DEPOSIT"
                )

                .reduce(

                    (sum, transaction) =>

                        sum + Number(transaction.amount || 0),

                    0

                );


        // =================================
        // CALCULATE TOTAL TRANSACTIONS
        // =================================

        const totalTransactions =
            transactions.length;


        // =================================
        // UPDATE KPI CARDS
        // =================================

        document.getElementById("totalBalance").value =
            money(totalBalance);

        document.getElementById("totalAccounts").value =
            totalAccounts;

        document.getElementById("totalDeposits").value =
            money(totalDeposits);

        document.getElementById("totalTransactions").value =
            totalTransactions;


        // =================================
        // UPDATE ACCOUNTS TABLE
        // =================================

        accountsTable.accounts = customerAccounts;


        console.log("Dashboard data loaded.");

        console.log({

            totalBalance,

            totalAccounts,

            totalDeposits,

            totalTransactions

        });

    }


    // =====================================
    // ACCOUNT STATEMENT EVENT
    // =====================================

    accountsTable.addEventListener(
        "account-statement",

        event => {

            const accountNumber =
                event.detail.accountNumber;

            window.location.href =
                "account.html?account=" +
                encodeURIComponent(accountNumber);

        }

    );


    // =====================================
    // OPEN CREATE ACCOUNT DRAWER
    // =====================================

    accountsTable.addEventListener(
        "account-create",

        () => {

            drawer.show();

        }

    );


    // =====================================
    // EDIT ACCOUNT EVENT
    // =====================================

    accountsTable.addEventListener(
        "account-edit",

        async event => {

            const accountNumber =
                event.detail.accountNumber;

            try {

                // Find selected account

                const accounts =
                    await bankApi.getAccounts();

                const selectedAccount =
                    accounts.find(account =>

                        account.accountNumber === accountNumber &&
                        account.customerId === customer.id

                    );


                if (!selectedAccount) {

                    showMessage(
                        "Account not found.",
                        "error"
                    );

                    return;

                }


                // Fill edit form

                editAccountNumber.value =
                    selectedAccount.accountNumber;

                accountNickname.value =
                    selectedAccount.nickname || "";


                // Open edit drawer

                editDrawer.show();

                accountNickname.focus();


            } catch (error) {

                console.error(
                    "Unable to open account editor:",
                    error
                );

                showMessage(
                    error.message ||
                    "Unable to open account editor.",
                    "error"
                );

            }

        }

    );


    // =====================================
    // SAVE UPDATED ACCOUNT NICKNAME
    // =====================================

    editForm.addEventListener(
        "submit",

        async event => {

            event.preventDefault();


            const accountNumber =
                editAccountNumber.value;

            const nickname =
                accountNickname.value.trim();


            // Validate nickname

            if (nickname.length < 2 || nickname.length > 30) {

                showMessage(
                    "Nickname must contain 2 to 30 characters.",
                    "error"
                );

                accountNickname.focus();

                return;

            }


            try {

                editSubmitButton.disabled = true;

                editSubmitButton.textContent =
                    "Saving Changes...";


                // Call Update Account API

                const result =
                    await bankApi.updateAccount({

                        accountNumber: accountNumber,

                        customerId: customer.id,

                        nickname: nickname

                    });


                console.log(
                    "Account updated:",
                    result
                );


                // Close drawer

                editDrawer.close();


                // Reset form

                editForm.reset();


                // Refresh dashboard

                await loadDashboard();


                // Show success message

                showMessage(

                    `Account ${accountNumber} nickname updated successfully.`,

                    "success"

                );


            } catch (error) {

                console.error(
                    "Account update failed:",
                    error
                );

                showMessage(

                    error.message ||
                    "Unable to update account nickname.",

                    "error"

                );

            } finally {

                editSubmitButton.disabled = false;

                editSubmitButton.textContent =
                    "Save Changes";

            }

        }

    );


    // =====================================
    // CLOSE ACCOUNT
    // =====================================

    accountsTable.addEventListener(
        "account-close",

        async event => {

            const accountNumber =
                event.detail.accountNumber;


            const confirmed = window.confirm(

                `Are you sure you want to close account ${accountNumber}?`

            );


            if (!confirmed) {
                return;
            }


            try {

                showMessage(
                    "Closing account...",
                    "success"
                );


                const result =
                    await bankApi.closeAccount({

                        accountNumber: accountNumber,

                        customerId: customer.id

                    });


                console.log(
                    "Account closed:",
                    result
                );


                await loadDashboard();


                showMessage(

                    `Account ${accountNumber} closed successfully.`,

                    "success"

                );


            } catch (error) {

                console.error(
                    "Account closure failed:",
                    error
                );


                showMessage(

                    error.message ||
                    "Unable to close account.",

                    "error"

                );

            }

        }

    );


    // =====================================
    // CREATE ACCOUNT FORM
    // =====================================

    createForm.addEventListener(
        "submit",

        async event => {

            event.preventDefault();


            const accountType =
                document.getElementById("accountType").value;


            if (!accountType) {

                showMessage(
                    "Please select an account type.",
                    "error"
                );

                return;
            }


            try {

                submitButton.disabled = true;

                submitButton.textContent =
                    "Creating Account...";


                const newAccount =
                    await bankApi.createAccount({

                        customerId: customer.id,

                        accountType: accountType

                    });


                console.log(
                    "Account created:",
                    newAccount
                );


                createForm.reset();

                drawer.close();


                await loadDashboard();


                showMessage(

                    "Account created successfully! Account Number: " +
                    newAccount.accountNumber,

                    "success"

                );


            } catch (error) {

                console.error(
                    "Account creation failed:",
                    error
                );


                showMessage(

                    error.message ||
                    "Unable to create account.",

                    "error"

                );

            } finally {

                submitButton.disabled = false;

                submitButton.textContent =
                    "Create Account";

            }

        }

    );


    // =====================================
    // INITIAL DASHBOARD LOAD
    // =====================================

    try {

        await loadDashboard();


        showMessage(
            "Dashboard loaded successfully.",
            "success"
        );


        console.log(
            "Phase 6 Dashboard initialized."
        );


    } catch (error) {

        console.error(
            "Dashboard loading failed:",
            error
        );


        showMessage(

            error.message ||
            "Unable to load dashboard.",

            "error"

        );

    }

}