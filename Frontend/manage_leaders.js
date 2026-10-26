// manage_leaders.js
// Frontend page for org leaders to manage their pool of trip leaders.
// Backend is NOT yet wired — uses mock data with TODO markers showing
// where real fetch calls should go once the backend supports:
//   - trip_leaders / program_leaders endpoints
//   - trip-leader-invitations endpoints
//   - GET /programs filtered by org leader (owner_id)


// ============================================================
// MOCK DATA  (replace with real fetches when backend is ready)
// ============================================================

// TODO: Replace with GET /trip-leaders?org_id=X  (or similar)
// Each leader has: id, first_name, last_name, email,
//                  trips_led_count, current_trips (array of program_ids),
//                  date_added
let mockLeaders = [
    {
        id: 1,
        first_name: "Sarah",
        last_name: "Chen",
        email: "schen@iastate.edu",
        trips_led_count: 8,
        current_trips: [1, 3],
        date_added: "2025-09-15"
    },
    {
        id: 2,
        first_name: "Marcus",
        last_name: "Webb",
        email: "mwebb@iastate.edu",
        trips_led_count: 12,
        current_trips: [2],
        date_added: "2024-08-20"
    },
    {
        id: 3,
        first_name: "Priya",
        last_name: "Patel",
        email: "ppatel@iastate.edu",
        trips_led_count: 4,
        current_trips: [],
        date_added: "2025-11-02"
    },
    {
        id: 4,
        first_name: "James",
        last_name: "O'Brien",
        email: "jobrien@iastate.edu",
        trips_led_count: 15,
        current_trips: [1],
        date_added: "2023-05-10"
    }
];

// TODO: Replace with GET /trip-leader-invitations?org_id=X
let mockInvitations = [
    { id: 101, email: "tjohnson@iastate.edu", first_name: "Taylor", last_name: "Johnson", invited_date: "2026-04-20" },
    { id: 102, email: "rgarcia@iastate.edu", first_name: "",        last_name: "",        invited_date: "2026-04-18" }
];

// TODO: Replace with GET /programs?owner_id=<currentOrgLeaderId>
//       (depends on owner_id column being added to programs table)
const mockTrips = [
    { program_id: 1, program_name: "Cascade Peak Hike",   start_date: "2026-05-16", end_date: "2026-05-18" },
    { program_id: 2, program_name: "River Kayak Weekend", start_date: "2026-05-24", end_date: "2026-05-25" },
    { program_id: 3, program_name: "Forest Basecamp",     start_date: "2026-06-07", end_date: "2026-06-09" },
    { program_id: 4, program_name: "Desert Star Camping", start_date: "2026-06-14", end_date: "2026-06-16" }
];


// ============================================================
// STATE
// ============================================================
let currentLeaderForModal = null;
let searchFilter = "";


// ============================================================
// INIT
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
    renderAll();
    wireEvents();
});

function renderAll() {
    renderStats();
    renderLeaders();
    renderPending();
}

function wireEvents() {
    document.getElementById("invite-btn").addEventListener("click", handleInvite);

    document.getElementById("leader-search").addEventListener("input", (e) => {
        searchFilter = e.target.value.toLowerCase();
        renderLeaders();
    });

    document.getElementById("modal-cancel").addEventListener("click", closeModal);

    // close modal when clicking the backdrop (not the box itself)
    document.getElementById("assign-modal").addEventListener("click", (e) => {
        if (e.target.id === "assign-modal") closeModal();
    });

    // also close on Escape
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeModal();
    });
}


// ============================================================
// STATS
// ============================================================
function renderStats() {
    document.getElementById("stat-active-leaders-count").textContent = mockLeaders.length;
    document.getElementById("stat-pending-count").textContent = mockInvitations.length;
    document.getElementById("stat-active-leaders").textContent =
        `${mockLeaders.length} in your roster`;

    document.getElementById("stat-pending").textContent =
        `${mockInvitations.length} awaiting response`;

    const totalAssignments = mockLeaders.reduce(
        (sum, l) => sum + l.current_trips.length,
        0
    );
    document.getElementById("stat-assignments-count").textContent = totalAssignments;
    document.getElementById("stat-assignments").textContent =
        `${totalAssignments} leader–trip pairings`;
}


