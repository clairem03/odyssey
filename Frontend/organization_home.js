// organization_home.html — org leader dashboard
// Same data as before (/programs/mine + /registrations/), now shown as
// stat tiles and Upcoming/Past trip cards like the traveler My Trips page.
// Shared helpers (escapeHtml, formatDateRange, parseDate, tripBadge...) are in js/org_common.js

let orgTrips = [];
let activeTab = "upcoming";

document.addEventListener("DOMContentLoaded", () => {
    setupTabs();
    loadOrgPrograms();
});

async function loadOrgPrograms(){
     try{
        const response = await fetch("/programs/mine")
        const programs = await response.json();
        const reg_response = await fetch("/registrations/");
        const registrations = await reg_response.json();
        console.log(programs);
        console.log(registrations);

        const today = startOfToday();
        orgTrips = programs.map(program => {
            //to see how many people are are registered for program
            const r_count = registrations.filter(reg => reg.program_id === program.program_id).length;
            const end = parseDate(program.end_date || program.start_date);
            return { ...program, registered: r_count, isPast: !!end && end < today };
        });

        updateStats();
        updateTabCounts();
        renderTrips();

     }catch (error) {
        console.error("Error loading programs:", error);
        showEmpty("Couldn't load your trips", "Something went wrong reaching the server. Try refreshing the page.", false);
    }

}

function updateStats() {
    const upcoming = orgTrips.filter(t => !t.isPast && String(t.status).toLowerCase() !== "cancelled");
    const totalRegs = orgTrips.reduce((sum, t) => sum + t.registered, 0);
    const seats = upcoming.reduce((sum, t) => sum + (Number(t.max_participants) || 0), 0);
    const filled = upcoming.reduce((sum, t) => sum + t.registered, 0);
    const pct = seats > 0 ? Math.min(100, Math.round((filled / seats) * 100)) : 0;
    const openCount = upcoming.filter(t => tripBadge(t, t.registered).label === "Open").length;

    document.getElementById("stat-trips").textContent = upcoming.length;
    document.getElementById("stat-trips-sub").textContent = `${openCount} open for registration`;
    document.getElementById("stat-regs").textContent = totalRegs;
    document.getElementById("stat-fill").textContent = seats ? `${pct}%` : "–";
    document.getElementById("stat-fill-sub").textContent =
        seats ? `${filled} of ${seats} seats on upcoming trips` : "No upcoming seats yet";
    document.getElementById("stat-fill-bar").style.width = `${pct}%`;
}

function setupTabs() {
    document.querySelectorAll(".my-trips-tab").forEach(tab => {
        tab.addEventListener("click", () => {
            activeTab = tab.dataset.tab;
            document.querySelectorAll(".my-trips-tab").forEach(t => {
                const on = t === tab;
                t.classList.toggle("active", on);
                t.setAttribute("aria-selected", on);
            });
            renderTrips();
        });
    });
}

function updateTabCounts() {
    document.getElementById("count-upcoming").textContent = orgTrips.filter(t => !t.isPast).length || "";
    document.getElementById("count-past").textContent = orgTrips.filter(t => t.isPast).length || "";
}

function renderTrips() {
    const org_program_container = document.getElementById("org-trips");
    const showPast = activeTab === "past";

    const trips = orgTrips
        .filter(t => t.isPast === showPast)
        .sort((a, b) => {
            const diff = (parseDate(a.start_date) || 0) - (parseDate(b.start_date) || 0);
            return showPast ? -diff : diff;
        });

    org_program_container.innerHTML = "";

    if (trips.length === 0) {
        if (showPast) {
            showEmpty("No past trips yet", "Trips move here once their end date has passed.", false);
        } else {
            showEmpty("No upcoming trips", "Create a trip and it will show up here for travelers to find.", true);
        }
        return;
    }

    document.getElementById("org-trips-empty").hidden = true;
    trips.forEach(t => org_program_container.appendChild(buildCard(t)));
}

function buildCard(program) {
    const cap = Number(program.max_participants) || 0;
    const r_count = program.registered;
    const pct = cap ? Math.min(100, Math.round((r_count / cap) * 100)) : 0;
    const spotsLeft = Math.max(0, cap - r_count);
    const badge = tripBadge(program, r_count);
    const cost = formatCost(program.cost);
    const detailUrl = `trip_detail.html?id=${encodeURIComponent(program.program_id)}`;
    const rosterUrl = `trip_roster.html?id=${encodeURIComponent(program.program_id)}&name=${encodeURIComponent(program.program_name || "")}`;

    let spotsText = "";
    if (!program.isPast && cap) spotsText = spotsLeft === 0 ? "No spots left" : `${spotsLeft} ${spotsLeft === 1 ? "spot" : "spots"} left`;

    const card = document.createElement("article");
    card.className = `mt-card org-card${program.isPast ? " mt-card-past" : ""}`;
    card.innerHTML = `
        <a class="mt-card-media" href="${detailUrl}" aria-label="Manage ${escapeHtml(program.program_name)}">
            <img class="mt-card-img" src="${escapeHtml(tripImage(program))}" alt="">
            <span class="mt-badge ${badge.cls}">${badge.label}</span>
            <div class="mt-card-overlay">
                ${program.category ? `<span class="mt-location">${escapeHtml(program.category)}</span>` : ""}
                <h3 class="mt-card-title">${escapeHtml(program.program_name || "Untitled trip")}</h3>
                <p class="mt-card-meta">${formatDateRange(program.start_date, program.end_date)}${cost ? ` · ${cost}` : ""}</p>
            </div>
        </a>
        <div class="org-card-body">
            <div class="org-card-capacity">
                <strong>${r_count} / ${cap || "?"} registered</strong>
                <span>${spotsText}</span>
            </div>
            <div class="progress-track"><div class="progress-fill${pct >= 100 ? " progress-full" : ""}" style="width:${pct}%"></div></div>
            <div class="org-card-actions">
                <a class="btn" href="${rosterUrl}">View Roster</a>
                <a class="btn btn-primary" href="${detailUrl}">Edit</a>
            </div>
        </div>
    `;
    useFallbackOnError(card.querySelector("img"));
    return card;
}

function showEmpty(title, text, showButton) {
    document.getElementById("org-trips").innerHTML = "";
    document.getElementById("empty-title").textContent = title;
    document.getElementById("empty-text").textContent = text;
    document.getElementById("empty-btn").hidden = !showButton;
    document.getElementById("org-trips-empty").hidden = false;
}

// formatDateRange moved to js/org_common.js (now parses dates as local so they don't show a day early)