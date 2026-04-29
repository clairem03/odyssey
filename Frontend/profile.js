// profile javascript - loads user info + sensitive info,
// and saves both with one Save button.

const userId = localStorage.getItem("userId");
console.log("User ID:", userId);

const banner = document.getElementById("p-info-banner");
const REDIRECT_DELAY_MS = 1500;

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

// Hold onto the user's current role so PUT /users/:id doesn't NULL it out.
// The backend's updateUser overwrites all four columns (first_name, last_name,
// email, role) on every call — if we don't send role, it becomes NULL.
let currentRole = null;

document.addEventListener("DOMContentLoaded", () => {
    // Home link based on role (matches pattern used on other pages)
    const role = localStorage.getItem("role");
    const homeLink = document.getElementById("home-link");
    if (homeLink) {
        homeLink.href = role === "admin" ? "organization_home.html" : "home_traveler.html";
    }

    if (!userId) {
        showStatus("Not logged in. Please log in again.", true);
        return;
    }

    loadProfile();

    document.getElementById("save-profile-btn")
            .addEventListener("click", saveProfile);
});

async function loadProfile() {
    try {
        // Fetch basic user info and sensitive info in parallel.
        // Both endpoints require auth (JWT cookie), so credentials must be included.
        const [userRes, sensitiveRes] = await Promise.all([
            fetch(`/users/${userId}`,           { credentials: "include" }),
            fetch(`/users/${userId}/sensitive`, { credentials: "include" })
        ]);

        if (!userRes.ok) {
            showStatus("Could not load your profile.", true);
            return;
        }

        const profile = await userRes.json();
        // Sensitive may legitimately not exist yet for a new user — tolerate that.
        const sensitive = sensitiveRes.ok ? await sensitiveRes.json() : {};

        currentRole = profile.role || "participant";

        // Sidebar
        const fullName = `${profile.first_name || ""} ${profile.last_name || ""}`.trim();
        document.getElementById("sidebar-name").textContent = fullName || "—";
        document.getElementById("sidebar-email").textContent = profile.email || "";

        // Personal info inputs
        setValue("first-name", profile.first_name);
        setValue("last-name",  profile.last_name);
        setValue("email",      profile.email);

        // Default trip preferences (sensitive info)
        setValue("dietary",  sensitive.dietary_restrictions);
        setValue("medical",  sensitive.medical_information);
        setValue("ec-name",  sensitive.emergencycontact_name);
        setValue("ec-phone", sensitive.emergencycontact_phonenumber);

    } catch (err) {
        console.error(err);
        showStatus("Could not reach the server.", true);
    }
}

async function saveProfile() {
    const saveBtn = document.getElementById("save-profile-btn");

    // Read values
    const first_name = getValue("first-name").trim();
    const last_name  = getValue("last-name").trim();
    const email      = getValue("email").trim();

    const dietary  = getValue("dietary");
    const medical  = getValue("medical");
    const ec_name  = getValue("ec-name");
    const ec_phone = getValue("ec-phone");

    // Basic validation
    if (!first_name || !last_name || !email) {
        showStatus("First name, last name, and email are required.", true);
        return;
    }
    if (!email.includes("@") || !email.includes(".")) {
        showStatus("Please enter a valid email address.", true);
        return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    try {
        // Fire both PUTs in parallel
        const [userRes, sensitiveRes] = await Promise.all([
            fetch(`/users/${userId}`, {
                method: "PUT",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    first_name,
                    last_name,
                    email,
                    role: currentRole  // include existing role so backend doesn't NULL it
                })
            }),
            fetch(`/users/${userId}/sensitive`, {
                method: "PUT",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    dietary_restrictions:        dietary,
                    medical_information:         medical,
                    emergencycontact_name:       ec_name,
                    emergencycontact_phonenumber: ec_phone
                })
            })
        ]);

        const userOk      = userRes.ok;
        const sensitiveOk = sensitiveRes.ok;

        if (userOk && sensitiveOk) {
            // Update sidebar to reflect any name/email change
            document.getElementById("sidebar-name").textContent  = `${first_name} ${last_name}`;
            document.getElementById("sidebar-email").textContent = email;
            showStatus("Profile saved successfully.", false);
        } else if (userOk && !sensitiveOk) {
            showStatus("Personal info saved, but trip preferences failed to save.", true);
        } else if (!userOk && sensitiveOk) {
            showStatus("Trip preferences saved, but personal info failed to save.", true);
        } else {
            showStatus("Failed to save profile changes.", true);
        }

    } catch (err) {
        console.error(err);
        showStatus("Could not reach the server.", true);
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Changes";
    }
}

// ---- helpers ----

function setValue(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val == null ? "" : val;
}

function getValue(id) {
    const el = document.getElementById(id);
    return el ? el.value : "";
}

function showStatus(msg, isError) {
    const el = document.getElementById("save-status");
    if (!el) return;
    el.textContent = msg;
    el.style.color = isError ? "#b23b3b" : "#2e7d32";
    if (!isError) {
        setTimeout(() => { el.textContent = ""; }, 3500);
    }
}