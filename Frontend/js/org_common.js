// Shared helpers for the org leader pages
// (organization_home, create_trip, trip_detail, trip_roster)
// Load after auth.js and before the page's own script.

const FALLBACK_TRIP_IMAGE = "images/loginbackground.jpeg";

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Parse "YYYY-MM-DD" or an ISO string as a local date.
// new Date("2026-11-07") is read as UTC and can land on the previous day in Iowa.
function parseDate(value) {
    if (!value) return null;
    const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const d = new Date(value);
    return isNaN(d) ? null : d;
}

function startOfToday() {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate());
}

function toDateInputValue(value) {
    const d = parseDate(value);
    if (!d) return "";
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${mm}-${dd}`;
}

function formatDateRange(startDate, endDate) {
    const start = parseDate(startDate);
    const end = parseDate(endDate) || start;
    if (!start) return "Dates TBD";

    const sMonth = start.toLocaleString("default", { month: "short" });
    const eMonth = end.toLocaleString("default", { month: "short" });
    const year = end.getFullYear();

    if (start.getTime() === end.getTime()) return `${sMonth} ${start.getDate()}, ${year}`;
    if (sMonth === eMonth && start.getFullYear() === end.getFullYear()) {
        return `${sMonth} ${start.getDate()}–${end.getDate()}, ${year}`;
    }
    return `${sMonth} ${start.getDate()} – ${eMonth} ${end.getDate()}, ${year}`;
}

function formatCost(cost) {
    const n = Number(cost);
    if (cost === "" || cost == null || isNaN(n)) return "";
    if (n === 0) return "Free";
    return `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
}

function initials(first, last) {
    return `${(first || "").charAt(0)}${(last || "").charAt(0)}`.toUpperCase() || "?";
}

// Badge label + class for a trip, based on status, capacity, and dates
function tripBadge(program, registered = 0) {
    const status = String(program.status || "open").toLowerCase();
    const cap = Number(program.max_participants) || 0;
    const end = parseDate(program.end_date || program.start_date);

    if (status === "cancelled") return { label: "Cancelled", cls: "mt-badge-cancelled" };
    if (end && end < startOfToday()) return { label: "Completed", cls: "mt-badge-past" };
    if (status === "closed") return { label: "Closed", cls: "mt-badge-closed" };
    if (cap > 0 && registered >= cap) return { label: "Full", cls: "mt-badge-full" };
    return { label: "Open", cls: "mt-badge-upcoming" };
}

function tripImage(program) {
    return program.image_url && program.image_url.trim() ? program.image_url : FALLBACK_TRIP_IMAGE;
}

// Swap broken image URLs for the default photo
function useFallbackOnError(img) {
    img.addEventListener("error", () => {
        if (!img.src.endsWith(FALLBACK_TRIP_IMAGE)) img.src = FALLBACK_TRIP_IMAGE;
    });
}

// Header avatar: show the logged-in user's initials instead of a placeholder
async function fillHeaderAvatar() {
    const avatar = document.querySelector(".org-header .avatar");
    if (!avatar) return;
    try {
        const res = await fetch("/users/me", { credentials: "include" });
        if (!res.ok) return;
        const data = await res.json();
        const user = (data && data.user) || data || {};
        let text = initials(user.first_name, user.last_name);
        if (text === "?") text = (user.email || user.username || "").charAt(0).toUpperCase();
        if (text) avatar.textContent = text;
        const name = [user.first_name, user.last_name].filter(Boolean).join(" ");
        if (name) avatar.title = `${name} · Profile`;
    } catch (err) {
        console.error("Couldn't load user for header avatar:", err);
    }
}
document.addEventListener("DOMContentLoaded", fillHeaderAvatar);

// Profile side menu: move the highlight to whichever section link was clicked
document.addEventListener("DOMContentLoaded", () => {
    const links = document.querySelectorAll(".profile-menu .tab-link");
    links.forEach(link => link.addEventListener("click", () => {
        links.forEach(l => l.classList.toggle("active", l === link));
    }));
});