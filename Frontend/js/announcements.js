//shared announcement data + permissions, used by the bell, my trips sidebar, and trip page


let announcementUser = null;   //from the JWT via /users/me: { id, email, role, organization_id }
let registeredTripIds = [];    //program_ids the user is registered for
let ledTripIds = [];           //program_ids the user is a trip leader for
let announcements = [];        //only the announcements this user is allowed to see

const announcementsReady = loadAnnouncementData();
//^^pages call `await announcementsReady` before rendering anything announcement related

async function loadAnnouncementData() {
    try {
        const meRes = await fetch("/users/me", { credentials: "include" });
        if (!meRes.ok) return; //not logged in
        announcementUser = (await meRes.json()).user;

        const regRes = await fetch(`/registrations?user_id=${announcementUser.id}`, { credentials: "include" });
        const regs = regRes.ok ? await regRes.json() : [];
        registeredTripIds = regs
            .filter(r => r.status === "active")
            .map(r => Number(r.program_id));

        // TODO: replace with GET /users/me/led-programs once backend adds it
        // (GET /programs/:id/leaders is org-only, so a traveller can't check it themselves)
        ledTripIds = [1];

        // TODO: replace with GET /announcements (backend should only return trips this user is on or leads)
        // change these program_ids to trips your test account is registered for or nothing will show
        const allAnnouncements = [
            { announcement_id: 1, program_id: 1, program_name: "Boundary Waters Canoe Expedition", message: "Blah blah blah blah blah", created_at: "2026-10-01T15:00:00Z" },
            { announcement_id: 2, program_id: 2, program_name: "Ice Climbing Weekend", message: "Blah blah blah blah blah blah blah", created_at: "2026-09-29T15:00:00Z" },
            { announcement_id: 3, program_id: 3, program_name: "Winter Survival Skills", message: "Blah blah blah", created_at: "2026-09-25T15:00:00Z" }
        ];

        announcements = allAnnouncements.filter(a => canViewTrip(a.program_id));
    } catch (err) {
        console.error("Error loading announcements:", err);
    }
}

//can this user see announcements for this trip
function canViewTrip(programId) {
    const id = Number(programId);
    return registeredTripIds.includes(id) || ledTripIds.includes(id);
}

//can this user post/delete announcements for this trip (trip leaders of that trip only)
function canManageTrip(programId) {
    return ledTripIds.includes(Number(programId));
}

//announcements for one trip, empty if the user isn't on it
function getTripAnnouncements(programId) {
    if (!canViewTrip(programId)) return [];
    return announcements.filter(a => Number(a.program_id) === Number(programId));
}

function formatAnnouncementDate(dateStr) {
    const d = new Date(dateStr);
    if (isNaN(d)) return "";
    return d.toLocaleString("default", { month: "short", day: "numeric" });
}

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

//notification bell, only runs on pages that have one
document.addEventListener("DOMContentLoaded", async () => {
    const bell = document.getElementById("notif-btn");
    if (!bell) return;

    const dropdown = document.getElementById("notif-dropdown");

    await announcementsReady;

    if (announcements.length > 0) {
        document.getElementById("notif-count").textContent = announcements.length;
    }

    document.getElementById("notif-list").innerHTML = announcements.map(a => `
        <a class="notif-item" href="trip_homepage.html?id=${Number(a.program_id)}">
            <strong>${escapeHtml(a.program_name)}</strong>
            <p>${escapeHtml(a.message)}</p>
            <span>${formatAnnouncementDate(a.created_at)}</span>
        </a>
    `).join("");

    bell.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.toggle("open");
    });

    //close when clicking anywhere else
    document.addEventListener("click", (e) => {
        if (!dropdown.contains(e.target)) dropdown.classList.remove("open");
    });
});