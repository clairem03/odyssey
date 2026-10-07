// javascript for trip_detail.html — org leader view
// Loads a program's full details into an editable form, displays roster,
// and allows saving updates or cancelling the trip

//const API_BASE = "http://sddec26-08.ece.iastate.edu:3000";

const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
console.log("Trip ID:", programId);

// snapshot of the program so "Revert" can restore the form
let originalProgram = null;
let orgId = null;

document.addEventListener("DOMContentLoaded", async () => {
    await checkOrg();
    if (!programId) {
        showStatus("No trip id in URL. Go back to Organization Home and click a trip.", true);
        return;
    }

    // load org ID once so leader pool fetch knows which org to query
    try {
        const orgRes = await fetch("/organizations/me", { credentials: "include" });
        if (orgRes.ok) {
            const org = await orgRes.json();
            orgId = org.organization_id;
        }
    } catch (err) {
        console.error("Could not load org:", err);
    }

    loadTripDetails();
    wireButtons();
});

async function loadTripDetails() {
    try {
        const [progRes, regRes, leadersRes] = await Promise.all([
            fetch(`/programs/${programId}`),
            fetch(`/registrations/full?program_id=${programId}`),
            fetch(`/programs/${programId}/leaders`, { credentials: "include" })
        ]);

        const program = await progRes.json();
        const leaderIds = await leadersRes.json();

        if (!program || !program.program_id) {
            showStatus("Trip not found.", true);
            return;
        }

        originalProgram = program;
        populateForm(program);
        populateSummary(program);

        // registrations — using /full for joined user info
        let registrations = [];
    
        if (regRes.ok) {
            registrations = await regRes.json();

            // Only registrations for this program
            registrations = registrations.filter(
                r => Number(r.program_id) === Number(programId)
            );

            // Get all leader user IDs
            const leaderUserIds = leaderIds.map(
                leader => Number(leader.user_id)
            );

            // Remove registered users who are also trip leaders
            registrations = registrations.filter(
                registration =>
                    !leaderUserIds.includes(Number(registration.user_id))
            );
        }

        populateRoster(registrations, program);
        
        const userRequests = leaderIds.map(leader =>
                fetch(`/users/${leader.user_id}`, {
                credentials: "include"
            })
        );
        
        const userResponses = await Promise.all(userRequests);
        // Convert every response to JSON
        const leaders = await Promise.all(
            userResponses.map(response => response.json())
        );

       

        console.log("Leader users:", leaders);

        populateLeaders(leaders);
       

    } catch (error) {
        console.error("Error loading trip:", error);
        showStatus("Could not reach the server.", true);
    }
}

function populateForm(program) {
    // page title
    document.getElementById("trip-title").textContent = program.program_name || "Untitled Trip";

    // form fields
    setValue("tripName", program.program_name);
    setValue("tripAbout", program.description);
    setValue("tripStart", toDateInputValue(program.start_date));
    setValue("tripEnd", toDateInputValue(program.end_date));
    setValue("tripCapacity", program.max_participants);
    setValue("tripCost", program.cost);
    setValue("tripCategory", program.category);
    setValue("tripStatus", program.status);
    setValue("itinerary", program.itinerary);
    setValue("packingList", program.packing_list);
    setValue("tripImage", program.image_url);
}

function populateSummary(program) {
    const start = new Date(program.start_date);
    const today = new Date();
    const daysUntil = Math.ceil((start - today) / (1000 * 60 * 60 * 24));

    document.getElementById("stat-status").textContent = program.status || "open";

    if (daysUntil > 0) {
        document.getElementById("stat-days").textContent = `${daysUntil} ${daysUntil === 1 ? "day" : "days"}`;
    } else if (daysUntil === 0) {
        document.getElementById("stat-days").textContent = "Starts today";
    } else {
        document.getElementById("stat-days").textContent = "Trip has started / ended";
    }
}

function populateRoster(registrations, program) {
    const list = document.getElementById("roster-list");
    const countEl = document.getElementById("stat-registrations");

    countEl.textContent = `${registrations.length} / ${program.max_participants || "?"} registered`;

    if (registrations.length === 0) {
        list.innerHTML = `<p style="color:#666;font-size:13px;">No participants registered yet.</p>`;
        return;
    }

    list.innerHTML = registrations.map(r => `
        <div class="org-trip-row">
            <div>
                <strong>${escapeHtml(r.first_name || "")} ${escapeHtml(r.last_name || "")}</strong>
                <p>${escapeHtml(r.email || "")} · Status: ${escapeHtml(r.status || "active")} · ${r.paid ? "Paid" : "Unpaid"}</p>
            </div>
            <button class="btn" data-reg-id="${r.registration_id}" type="button">Remove</button>
        </div>
    `).join("");

    list.querySelectorAll("button[data-reg-id]").forEach(btn => {
        btn.addEventListener("click", () => removeRegistration(btn.dataset.regId));
    });
}

