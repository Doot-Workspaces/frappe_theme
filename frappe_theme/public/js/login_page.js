/* =============================================================================
   SVA Custom Login Page — login_page.js
   Vanilla JS; no jQuery / Frappe desktop dependencies required.
   ============================================================================= */

(function () {
	"use strict";

	/* ── Helpers ────────────────────────────────────────────────────────────── */

	function csrfToken() {
		return window._frappe_csrf_token || "";
	}

	function getRedirectUrl() {
		const params = new URLSearchParams(window.location.search);
		return params.get("redirect-to") || params.get("next") || "/app";
	}

	function showMessage(el, text, type) {
		el.textContent = text;
		el.className = "svl-message " + (type === "success" ? "svl-success" : "svl-error");
		el.style.display = "block";
	}

	function hideMessage(el) {
		el.style.display = "none";
		el.textContent = "";
	}

	function setLoading(btn, label, loading) {
		btn.disabled = loading;
		btn.textContent = label;
		btn.classList.toggle("svl-loading", loading);
	}

	/* ── DOM refs ────────────────────────────────────────────────────────────── */

	const sectionLogin = document.getElementById("svl-section-login");
	const sectionForgot = document.getElementById("svl-section-forgot");

	const loginForm = document.getElementById("svl-login-form");
	const loginError = document.getElementById("svl-login-error");
	const loginBtn = document.getElementById("svl-login-btn");

	const forgotForm = document.getElementById("svl-forgot-form");
	const forgotMsg = document.getElementById("svl-forgot-msg");
	const forgotBtn = document.getElementById("svl-forgot-btn");

	const emailInput = document.getElementById("svl-email");
	const passwordInput = document.getElementById("svl-password");
	const forgotEmailInput = document.getElementById("svl-forgot-email");

	const pwdToggle = document.getElementById("svl-pwd-toggle");
	const forgotLink = document.getElementById("svl-forgot-link");
	const backLink = document.getElementById("svl-back-link");

	/* ── Login form ──────────────────────────────────────────────────────────── */

	if (loginForm) {
		loginForm.addEventListener("submit", function (e) {
			e.preventDefault();
			hideMessage(loginError);

			const usr = (emailInput.value || "").trim();
			const pwd = passwordInput.value || "";

			if (!usr || !pwd) {
				showMessage(loginError, "Please enter your email and password.", "error");
				return;
			}

			setLoading(loginBtn, "Signing in…", true);

			fetch("/api/method/login", {
				method: "POST",
				credentials: "same-origin",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					"X-Frappe-CSRF-Token": csrfToken(),
				},
				body:
					"usr=" +
					encodeURIComponent(usr) +
					"&pwd=" +
					encodeURIComponent(pwd),
			})
				.then(function (res) {
					return res.json().then(function (data) {
						return { status: res.status, data: data };
					});
				})
				.then(function (result) {
					const data = result.data;

					if (data.message === "Logged In") {
						window.location.href = getRedirectUrl();
						return;
					}

					// Two-factor authentication redirect
					if (data.message === "needs_to_be_verified") {
						window.location.href = "/two_step_verification";
						return;
					}

					const msg =
						(data.exc_type === "AuthenticationError"
							? "Invalid email or password."
							: data.message) ||
						"Login failed. Please try again.";
					showMessage(loginError, msg, "error");
					setLoading(loginBtn, "Sign In", false);
				})
				.catch(function () {
					showMessage(loginError, "Connection error. Please check your network.", "error");
					setLoading(loginBtn, "Sign In", false);
				});
		});
	}

	/* ── Password visibility toggle ──────────────────────────────────────────── */

	if (pwdToggle && passwordInput) {
		pwdToggle.addEventListener("click", function () {
			const isHidden = passwordInput.type === "password";
			passwordInput.type = isHidden ? "text" : "password";
			// Swap icon
			const eyeOpen = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
			const eyeOff = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
			pwdToggle.innerHTML = isHidden ? eyeOff : eyeOpen;
		});
	}

	/* ── Switch to forgot-password view ─────────────────────────────────────── */

	if (forgotLink) {
		forgotLink.addEventListener("click", function (e) {
			e.preventDefault();
			sectionLogin.style.display = "none";
			sectionForgot.style.display = "block";
			if (forgotEmailInput && emailInput.value) {
				forgotEmailInput.value = emailInput.value;
			}
			if (forgotEmailInput) forgotEmailInput.focus();
		});
	}

	if (backLink) {
		backLink.addEventListener("click", function (e) {
			e.preventDefault();
			sectionForgot.style.display = "none";
			sectionLogin.style.display = "block";
			hideMessage(forgotMsg);
		});
	}

	/* ── Forgot-password form ────────────────────────────────────────────────── */

	if (forgotForm) {
		forgotForm.addEventListener("submit", function (e) {
			e.preventDefault();
			hideMessage(forgotMsg);

			const email = (forgotEmailInput.value || "").trim();
			if (!email) {
				showMessage(forgotMsg, "Please enter your email address.", "error");
				return;
			}

			setLoading(forgotBtn, "Sending…", true);

			fetch(
				"/api/method/frappe.core.doctype.user.user.reset_password",
				{
					method: "POST",
					credentials: "same-origin",
					headers: {
						"Content-Type": "application/x-www-form-urlencoded",
						"X-Frappe-CSRF-Token": csrfToken(),
					},
					body: "user=" + encodeURIComponent(email),
				}
			)
				.then(function (res) {
					return res.json();
				})
				.then(function (data) {
					if (data.message === "Password reset instructions have been sent to your email") {
						showMessage(
							forgotMsg,
							"Reset link sent! Please check your email inbox.",
							"success"
						);
						forgotForm.reset();
					} else {
						const msg =
							data.message ||
							"Could not send reset email. Please verify your address.";
						showMessage(forgotMsg, msg, "error");
					}
					setLoading(forgotBtn, "Send Reset Link", false);
				})
				.catch(function () {
					showMessage(forgotMsg, "Connection error. Please try again.", "error");
					setLoading(forgotBtn, "Send Reset Link", false);
				});
		});
	}

	/* ── Auto-focus ─────────────────────────────────────────────────────────── */

	if (emailInput) {
		emailInput.focus();
	}
})();
