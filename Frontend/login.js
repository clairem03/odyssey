// js for login/signup page
//
// Behaviors:
//  - Inline banner above the forms for success, error, and info messages
//  - Banner clears when switching between Login and Register tabs
//  - On successful login OR register: show success banner, then redirect after a short delay
//  - Register auto-logs the user in (backend already sets the JWT cookie on register;
//    frontend now stores user_id + role in localStorage and redirects)
//  - Visiting the page with ?logout=1 shows a "you've been logged out" info banner

// ---------- elements ----------
const loginTab          = document.getElementById("login-tab");
const registerTab       = document.getElementById("register-tab");
const register_container = document.getElementById("reg-container");
const login_container    = document.getElementById("log-container");
const register_btn       = document.getElementById("register-btn");
const login_btn          = document.getElementById("login-btn");
const banner             = document.getElementById("auth-banner");

const REDIRECT_DELAY_MS = 2000;


// ---------- banner helpers ----------
function showBanner(message, type) {
    // type: "success" | "error" | "info"
    banner.className = `auth-banner ${type}`;
    banner.innerHTML = `
        <span>${escapeHtml(message)}</span>
        <button class="banner-close" type="button" aria-label="Dismiss">×</button>
    `;
    banner.style.display = "block";
    banner.querySelector(".banner-close").addEventListener("click", clearBanner);
}

function clearBanner() {
    banner.style.display = "none";
    banner.textContent = "";
}

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}


// ---------- tab switching ----------
loginTab.onclick = () => {
    loginTab.classList.add("active");
    registerTab.classList.remove("active");
    register_container.style.display = "none";
    login_container.style.display = "block";
    clearBanner();
};

registerTab.onclick = () => {
    registerTab.classList.add("active");
    loginTab.classList.remove("active");
    register_container.style.display = "block";
    login_container.style.display = "none";
    clearBanner();
};


// ---------- on page load: handle ?logout=1 ----------
document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);

    // landing page "Create account" links use ?tab=register to open the signup form
    if (params.get("tab") === "register") {
        registerTab.click();
    }
    if (params.get("logout") === "1") {
        showBanner("You've been logged out.", "info");
        // clean the query param from the URL so a refresh doesn't reshow it
        history.replaceState({}, document.title, window.location.pathname);
    }
});


// ---------- register ----------
register_btn.addEventListener("click", async function () {
    clearBanner();

    const first_n    = document.getElementById("first-name").value.trim();
    const last_n     = document.getElementById("last-name").value.trim();
    const email_v    = document.getElementById("email").value.trim();
    const password_s = document.getElementById("password").value;

    // basic client-side validation
    if (!first_n || !last_n || !email_v || !password_s) {
        showBanner("Please fill in all fields.", "error");
        return;
    }
    if (!email_v.includes("@") || !email_v.includes(".")) {
        showBanner("Please enter a valid email address.", "error");
        return;
    }

    register_btn.disabled = true;
    register_btn.textContent = "Registering...";

    try {
        const response = await fetch("/users/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                first_name: first_n,
                last_name:  last_n,
                email:      email_v,
                password:   password_s
            })
        });

        const data = await response.json();

        if (!response.ok) {
            // backend returns { error: "..." } on failure
            const msg = data.error || "Registration failed. Please try again.";
            showBanner(msg, "error");
            register_btn.disabled = false;
            register_btn.textContent = "Register";
            return;
        }

        // Success — backend already set the JWT cookie. Auto-login on the frontend
        // by storing user info in localStorage, then redirect.
        // Expected response shape: { user: { id, email, role } }
        if (data.user && data.user.id) {
            localStorage.setItem("userId", data.user.id);
            localStorage.setItem("role",   data.user.role);
            if (data.user.organization_id) {
                localStorage.setItem("organizationId", data.user.organization_id);
            }
        }

        showBanner("Account created. Welcome to Odyssey!", "success");

        setTimeout(() => {
            const role = localStorage.getItem("role");
            if (role === "organization") {
                window.location.href = "/organization_home.html";
            } else if (role === "admin") {
                window.location.href = "/admin_home.html";
            } else {
                window.location.href = "/browse_trips.html";
            }
        }, REDIRECT_DELAY_MS);

    } catch (error) {
        console.error(error);
        showBanner("Could not reach the server. Please try again.", "error");
        register_btn.disabled = false;
        register_btn.textContent = "Register";
    }
});


// ---------- login ----------
login_btn.addEventListener("click", async function () {
    clearBanner();

    const email_l    = document.getElementById("email-l").value.trim();
    const password_l = document.getElementById("login-password").value;

    if (!email_l || !password_l) {
        showBanner("Please enter your email and password.", "error");
        return;
    }

    login_btn.disabled = true;
    login_btn.textContent = "Logging in...";

    try {
        const response = await fetch("/users/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email:    email_l,
                password: password_l
            })
        });

        const data = await response.json();

        if (!response.ok || data.error) {
            const msg = data.error || "Invalid email or password.";
            showBanner(msg, "error");
            login_btn.disabled = false;
            login_btn.textContent = "Log in";
            return;
        }

        // Success — store user info and redirect
        // Expected response shape: { user: { id, email, role, organization_id } }
        localStorage.setItem("userId", data.user.id);
        localStorage.setItem("role",   data.user.role);
        if (data.user.organization_id) {
            localStorage.setItem("organizationId", data.user.organization_id);
        }

        showBanner("Logged in successfully. Redirecting...", "success");

        setTimeout(() => {
            const role = localStorage.getItem("role");
            if (role === "organization") {
                window.location.href = "/organization_home.html";
            } else if (role === "admin") {
                window.location.href = "/admin_home.html";
            } else {
                window.location.href = "/browse_trips.html";
            }
        }, REDIRECT_DELAY_MS);

    } catch (error) {
        console.error(error);
        showBanner("Could not reach the server. Please try again.", "error");
        login_btn.disabled = false;
        login_btn.textContent = "Log in";
    }
});

document.addEventListener("keydown", (event) => {
    if (
        event.key === "Enter" &&
        !login_btn.disabled &&
        (event.target.id === "email-l" ||
         event.target.id === "login-password")
    ) {
        event.preventDefault();
        login_btn.click();
    }
});

// ---------- password visibility toggle ----------
let passwordVisible = false;
let isHovering = false;

const eyeIcon = document.getElementById("eye-icon");
const passwordInput = document.getElementById("login-password");

function updatePasswordVisibility() {
    const visible = passwordVisible || isHovering;

    passwordInput.type = visible ? "text" : "password";

    eyeIcon.classList.toggle("fa-eye", visible);
    eyeIcon.classList.toggle("fa-eye-slash", !visible);
}

// Toggle visibility on click
function togglePassword() {
    passwordVisible = !passwordVisible;
    updatePasswordVisibility();
}

// Temporarily show password on hover
eyeIcon.addEventListener("mouseenter", () => {
    isHovering = true;
    updatePasswordVisibility();
});

// Restore previous visibility when mouse leaves
eyeIcon.addEventListener("mouseleave", () => {
    isHovering = false;
    updatePasswordVisibility();
});