// ============================================================
// LEADER BANK
// ============================================================
function renderLeaders() {
    const list = document.getElementById("leader-list");

    const filtered = mockLeaders.filter(l => {
        if (!searchFilter) return true;
        const haystack = `${l.first_name} ${l.last_name} ${l.email}`.toLowerCase();
        return haystack.includes(searchFilter);
    });

    if (filtered.length === 0) {
        list.innerHTML = `
            <p class="empty-state">
                ${mockLeaders.length === 0
                    ? "No leaders in your roster yet. Invite one above to get started."
                    : "No leaders match your search."}
            </p>
        `;
        return;
    }

    list.innerHTML = filtered.map(leader => {
        const tripPills = leader.current_trips.length === 0
            ? `<span class="leader-trips-none">Not currently assigned to any trips</span>`
            : leader.current_trips.map(tid => {
                const trip = mockTrips.find(t => t.program_id === tid);
                return trip
                    ? `<span class="trip-chip">${escapeHtml(trip.program_name)}</span>`
                    : "";
            }).join("");

        return `
            <div class="leader-row" data-leader-id="${leader.id}">
                <div class="person-avatar">${escapeHtml(initials(leader.first_name, leader.last_name))}</div>
                <div class="leader-info">
                    <div class="leader-name">${escapeHtml(leader.first_name)} ${escapeHtml(leader.last_name)}</div>
                    <div class="leader-email">${escapeHtml(leader.email)} · ${leader.trips_led_count} trips led all-time</div>
                    <div class="leader-trips">${tripPills}</div>
                </div>
                <div class="leader-actions">
                    <button class="btn btn-primary btn-sm" data-action="assign" data-leader-id="${leader.id}" type="button">
                        Assign to trip
                    </button>
                    <button class="btn-danger btn-sm" data-action="remove" data-leader-id="${leader.id}" type="button">
                        Remove
                    </button>
                </div>
            </div>
        `;
    }).join("");

    // wire row buttons
    list.querySelectorAll("button[data-action]").forEach(btn => {
        btn.addEventListener("click", () => {
            const id = Number(btn.dataset.leaderId);
            if (btn.dataset.action === "assign") openAssignModal(id);
            if (btn.dataset.action === "remove") removeLeader(id);
        });
    });
}


// ============================================================
// INVITE
// ============================================================
function handleInvite() {
    const first  = document.getElementById("invite-first").value.trim();
    const last   = document.getElementById("invite-last").value.trim();
    const email  = document.getElementById("invite-email").value.trim();
    const status = document.getElementById("invite-status");

    // validation
    if (!email) {
        showStatus(status, "Email is required.", true);
        return;
    }
    if (!email.includes("@") || !email.includes(".")) {
        showStatus(status, "Please enter a valid email.", true);
        return;
    }
    if (mockLeaders.some(l => l.email.toLowerCase() === email.toLowerCase())) {
        showStatus(status, "That email is already a leader in your roster.", true);
        return;
    }
    if (mockInvitations.some(i => i.email.toLowerCase() === email.toLowerCase())) {
        showStatus(status, "That email already has a pending invitation.", true);
        return;
    }

    // TODO: Replace with POST /trip-leader-invitations
    //   body: { email, first_name, last_name, org_id }
    //   on success, push the response (the created invitation) into mockInvitations
    mockInvitations.push({
        id: Date.now(),
        email,
        first_name: first,
        last_name: last,
        invited_date: new Date().toISOString().slice(0, 10)
    });

    document.getElementById("invite-first").value = "";
    document.getElementById("invite-last").value  = "";
    document.getElementById("invite-email").value = "";
    showStatus(status, `Invitation sent to ${email}.`, false);

    renderAll();
}


// ============================================================
// PENDING INVITATIONS
// ============================================================
function renderPending() {
    const list = document.getElementById("pending-list");

    if (mockInvitations.length === 0) {
        list.innerHTML = `<p class="empty-state">No pending invitations.</p>`;
        return;
    }

    list.innerHTML = mockInvitations.map(inv => {
        const displayName = (inv.first_name || inv.last_name)
            ? `${escapeHtml(inv.first_name || "")} ${escapeHtml(inv.last_name || "")}`.trim()
            : "(no name provided)";
        return `
            <div class="pending-row">
                <div class="person-info">
                    <p class="person-name">${escapeHtml(inv.email)}</p>
                    <p class="person-meta">${displayName} · invited ${formatDate(inv.invited_date)}</p>
                </div>
                <div class="leader-actions">
                    <button class="btn btn-sm" data-resend-id="${inv.id}" type="button">Resend</button>
                    <button class="btn-danger btn-sm" data-cancel-id="${inv.id}" type="button">Cancel</button>
                </div>
            </div>
        `;
    }).join("");

    list.querySelectorAll("button[data-resend-id]").forEach(btn => {
        btn.addEventListener("click", () => resendInvite(Number(btn.dataset.resendId)));
    });
    list.querySelectorAll("button[data-cancel-id]").forEach(btn => {
        btn.addEventListener("click", () => cancelInvite(Number(btn.dataset.cancelId)));
    });
}

