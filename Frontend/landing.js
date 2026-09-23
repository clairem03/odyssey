// js for the public landing page
//
// Every button on this page goes to login.html or login.html?tab=register.
// The only other thing this file does is load a read-only preview of up to
// 3 upcoming trips from /programs/. Cards are not clickable, so nobody can
// reach a trip page without logging in first.
// If the request fails (auth required, server down, no future trips),
// the section just stays hidden.

const PREVIEW_COUNT = 3;
const FALLBACK_IMG = "./images/loginbackground.jpeg";

document.addEventListener("DOMContentLoaded", loadUpcomingTrips);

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
    grid.innerHTML = "";

    programs.forEach(program => {
        const card = document.createElement("article");
        card.className = "trip-card-new landing-trip-card";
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