function populateLeaders(leaders) {
    const list = document.getElementById("leader-list");

    const assignedHtml = leaders.length === 0
        ? `<p style="color:#666;font-size:13px;">No trip leaders assigned yet.</p>`
        : leaders.map(l => `
            <div class="org-trip-row">
                <div>
                    <strong>${escapeHtml(l.first_name || "")} ${escapeHtml(l.last_name || "")}</strong>
                    <p>${escapeHtml(l.email || "")}</p>
                </div>
                <button class="btn btn-danger" onclick="removeTripLeader(${l.user_id})" type="button" style="width:auto;">Remove</button>
            </div>
        `).join("");

    list.innerHTML = `
        ${assignedHtml}
        <div style="margin-top:14px;">
            <button class="btn btn-primary" id="show-pool-btn" type="button">+ Add Leader from Pool</button>
            <div id="pool-picker" style="display:none;margin-top:12px;"></div>
        </div>
    `;

    document.getElementById("show-pool-btn").addEventListener("click", () => loadPoolPicker(leaders));
}

async function loadPoolPicker(currentLeaders) {
    const picker = document.getElementById("pool-picker");
    const btn = document.getElementById("show-pool-btn");

    if (picker.style.display !== "none") {
        picker.style.display = "none";
        btn.textContent = "+ Add Leader from Pool";
        return;
    }

    btn.textContent = "Hide Pool";
    picker.innerHTML = `<p style="color:#666;font-size:13px;">Loading pool...</p>`;
    picker.style.display = "block";

    if (!orgId) {
        picker.innerHTML = `<p style="color:#b23b3b;font-size:13px;">Could not load leader pool.</p>`;
        return;
    }

    try {
        const res = await fetch(`/organizations/${orgId}/leader-pool`, { credentials: "include" });
        const pool = res.ok ? await res.json() : [];

        const assignedIds = new Set(currentLeaders.map(l => l.user_id));
        const available = pool.filter(p => !assignedIds.has(p.user_id));

        if (available.length === 0) {
            picker.innerHTML = `<p style="color:#666;font-size:13px;">Everyone in your leader pool is already assigned, or your pool is empty. <a href="manage_leaders.html">Manage pool →</a></p>`;
            return;
        }

        picker.innerHTML = available.map(p => `
            <div class="org-trip-row">
                <div>
                    <strong>${escapeHtml(p.first_name)} ${escapeHtml(p.last_name)}</strong>
                    <p style="margin:0;color:#666;font-size:13px;">${escapeHtml(p.email)}</p>
                </div>
                <button class="btn btn-primary" data-user-id="${p.user_id}" type="button">Assign</button>
            </div>
        `).join("");

        picker.querySelectorAll("button[data-user-id]").forEach(btn => {
            btn.addEventListener("click", () => addTripLeader(programId, btn.dataset.userId));
        });
    } catch (err) {
        console.error(err);
        picker.innerHTML = `<p style="color:#b23b3b;font-size:13px;">Could not load leader pool.</p>`;
    }
}

async function addTripLeader(programId,userId){
    try{
        const res = await fetch(`/programs/${programId}/leaders`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ user_id: userId })
        });
        if (!res.ok) {
            throw new Error("Failed to add trip leader");
        }
        if(res.ok){
            showStatus("Trip leader added successfully.", false);
            loadTripDetails();
        }
    } catch (error) {
        console.error("Error adding trips leader:", error);
        showStatus("Could not reach the server.", true);
    }
};

