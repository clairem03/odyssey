// manage_leaders.js

let orgId = null;
let poolMembers = [];
let orgTrips = [];
let poolSearchFilter = "";
let currentLeaderForModal = null;
let userSearchTimeout = null;

document.addEventListener("DOMContentLoaded", async () => {
  await checkOrg();
  await loadOrgData();
  wireEvents();
});

async function loadOrgData() {
  try {
    const orgRes = await fetch("/organizations/me", { credentials: "include" });
    if (!orgRes.ok) throw new Error("Could not load org");
    const org = await orgRes.json();
    orgId = org.organization_id;

    const [poolRes, tripsRes] = await Promise.all([
      fetch(`/organizations/${orgId}/leader-pool`, { credentials: "include" }),
      fetch("/programs/mine", { credentials: "include" })
    ]);

    poolMembers = poolRes.ok ? await poolRes.json() : [];
    orgTrips = tripsRes.ok ? await tripsRes.json() : [];

    renderStats();
    renderLeaders();
  } catch (err) {
    console.error(err);
  }
}

function wireEvents() {
  document.getElementById("user-search").addEventListener("input", handleUserSearch);
  document.getElementById("leader-search").addEventListener("input", (e) => {
    poolSearchFilter = e.target.value.toLowerCase();
    renderLeaders();
  });
  document.getElementById("modal-cancel").addEventListener("click", closeModal);
  document.getElementById("assign-modal").addEventListener("click", (e) => {
    if (e.target.id === "assign-modal") closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}

// ============================================================
// USER SEARCH + ADD TO POOL
// ============================================================
async function handleUserSearch(e) {
  const q = e.target.value.trim();
  const resultsEl = document.getElementById("search-results");

  clearTimeout(userSearchTimeout);
  if (!q) { resultsEl.innerHTML = ""; return; }

  userSearchTimeout = setTimeout(async () => {
    try {
      const res = await fetch(`/users/search?q=${encodeURIComponent(q)}`, { credentials: "include" });
      const users = res.ok ? await res.json() : [];

      if (users.length === 0) {
        resultsEl.innerHTML = `<p class="org-empty">No users found.</p>`;
        return;
      }

      resultsEl.innerHTML = users.map(u => {
        const inPool = poolMembers.some(p => p.user_id === u.user_id);
        return `
          <div class="org-person">
            <div class="org-person-avatar">${escapeHtml(initials(u))}</div>
            <div class="org-person-info">
              <div class="org-person-name">${escapeHtml(u.first_name)} ${escapeHtml(u.last_name)}</div>
              <div class="org-person-meta">${escapeHtml(u.email)}</div>
            </div>
            <div class="org-person-actions">
              ${inPool
                ? `<span class="org-pill org-pill-green">In pool</span>`
                : `<button class="btn btn-primary btn-sm" data-email="${escapeHtml(u.email)}" type="button">Add to pool</button>`
              }
            </div>
          </div>
        `;
      }).join("");

      resultsEl.querySelectorAll("button[data-email]").forEach(btn => {
        btn.addEventListener("click", () => addToPool(btn.dataset.email));
      });
    } catch (err) {
      console.error(err);
    }
  }, 300);
}

async function addToPool(email) {
  const statusEl = document.getElementById("add-status");
  try {
    const res = await fetch(`/organizations/${orgId}/leader-pool`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (!res.ok) {
      showStatus(statusEl, data.message || "Failed to add.", true);
      return;
    }
    poolMembers.push(data);
    document.getElementById("user-search").value = "";
    document.getElementById("search-results").innerHTML = "";
    showStatus(statusEl, `${data.first_name} ${data.last_name} added to pool.`, false);
    renderStats();
    renderLeaders();
  } catch (err) {
    console.error(err);
    showStatus(statusEl, "Could not reach server.", true);
  }
}

async function removeFromPool(userId) {
  const member = poolMembers.find(p => p.user_id === userId);
  if (!member) return;
  if (!confirm(`Remove ${member.first_name} ${member.last_name} from the leader pool?`)) return;

  try {
    const res = await fetch(`/organizations/${orgId}/leader-pool/${userId}`, {
      method: "DELETE",
      credentials: "include"
    });
    if (res.ok) {
      poolMembers = poolMembers.filter(p => p.user_id !== userId);
      renderStats();
      renderLeaders();
    }
  } catch (err) {
    console.error(err);
  }
}

// ============================================================
// STATS
// ============================================================
function renderStats() {
  const today = new Date();
  document.getElementById("stat-active-leaders").textContent = poolMembers.length;
  document.getElementById("stat-pending").textContent = orgTrips.length;
  document.getElementById("stat-assignments").textContent =
    orgTrips.filter(t => new Date(t.start_date) >= today).length;
}

// ============================================================
// LEADER POOL LIST
// ============================================================
function renderLeaders() {
  const list = document.getElementById("leader-list");
  const filtered = poolMembers.filter(l => {
    if (!poolSearchFilter) return true;
    return `${l.first_name} ${l.last_name} ${l.email}`.toLowerCase().includes(poolSearchFilter);
  });

  if (filtered.length === 0) {
    list.innerHTML = `<p class="org-empty">${
      poolMembers.length === 0
        ? "No leaders in your pool yet. Search for a user above to add one."
        : "No leaders match your search."
    }</p>`;
    return;
  }

  list.innerHTML = filtered.map(l => `
    <div class="org-person">
      <div class="org-person-avatar">${escapeHtml(initials(l))}</div>
      <div class="org-person-info">
        <div class="org-person-name">${escapeHtml(l.first_name)} ${escapeHtml(l.last_name)}</div>
        <div class="org-person-meta">${escapeHtml(l.email)}</div>
      </div>
      <div class="org-person-actions">
        <button class="btn btn-primary btn-sm" data-action="assign" data-user-id="${l.user_id}" type="button">Assign to trip</button>
        <button class="btn-danger btn-sm" data-action="remove" data-user-id="${l.user_id}" type="button">Remove</button>
      </div>
    </div>
  `).join("");

  list.querySelectorAll("button[data-action]").forEach(btn => {
    btn.addEventListener("click", () => {
      const uid = Number(btn.dataset.userId);
      if (btn.dataset.action === "assign") openAssignModal(uid);
      if (btn.dataset.action === "remove") removeFromPool(uid);
    });
  });
}

// ============================================================
// ASSIGN-TO-TRIP MODAL
// ============================================================
async function openAssignModal(userId) {
  const leader = poolMembers.find(l => l.user_id === userId);
  if (!leader) return;
  currentLeaderForModal = { ...leader, assignedTrips: [] };

  document.getElementById("modal-title").textContent =
    `Assign ${leader.first_name} ${leader.last_name} to a Trip`;
  document.getElementById("modal-subtitle").textContent =
    "Click a trip to assign or remove this leader.";
  document.getElementById("modal-trip-list").innerHTML =
    `<p class="org-empty">Loading trips...</p>`;
  document.getElementById("assign-modal").classList.add("active");

  try {
    const checks = await Promise.all(
      orgTrips.map(t =>
        fetch(`/programs/${t.program_id}/leaders`, { credentials: "include" }).then(r => r.json())
      )
    );
    currentLeaderForModal.assignedTrips = orgTrips
      .filter((t, i) => checks[i].some(l => Number(l.user_id) === userId))
      .map(t => t.program_id);
    renderModalTripList();
  } catch (err) {
    console.error(err);
    document.getElementById("modal-trip-list").innerHTML =
      `<p class="org-empty">Could not load trips.</p>`;
  }
}

function renderModalTripList() {
  const list = document.getElementById("modal-trip-list");
  if (orgTrips.length === 0) {
    list.innerHTML = `<p class="org-empty">No trips to assign to.</p>`;
    return;
  }

  list.innerHTML = orgTrips.map(trip => {
    const isAssigned = currentLeaderForModal.assignedTrips.includes(trip.program_id);
    return `
      <div class="modal-trip-option ${isAssigned ? "assigned" : ""}" data-trip-id="${trip.program_id}">
        <div>
          <strong>${escapeHtml(trip.program_name)}</strong>
          <p style="margin:2px 0 0 0;color:#666;font-size:12px;">
            ${formatDate(trip.start_date)} – ${formatDate(trip.end_date)}
          </p>
        </div>
        <span class="pill ${isAssigned ? "pill-open" : "pill-gray"}">
          ${isAssigned ? "✓ Assigned" : "Click to assign"}
        </span>
      </div>
    `;
  }).join("");

  list.querySelectorAll(".modal-trip-option").forEach(el => {
    el.addEventListener("click", () => toggleAssignment(Number(el.dataset.tripId)));
  });
}

async function toggleAssignment(tripId) {
  if (!currentLeaderForModal) return;
  const isAssigned = currentLeaderForModal.assignedTrips.includes(tripId);
  const userId = currentLeaderForModal.user_id;

  try {
    if (isAssigned) {
      const res = await fetch(`/programs/${tripId}/leaders/${userId}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (res.ok) {
        currentLeaderForModal.assignedTrips = currentLeaderForModal.assignedTrips.filter(t => t !== tripId);
      }
    } else {
      const res = await fetch(`/programs/${tripId}/leaders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ user_id: userId })
      });
      if (res.ok) {
        currentLeaderForModal.assignedTrips.push(tripId);
      } else {
        const data = await res.json();
        alert(data.message || "Failed to assign leader.");
        return;
      }
    }
    renderModalTripList();
  } catch (err) {
    console.error(err);
    alert("Could not reach server.");
  }
}

function closeModal() {
  document.getElementById("assign-modal").classList.remove("active");
  currentLeaderForModal = null;
}

// ============================================================
// HELPERS
// ============================================================
function initials(u) {
  return ((u.first_name?.[0] ?? "") + (u.last_name?.[0] ?? "")).toUpperCase() || "?";
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function showStatus(el, msg, isError) {
  el.textContent = msg;
  el.style.color = isError ? "#b23b3b" : "#2e7d32";
  if (!isError) setTimeout(() => { el.textContent = ""; }, 4000);
}