function resendInvite(id) {
    // TODO: POST /trip-leader-invitations/:id/resend
    const inv = mockInvitations.find(i => i.id === id);
    if (inv) alert(`Invitation re-sent to ${inv.email}.`);
}

function cancelInvite(id) {
    // TODO: DELETE /trip-leader-invitations/:id
    if (!confirm("Cancel this invitation?")) return;
    mockInvitations = mockInvitations.filter(i => i.id !== id);
    renderAll();
}


// ============================================================
// ASSIGN-TO-TRIP MODAL
// ============================================================
function openAssignModal(leaderId) {
    const leader = mockLeaders.find(l => l.id === leaderId);
    if (!leader) return;

    currentLeaderForModal = leader;

    document.getElementById("modal-title").textContent =
        `Assign ${leader.first_name} ${leader.last_name} to a Trip`;
    document.getElementById("modal-subtitle").textContent =
        `Click a trip to toggle this leader's assignment. A trip can have multiple leaders.`;

    renderModalTripList();
    document.getElementById("assign-modal").classList.add("active");
}

function renderModalTripList() {
    const list = document.getElementById("modal-trip-list");
    if (!currentLeaderForModal) return;

    if (mockTrips.length === 0) {
        list.innerHTML = `<p class="empty-state">No trips available to assign.</p>`;
        return;
    }

    list.innerHTML = mockTrips.map(trip => {
        const isAssigned = currentLeaderForModal.current_trips.includes(trip.program_id);
        return `
            <div class="modal-trip-option ${isAssigned ? "assigned" : ""}" data-trip-id="${trip.program_id}">
                <div>
                    <strong>${escapeHtml(trip.program_name)}</strong>
                    <p class="person-meta">${formatDate(trip.start_date)} – ${formatDate(trip.end_date)}</p>
                </div>
                <span class="assign-state">${isAssigned ? "✓ Assigned" : "Assign"}</span>
            </div>
        `;
    }).join("");

    list.querySelectorAll(".modal-trip-option").forEach(el => {
        el.addEventListener("click", () => toggleAssignment(Number(el.dataset.tripId)));
    });
}

function toggleAssignment(tripId) {
    if (!currentLeaderForModal) return;

    const isAssigned = currentLeaderForModal.current_trips.includes(tripId);

    if (isAssigned) {
        // TODO: DELETE /program-leaders   body: { user_id: leader.id, program_id: tripId }
        currentLeaderForModal.current_trips =
            currentLeaderForModal.current_trips.filter(t => t !== tripId);
    } else {
        // TODO: POST /program-leaders     body: { user_id: leader.id, program_id: tripId }
        currentLeaderForModal.current_trips.push(tripId);
    }

    renderModalTripList();
    renderStats();
    renderLeaders(); // refresh the bank pills behind the modal
}

function closeModal() {
    document.getElementById("assign-modal").classList.remove("active");
    currentLeaderForModal = null;
}


// ============================================================
// REMOVE LEADER FROM ORG
// ============================================================
function removeLeader(leaderId) {
    const leader = mockLeaders.find(l => l.id === leaderId);
    if (!leader) return;

    const msg = leader.current_trips.length > 0
        ? `Remove ${leader.first_name} ${leader.last_name} from your organization? They are currently assigned to ${leader.current_trips.length} trip(s) — those assignments will also be removed.`
        : `Remove ${leader.first_name} ${leader.last_name} from your organization?`;

    if (!confirm(msg)) return;

    // TODO: DELETE /trip-leaders/:id   (or PUT to demote role back to "participant")
    //       Also cascade-delete their program_leaders rows on the backend.
    mockLeaders = mockLeaders.filter(l => l.id !== leaderId);
    renderAll();
}


// ============================================================
// HELPERS
// ============================================================
// escapeHtml and parseDate live in js/org_common.js

function formatDate(dateStr) {
    if (!dateStr) return "";
    const d = parseDate(dateStr);
    if (!d) return dateStr;
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

function showStatus(el, msg, isError) {
    el.textContent = msg;
    el.style.color = isError ? "#b23b3b" : "#2e7d32";
    if (!isError) {
        setTimeout(() => { el.textContent = ""; }, 4000);
    }
}