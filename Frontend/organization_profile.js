// organization profile javascript - org leader version of profile.js
// Loads basic user info + organization info, plus dashboard "at a glance" stats.
// Different from profile.js: no trip-participant preferences (dietary/medical/
// emergency contact); instead loads role-specific organization info.

const userId = localStorage.getItem("userId");
console.log("User ID:", userId);

// Hold the user's current role so PUT /users/:id doesn't NULL it out
// (same gotcha as profile.js - backend overwrites all four columns).
let currentRole = null;

document.addEventListener("DOMContentLoaded", async () => {
    // If a non-admin somehow lands here, send them to the regular profile page
    // const role = localStorage.getItem("role");
    // if (role !== "admin") {
    //     window.location.href = "profile.html";
    //     return;
    // }
    await checkOrg();
    if (!userId) {
        showStatus("Not logged in. Please log in again.", true);
        return;
    }

    loadUserAvatar();
    loadProfile();
    loadDashboardStats();
    loadLogoutButton();

    document.getElementById("save-profile-btn")
            .addEventListener("click", saveProfile);
});

async function loadUserAvatar() {
    try {
        const response = await fetch("/users/"+String(userId), {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Could not get logged-in user");
        }

        const user = await response.json();
        console.log("user data:", user);

        const initials =
            user.first_name.charAt(0).toUpperCase() +
            user.last_name.charAt(0).toUpperCase();

        document.getElementById("profile-avatar").textContent = initials;
        document.getElementById("profile-initials").textContent=initials;

    } catch (error) {
        console.error("Error loading user:", error);
    }
}

async function loadProfile() {
    try {
        // Fetch basic user info and org info in parallel.
        // /users/:id/organization is a NEW endpoint - tolerates 404 for now
        // so a leader without org info filled in yet still sees the form.
        const [userRes, orgRes] = await Promise.all([
            fetch(`/users/${userId}`,              { credentials: "include" }),
            fetch(`/users/${userId}/organization`, { credentials: "include" })
        ]);

        if (!userRes.ok) {
            showStatus("Could not load your profile.", true);
            return;
        }

        const profile = await userRes.json();
        const orgInfo = orgRes.ok ? await orgRes.json() : {};

        currentRole = profile.role || "organizer";

        // Sidebar
        const fullName = `${profile.first_name || ""} ${profile.last_name || ""}`.trim();
        document.getElementById("sidebar-name").textContent  = fullName || "—";
        document.getElementById("sidebar-email").textContent = profile.email || "";

        // Personal info inputs
        setValue("first-name", profile.first_name);
        setValue("last-name",  profile.last_name);
        setValue("email",      profile.email);
        setValue("staff-id",   profile.user_id);

        // Org info inputs
        setValue("org-title",      orgInfo.title);
        setValue("org-department", orgInfo.department);
        setValue("org-phone",      orgInfo.office_phone);
        setValue("org-location",   orgInfo.office_location);

    } catch (err) {
        console.error(err);
        showStatus("Could not reach the server.", true);
    }
}

async function loadDashboardStats() {
    // Pulls programs + registrations to populate the "at a glance" boxes.
    // Doesn't block the rest of the page if it fails - just leaves dashes.
    try {
        const [progRes, regRes] = await Promise.all([
            fetch(`/programs/`,      { credentials: "include" }),
            fetch(`/registrations/`, { credentials: "include" })
        ]);

        if (!progRes.ok || !regRes.ok) return;

        const programs      = await progRes.json();
        const registrations = await regRes.json();

        const today = new Date();
        const activeTrips = programs.filter(p => new Date(p.end_date) >= today);

        document.getElementById("stat-trips-created").textContent =
            `${programs.length} ${programs.length === 1 ? "trip" : "trips"}`;
        document.getElementById("stat-active-trips").textContent =
            `${activeTrips.length} active`;
        document.getElementById("stat-total-regs").textContent =
            `${registrations.length} ${registrations.length === 1 ? "person" : "people"}`;

    } catch (err) {
        console.error("Stats load failed:", err);
    }
}

async function saveProfile() {
    const saveBtn = document.getElementById("save-profile-btn");

    // Read values
    const first_name = getValue("first-name").trim();
    const last_name  = getValue("last-name").trim();
    const email      = getValue("email").trim();

    const title           = getValue("org-title");
    const department      = getValue("org-department");
    const office_phone    = getValue("org-phone");
    const office_location = getValue("org-location");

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
        const [userRes, orgRes] = await Promise.all([
            fetch(`/users/${userId}`, {
                method: "PUT",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    first_name,
                    last_name,
                    email,
                    role: currentRole  // preserve admin role - backend overwrites all cols
                })
            }),
            fetch(`/users/${userId}/organization`, {
                method: "PUT",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title,
                    department,
                    office_phone,
                    office_location
                })
            })
        ]);

        const userOk = userRes.ok;
        const orgOk  = orgRes.ok;

        if (userOk && orgOk) {
            // Update sidebar to reflect any name/email change
            document.getElementById("sidebar-name").textContent  = `${first_name} ${last_name}`;
            document.getElementById("sidebar-email").textContent = email;
            showStatus("Profile saved successfully.", false);
        } else if (userOk && !orgOk) {
            showStatus("Personal info saved, but organization info failed to save.", true);
        } else if (!userOk && orgOk) {
            showStatus("Organization info saved, but personal info failed to save.", true);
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

function loadLogoutButton() {
    const logoutBtn        = document.getElementById("logout-btn");
    const confirmLogout    = document.getElementById("confirm-logout-account");
    const confirmLogoutYes = document.getElementById("confirm-logout-yes");
    const confirmLogoutNo  = document.getElementById("confirm-logout-no");

    logoutBtn.addEventListener("click", () => {
        logoutBtn.style.display  = "none";
        confirmLogout.style.display = "inline";
    });

    confirmLogoutNo.addEventListener("click", () => {
        logoutBtn.style.display  = "inline";
        confirmLogout.style.display = "none";
    });

    confirmLogoutYes.addEventListener("click", async () => {
        try {
            const res  = await fetch("/users/logout", { method: "POST" });
            const data = await res.json();
            if (data.message === "Logged out") {
                window.location.href = "./login.html";
            } else {
                alert("Trouble logging out.");
            }
        } catch (err) {
            alert(err);
            console.error(err);
        }
    });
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
