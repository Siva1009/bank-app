/* =========================================
   BANK APPLICATION - PHASE 6
   LOGIN PAGE CONTROLLER
   ES MODULE ARCHITECTURE
   ========================================= */

import bankApi from "../api/bankApi.js";

import {
    validateField,
    showBanner,
    setLoading,
    messageFor
} from "./forms.js";


"use strict";


document.addEventListener("DOMContentLoaded", initializeLogin);


function initializeLogin() {

    const form = document.getElementById("login-form");

    const banner = document.getElementById("form-error");

    if (!form) return;

    const button = form.querySelector(
        'button[type="submit"]'
    );


    // LOGIN SUBMISSION

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        showBanner(banner, "error", "");


        // Get input values

        const email =
            document.getElementById("email").value.trim();

        const password =
            document.getElementById("password").value;


        // Validate inputs

        const emailError =
            validateField("email", email);

        const passwordError =
            validateField("password", password);


        if (emailError || passwordError) {

            showBanner(
                banner,
                "error",
                emailError || passwordError
            );

            return;

        }


        // Start loading

        setLoading(button, true);


        try {

            // Call Phase 6 API

            const result = await bankApi.login({
                email,
                password
            });


            // Verify response

            if (
                !result ||
                !result.customer ||
                !result.customer.id ||
                !result.customer.email
            ) {

                throw new Error(
                    "Invalid login response from server."
                );

            }


            // Store authenticated customer

            sessionStorage.setItem(
                "bank.customer",
                JSON.stringify(result.customer)
            );


            // Success message

            showBanner(
                banner,
                "success",
                "Login successful! Redirecting..."
            );


            console.log(
                "Customer authenticated:",
                result.customer
            );


            // Redirect to dashboard

            setTimeout(() => {

                window.location.replace("dashboard.html");

            }, 800);


        } catch (error) {

            console.error("Login failed:", error);

            showBanner(
                banner,
                "error",
                messageFor(
                    error.code,
                    error.message
                )
            );

            setLoading(button, false);

        }

    });


    console.log("Phase 6 Login Controller initialized.");

}