async function removeTripLeader(userId) {
    try {
        const response = await fetch(
            `/programs/${programId}/leaders/${userId}`,
            {
                method: "DELETE",
                credentials: "include"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to remove trip leader");
        }

        console.log("Leader removed:", data);

        // Refresh trip information
        await loadTripDetails();

    } catch (error) {
        console.error("Error removing trip leader:", error);
    }
};

async function removeRegistration(registrationId) {
    if (!confirm("Remove this participant from the trip?")) return;

    try {
        const res = await fetch(`/registrations/${registrationId}`, {
            method: "DELETE"
        });
        if (res.ok) {
            loadTripDetails();
        } else {
            alert("Failed to remove participant.");
        }
    } catch (err) {
        console.error(err);
        alert("Could not reach the server.");
    }
}

function wireButtons() {
    document.getElementById("save-trip-btn").addEventListener("click", saveChanges);
    document.getElementById("revert-btn").addEventListener("click", () => {
        if (originalProgram) {
            populateForm(originalProgram);
            showStatus("Reverted to saved version.", false);
        }
    });
    document.getElementById("cancel-trip-btn").addEventListener("click", cancelTrip);
    document.getElementById("view-as-traveler-btn").addEventListener("click", () => {
        window.location.href=`trip_homepage_register.html?id=${programId}`;
    });
    document.getElementById("announce-btn").addEventListener("click", sendAnnouncement);
}

async function saveChanges() {
    const saveBtn = document.getElementById("save-trip-btn");
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    const payload = {
        program_name: getValue("tripName"),
        description: getValue("tripAbout"),
        start_date: getValue("tripStart"),
        end_date: getValue("tripEnd"),
        max_participants: Number(getValue("tripCapacity")) || 0,
        cost: Number(getValue("tripCost")) || 0,
        category: getValue("tripCategory"),
        status: getValue("tripStatus") || "open",
        itinerary: getValue("itinerary"),
        packing_list: getValue("packingList"),
        image_url: getValue("tripImage")
    };

    // basic validation
    if (!payload.program_name.trim()) {
        showStatus("Trip name is required.", true);
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Changes";
        return;
    }
    if (!payload.start_date || !payload.end_date) {
        showStatus("Start and end dates are required.", true);
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Changes";
        return;
    }
    if (new Date(payload.end_date) < new Date(payload.start_date)) {
        showStatus("End date must be on or after start date.", true);
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Changes";
        return;
    }

    try {
        const res = await fetch(`/programs/${programId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            const updated = await res.json();
            originalProgram = updated;
            populateSummary(updated);
            document.getElementById("trip-title").textContent = updated.program_name;
            showStatus("Changes saved successfully.", false);
        } else {
            showStatus("Failed to save changes.", true);
        }
    } catch (err) {
        console.error(err);
        showStatus("Could not reach the server.", true);
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Changes";
    }
}

async function cancelTrip() {
    const confirmed = confirm(
        "Cancel this trip? This will delete the trip permanently. " +
        "All registrations will also be removed."
    );
    if (!confirmed) return;

    try {
        const res = await fetch(`/programs/${programId}`, {
            method: "DELETE"
        });
        if (res.ok) {
            alert("Trip cancelled.");
            window.location.href = "organization_home.html";
        } else {
            alert("Failed to cancel trip. There may be active registrations that need to be cleared first.");
        }
    } catch (err) {
        console.error(err);
        alert("Could not reach the server.");
    }
}

async function sendAnnouncement() {
    const btn = document.getElementById("announce-btn");
    const statusEl = document.getElementById("announce-status");
    const subject = document.getElementById("announce-subject").value.trim();
    const message = document.getElementById("announce-message").value.trim();

    if (!subject || !message) {
        statusEl.textContent = "Subject and message are required.";
        statusEl.style.color = "#b23b3b";
        return;
    }

    btn.disabled = true;
    btn.textContent = "Sending…";

    try {
        const res = await fetch(`/programs/${programId}/announce`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ subject, message })
        });
        const data = await res.json();
        if (res.ok) {
            statusEl.textContent = `Sent to ${data.sent} participant${data.sent === 1 ? "" : "s"}.`;
            statusEl.style.color = "#2e7d32";
            document.getElementById("announce-subject").value = "";
            document.getElementById("announce-message").value = "";
            setTimeout(() => { statusEl.textContent = ""; }, 5000);
        } else {
            statusEl.textContent = data.message || "Failed to send.";
            statusEl.style.color = "#b23b3b";
        }
    } catch (err) {
        console.error(err);
        statusEl.textContent = "Could not reach server.";
        statusEl.style.color = "#b23b3b";
    } finally {
        btn.disabled = false;
        btn.textContent = "Send to All Participants";
    }
}

// ---- small helpers ----

function setValue(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val == null ? "" : val;
}

function getValue(id) {
    const el = document.getElementById(id);
    return el ? el.value : "";
}

function toDateInputValue(dateStr) {
    if (!dateStr) return "";
    // backend may return ISO with time; <input type="date"> needs YYYY-MM-DD
    const d = new Date(dateStr);
    if (isNaN(d)) return "";
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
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

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}