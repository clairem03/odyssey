// javascript for trip_detail.html — org leader view
// Loads a program's full details into an editable form, displays roster,
// and allows saving updates or cancelling the trip

//const API_BASE = "http://sddec26-08.ece.iastate.edu:3000";

const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
console.log("Trip ID:", programId);

// snapshot of the program so "Revert" can restore the form
let originalProgram = null;
// active registrations for this trip, used by the hero badge and stats
let registeredCount = 0;

document.addEventListener("DOMContentLoaded", () => {
    useFallbackOnError(document.getElementById("hero-img"));
    if (!programId) {
        showStatus("No trip id in URL. Go back to Organization Home and click a trip.", true);
        return;
    }

    loadTripDetails();
    wireButtons();
});

async function loadTripDetails() {
    try {
        const [progRes, regRes] = await Promise.all([
            fetch(`/programs/${programId}`),
            fetch(`/registrations/full?program_id=${programId}`)
        ]);

        const program = await progRes.json();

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
            // /full endpoint doesn't filter by program_id server-side yet, so filter here
            registrations = registrations.filter(r => Number(r.program_id) === Number(programId));
        }
        populateRoster(registrations, program);
        populateHero(program);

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
    setValue("tripStatus", String(program.status || "open").toLowerCase());
    setValue("itinerary", program.itinerary);
    setValue("packingList", program.packing_list);
    setValue("tripImage", program.image_url);
}

function populateSummary(program) {
    const start = parseDate(program.start_date);
    const today = startOfToday();
    const daysUntil = start ? Math.round((start - today) / (1000 * 60 * 60 * 24)) : null;
    const status = String(program.status || "open");
    const daysSub = document.getElementById("stat-days-sub");

    document.getElementById("stat-status").textContent = status.charAt(0).toUpperCase() + status.slice(1);

    if (daysUntil === null) {
        document.getElementById("stat-days").textContent = "–";
        daysSub.textContent = "No start date set";
    } else if (daysUntil > 0) {
        document.getElementById("stat-days").textContent = `${daysUntil} ${daysUntil === 1 ? "day" : "days"}`;
        daysSub.textContent = start.toLocaleDateString("default", { weekday: "long", month: "long", day: "numeric" });
    } else if (daysUntil === 0) {
        document.getElementById("stat-days").textContent = "Today";
        daysSub.textContent = "Trip starts today";
    } else {
        document.getElementById("stat-days").textContent = "Started";
        daysSub.textContent = "Trip has started / ended";
    }
}

// photo hero at the top of the page: title, badge, dates, cost, image
function populateHero(program) {
    const name = program.program_name || "Untitled Trip";
    document.title = `Odyssey | ${name}`;
    document.getElementById("trip-title").textContent = name;

    const cost = formatCost(program.cost);
    const bits = [formatDateRange(program.start_date, program.end_date)];
    if (program.category) bits.push(program.category);
    if (cost) bits.push(cost);
    document.getElementById("hero-meta").textContent = bits.join(" · ");

    const badge = tripBadge(program, registeredCount);
    const badgeEl = document.getElementById("hero-badge");
    badgeEl.textContent = badge.label;
    badgeEl.className = `mt-badge ${badge.cls}`;

    const img = document.getElementById("hero-img");
    const src = tripImage(program);
    if (img.getAttribute("src") !== src) img.src = src;

    document.getElementById("full-roster-link").href =
        `trip_roster.html?id=${encodeURIComponent(programId)}&name=${encodeURIComponent(name)}`;
}

function populateRoster(registrations, program) {
    const list = document.getElementById("roster-list");
    const countEl = document.getElementById("stat-registrations");
    const cap = Number(program.max_participants) || 0;
    const pct = cap ? Math.min(100, Math.round((registrations.length / cap) * 100)) : 0;
    const left = Math.max(0, cap - registrations.length);

    registeredCount = registrations.length;
    countEl.textContent = `${registrations.length} / ${program.max_participants || "?"}`;
    document.getElementById("participant-count").textContent = `${registrations.length} / ${program.max_participants || "?"}`;
    document.getElementById("stat-spots").textContent =
        cap ? (left === 0 ? "Trip is full" : `${left} ${left === 1 ? "spot" : "spots"} left`) : "No capacity set";
    const bar = document.getElementById("stat-fill-bar");
    bar.style.width = `${pct}%`;
    bar.classList.toggle("progress-full", pct >= 100);

    if (registrations.length === 0) {
        list.innerHTML = `<p class="person-list-empty">No participants registered yet.</p>`;
        return;
    }

    list.innerHTML = registrations.map(r => `
        <div class="person-row">
            <div class="person-avatar">${escapeHtml(initials(r.first_name, r.last_name))}</div>
            <div class="person-info">
                <p class="person-name">${escapeHtml(r.first_name || "")} ${escapeHtml(r.last_name || "")}</p>
                <p class="person-meta">
                    <span class="${r.paid ? "mt-paid" : "mt-unpaid"}">${r.paid ? "Paid" : "Unpaid"}</span>
                    ${escapeHtml(r.email || "")}
                </p>
            </div>
            <button class="btn-danger btn-sm" data-reg-id="${r.registration_id}" type="button">Remove</button>
        </div>
    `).join("");

    // wire up remove buttons
    list.querySelectorAll("button[data-reg-id]").forEach(btn => {
        btn.addEventListener("click", () => removeRegistration(btn.dataset.regId));
    });
}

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
        window.open(`trip_homepage_register.html?id=${programId}`, "_blank");
    });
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
            populateHero(updated);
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

// ---- small helpers ----

function setValue(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val == null ? "" : val;
}

function getValue(id) {
    const el = document.getElementById(id);
    return el ? el.value : "";
}

// toDateInputValue and escapeHtml moved to js/org_common.js
// (dates are now parsed as local so they don't shift a day on save)

function showStatus(msg, isError) {
    const el = document.getElementById("save-status");
    if (!el) return;
    el.textContent = msg;
    el.style.color = isError ? "#b23b3b" : "#2e7d32";
    if (!isError) {
        setTimeout(() => { el.textContent = ""; }, 3500);
    }
}