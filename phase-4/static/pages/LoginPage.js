/* =========================================
   PHASE 7 - LOGIN PAGE
   ========================================= */

import { bankApi } from "../api/bankApi.js";
import { sessionStore } from "../auth/sessionStore.js";

export async function LoginPage(outlet, context) {

    outlet.innerHTML = `
        <section class="login-page">
            <div class="login-card">

                <h1>OOP BANK</h1>
                <h2>Welcome Back</h2>
                <p>Login to access your bank account.</p>

                <form id="loginForm">

                    <label for="email">Email Address</label>
                    <input
                        type="email"
                        id="email"
                        placeholder="Enter your email"
                        required
                    >

                    <label for="password">Password</label>
                    <input
                        type="password"
                        id="password"
                        placeholder="Enter your password"
                        required
                    >

                    <button type="submit" id="loginButton">
                        Login
                    </button>

                    <p id="loginMessage"></p>

                </form>

            </div>
        </section>
    `;

    const form = outlet.querySelector("#loginForm");
    const message = outlet.querySelector("#loginMessage");
    const button = outlet.querySelector("#loginButton");

    async function handleLogin(event) {

        event.preventDefault();

        const email = outlet.querySelector("#email").value.trim();
        const password = outlet.querySelector("#password").value;

        message.textContent = "Logging in...";
        button.disabled = true;

        try {

            const result = await bankApi.login({
                email,
                password
            });

            sessionStore.set(result);

            message.textContent = "Login successful!";

            const next = context.query.next;

            window.location.hash = next
                ? `#${decodeURIComponent(next)}`
                : "#/accounts";

        } catch (error) {

            message.textContent =
                error.message || "Login failed. Please try again.";

        } finally {

            button.disabled = false;

        }
    }

    form.addEventListener("submit", handleLogin);

    return function cleanup() {
        form.removeEventListener("submit", handleLogin);
        console.log("[login] cleanup");
    };
}