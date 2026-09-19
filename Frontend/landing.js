// js for the public landing page
//
// Behaviors:
//  - If a session already exists (userId in localStorage), swap the
//    "Log in / Create account" buttons for a "Go to my home" button
//  - Load a preview of up to 3 upcoming trips from /programs/
//  - If that request fails (auth required, server down, no trips),
//    the section just stays hidden. Nothing else on the page depends on it.

const PREVIEW_COUNT = 3;
const FALLBACK_IMG = "./images/loginbackground.jpeg";

document.addEventListener("DOMContentLoaded", () => {
    setupSessionButtons();
    loadUpcomingTrips();
});


// ---------- session-aware buttons ----------
function homeForRole(role) {
    // same routing as login.js
    if (role === "organization") return "/organization_home.html";
    if (role === "admin") return "/admin_home.html";
    return "/home_traveler.html";
}

function setupSessionButtons() {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    const home = homeForRole(localStorage.getItem("role"));
    document.querySelectorAll(".js-home-link").forEach(a => { a.href = home; });

    document.getElementById("actions-guest").hidden = true;
    document.getElementById("actions-user").hidden = false;
    document.getElementById("hero-guest").hidden = true;
    document.getElementById("hero-user").hidden = false;

    const trailCta = document.getElementById("trail-cta");
    trailCta.textContent = "Browse trips";
    trailCta.href = "browse_trips.html";

    document.getElementById("upcoming-sub").textContent = "Open a trip to see details and register.";
    document.getElementById("upcoming-all").href = "browse_trips.html";
}


// ---------- upcoming trips preview ----------
async function loadUpcomingTrips() {
    try {
        const res = await fetch("/programs/");
        if (!res.ok) return;

        const programs = await res.json();
        if (!Array.isArray(programs)) return;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const upcoming = programs
            .filter(p => p.start_date && new Date(p.start_date) >= today)
            .sort((a, b) => new Date(a.start_date) - new Date(b.start_date))
            .slice(0, PREVIEW_COUNT);

        if (upcoming.length === 0) return;

        renderTrips(upcoming);
        document.getElementById("upcoming").hidden = false;
    } catch (error) {
        // endpoint missing, needs auth, or returned non-JSON. Leave the section hidden.
        console.warn("Upcoming trips preview unavailable:", error);
    }
}

function renderTrips(programs) {
    const grid = document.getElementById("upcoming-grid");
    const loggedIn = !!localStorage.getItem("userId");
    grid.innerHTML = "";

    programs.forEach(program => {
        const link = loggedIn
            ? `trip_homepage_register.html?id=${encodeURIComponent(program.program_id)}`
            : "login.html?tab=register";

        const card = document.createElement("a");
        card.className = "trip-card-new landing-trip-card";
        card.href = link;
        card.innerHTML = `
            <div class="trip-img-wrap">
                <img class="trip-img" src="${escapeHtml(program.image_url || FALLBACK_IMG)}" alt="" />
            </div>
            <div class="trip-card-body">
                <h3 class="trip-card-name">${escapeHtml(program.program_name)}</h3>
                <div class="trip-card-row">
                    <span class="trip-card-registered">${formatDates(program.start_date, program.end_date)}</span>
                    <span class="trip-card-price">${formatCost(program.cost)}</span>
                </div>
            </div>
        `;

        // broken or missing image falls back to the site photo
        const img = card.querySelector("img");
        img.addEventListener("error", () => {
            if (!img.src.endsWith("loginbackground.jpeg")) img.src = FALLBACK_IMG;
        }, { once: true });

        grid.appendChild(card);
    });
}


// ---------- helpers ----------
function formatDates(start, end) {
    const opts = { month: "short", day: "numeric" };
    const s = new Date(start);
    if (isNaN(s)) return "";
    const e = new Date(end);
    if (!end || isNaN(e) || e.toDateString() === s.toDateString()) {
        return s.toLocaleDateString("en-US", opts);
    }
    return `${s.toLocaleDateString("en-US", opts)} to ${e.toLocaleDateString("en-US", opts)}`;
}

function formatCost(cost) {
    const n = Number(cost);
    if (cost === null || cost === undefined || isNaN(n)) return "";
    return n === 0 ? "Free" : `$${n}`;
}

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}