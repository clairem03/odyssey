//shared announcement data + permissions, used by the bell, my trips sidebar, and trip page


let announcementUser = null;   //from the JWT via /users/me: { id, email, role, organization_id }
let ledTripIds = [];           //program_ids the user is a trip leader for
let announcements = [];        //only the announcements this user is allowed to see

let announcementsReady = loadAnnouncementData();
//^^pages call `await announcementsReady` before rendering anything announcement related

async function loadAnnouncementData() {
    try {
        const meRes = await fetch("/users/me", { credentials: "include" });
        if (!meRes.ok) return; //not logged in
        announcementUser = (await meRes.json()).user;

                const [leadRes, annRes] = await Promise.all([
            fetch("/programs/leading", { credentials: "include" }),
            fetch("/programs/announcements/unread", { credentials: "include" })
        ]);

        const led = leadRes.ok ? await leadRes.json() : [];
        ledTripIds = led.map(p => Number(p.program_id));

        announcements = annRes.ok ? await annRes.json() : [];
        //^^backend only returns announcements for trips the user is registered for or leads

    } catch (err) {
        console.error("Error loading announcements:", err);
    }
}

//reload everything and tell the page to redraw (after posting or deleting)
async function refreshAnnouncements() {
    announcementsReady = loadAnnouncementData();
    await announcementsReady;
    document.dispatchEvent(new Event("announcements:updated"));
}

//can this user post/delete announcements for this trip (trip leaders of that trip only)
function canManageTrip(programId) {
    return ledTripIds.includes(Number(programId));
}

//announcements for one trip
function getTripAnnouncements(programId) {
    return announcements.filter(a => Number(a.program_id) === Number(programId));
}

function getUnreadCount() {
    return announcements.filter(a => !a.is_read).length;
}

//post a new announcement (saves it + emails the trip), then reload
async function postAnnouncement(programId, subject, message) {
    const res = await fetch(`/programs/${programId}/announce`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ subject, message })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) await refreshAnnouncements();
    return { ok: res.ok, data };
}

async function deleteAnnouncement(announcementId) {
    try {
        console.log("Deleting announcement:", announcementId);

        const res = await fetch(`/programs/announcements/${announcementId}`, {
            method: "DELETE",
            credentials: "include"
        });

        if (!res.ok) {
            const error = await res.text();
            console.error("Delete failed:", res.status, error);
            return false;
        }

        await refreshAnnouncements();
        return true;

    } catch (err) {
        console.error("Delete announcement error:", err);
        return false;
    }
}

async function markAnnouncementRead(announcementId) {
    const a = announcements.find(
        x => Number(x.announcement_id) === Number(announcementId)
    );

    if (!a || a.is_read) return;

    try {
        const res = await fetch(
            `/programs/announcements/${announcementId}/read`, {
                method: "POST",
                credentials: "include"
            }
        );

        if (!res.ok) {
            throw new Error("Failed to mark announcement as read");
        }

        a.is_read = true;
        document.dispatchEvent(new Event("announcements:updated"));

    } catch (err) {
        console.error("Error marking announcement read:", err);
    }
}

//marks every unread announcement for one trip as read (used by the trip page)
async function markTripAnnouncementsRead(programId) {
    const unread = getTripAnnouncements(programId).filter(a => !a.is_read);
    await Promise.all(unread.map(a => markAnnouncementRead(a.announcement_id)));
}

async function markAllAnnouncementsRead() {
    const unread = announcements.filter(a => !a.is_read);

    await Promise.all(
        unread.map(a => markAnnouncementRead(a.announcement_id))
    );
}

function formatAnnouncementDate(dateStr) {
    const d = new Date(dateStr);
    if (isNaN(d)) return "";
    return d.toLocaleString("default", { month: "short", day: "numeric" });
}

function escapeAnnouncementHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

//notification bell, added to the header automatically on any page that loads this file
document.addEventListener("DOMContentLoaded", async () => {
    await announcementsReady;
    if (!announcementUser) return; //not logged in
    if (announcementUser.role === "organization" || announcementUser.role === "admin") return;
    const header = document.querySelector(".app-header");
    const avatar = header?.querySelector(".profile-header") || header?.querySelector(".avatar");
    if (!header || !avatar) return;

    //bell + avatar share one spot on the right so the header grid stays 3 columns
    const right = document.createElement("div");
    right.className = "header-right";
    right.innerHTML = `
        <div class="notif">
            <button class="notif-btn" id="notif-btn" type="button" title="Announcements">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.7 21a2 2 0 0 1-3.4 0" />
                </svg>
                <span class="notif-count" id="notif-count"></span>
            </button>
            <div class="notif-dropdown" id="notif-dropdown">
                <div class="notif-head">
                    Announcements
                    <button class="notif-mark-all" id="notif-mark-all" type="button">Mark all read</button>
                </div>
                <div id="notif-list"></div>
            </div>
        </div>
    `;
    avatar.replaceWith(right);
    right.appendChild(avatar);

    const bell = document.getElementById("notif-btn");
    const dropdown = document.getElementById("notif-dropdown");

    renderBell();
    document.addEventListener("announcements:updated", renderBell);

    bell.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.toggle("open");
    });

    //close when clicking anywhere else
    document.addEventListener("click", (e) => {
        if (!dropdown.contains(e.target)) dropdown.classList.remove("open");
    });

    document.getElementById("notif-mark-all").addEventListener("click", (e) => {
        e.stopPropagation();
        markAllAnnouncementsRead();
    });

    //clicking an announcement marks it read, then opens the trip
    document.getElementById("notif-list").addEventListener("click", async (e) => {
        const item = e.target.closest(".notif-item");
        if (!item) return;
        e.preventDefault();
        await markAnnouncementRead(item.dataset.id);
        window.location.href = item.href;
    });
});

function renderBell() {
    const unread = getUnreadCount();
    document.getElementById("notif-count").textContent = unread > 0 ? unread : "";
    document.getElementById("notif-mark-all").style.display = unread > 0 ? "" : "none";

    const list = document.getElementById("notif-list");
    if (announcements.length === 0) {
        list.innerHTML = `<p class="notif-empty">No announcements yet.</p>`;
        return;
    }

    list.innerHTML = announcements.map(a => `
        <a class="notif-item ${a.is_read ? "" : "unread"}" data-id="${Number(a.announcement_id)}" href="trip_homepage.html?id=${Number(a.program_id)}">
            <strong>${escapeAnnouncementHtml(a.program_name)}</strong>
            <p><b>${escapeAnnouncementHtml(a.subject)}</b> · ${escapeAnnouncementHtml(a.message)}</p>
            <span>${formatAnnouncementDate(a.created_at)}</span>
        </a>
    `).join("");
}