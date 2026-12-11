// javascript for trip_detail.html — org leader view
// Loads a program's full details into an editable form, displays roster,
// and allows saving updates or cancelling the trip

//const API_BASE = "http://sddec26-08.ece.iastate.edu:3000";

const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
console.log("Trip ID:", programId);

// snapshot of the program so "Revert" can restore the form
let originalProgram = null;

// Trip leaders (role stays "participant", see DATABASE_SCHEMA.md) can view this
// page read-only for trips they lead; only "organization" gets edit controls.
let currentUser = null;
let isOrgView = false;

document.addEventListener("DOMContentLoaded", async () => {
    const auth = await checkAuth();
    if (!auth) return;
    currentUser = auth.user;
    isOrgView = currentUser.role === "organization";

    if (!programId) {
        showStatus("No trip id in URL. Go back to Organization Home and click a trip.", true);
        return;
    }

    loadTripDetails();
    wireButtons();
    loadTripAnnouncements();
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

        if (!isOrgView) {
            const isLeaderHere = leaderIds.some(
                l => Number(l.user_id) === Number(currentUser.id)
            );
            if (!isLeaderHere) {
                window.location.href = "/login.html";
                return;
            }
            applyReadOnlyView();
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

function applyReadOnlyView() {
    document.getElementById("save-trip-btn").style.display = "none";
    document.getElementById("revert-btn").style.display = "none";
    document.getElementById("cancel-trip-btn").style.display = "none";

    // trip leaders are travelers, so give them the traveler nav instead of the org one
    document.getElementById("top-nav").innerHTML = `
        <a href="browse_trips.html">Browse Trips</a>
        <a href="my_trips.html" class="active">My Trips</a>
    `;
    document.getElementById("home-link").href = "browse_trips.html";
    document.getElementById("header-avatar").href = "profile.html";
    const back = document.getElementById("back-link");
    back.href = "my_trips.html";
    back.textContent = "← Back to My Trips";
    document.getElementById("footer-links").innerHTML = `
        <h4>Quick links</h4>
        <a href="browse_trips.html">Explore all trips</a>
        <a href="my_trips.html">My trips</a>
        <a href="profile.html">Profile</a>
    `;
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
    setValue("tripPayment", program.payment_link);
    setValue("tripWaiver", program.waiver);

    const preview = document.getElementById("tripImagePreview");
    if (preview) {
        if (program.image_url) {
            preview.src = program.image_url;
            preview.style.display = "block";
        } else {
            preview.style.display = "none";
        }
    }
    const fileInput = document.getElementById("tripImageFile");
    if (fileInput) fileInput.value = "";

    // hero banner
    const hero = document.getElementById("trip-hero");
    const imgUrl = program.image_url || "images/trip-demo.jpg";
    hero.style.backgroundImage = `url("${String(imgUrl).replace(/"/g, "%22")}"), url("images/trip-demo.jpg")`;
    const meta = [formatDateRange(program.start_date, program.end_date), program.category].filter(Boolean).join(" · ");
    document.getElementById("hero-meta").textContent = meta;
}

function populateSummary(program) {
    const start = new Date(program.start_date);
    const today = new Date();
    const daysUntil = Math.ceil((start - today) / (1000 * 60 * 60 * 24));

    const status = program.status || "open";
    document.getElementById("stat-status").textContent = status;

    const pill = document.getElementById("hero-status");
    pill.textContent = status;

    const daysEl = document.getElementById("stat-days");
    const daysSub = document.getElementById("stat-days-sub");
    if (daysUntil > 0) {
        daysEl.textContent = daysUntil;
        daysSub.textContent = `${daysUntil === 1 ? "day" : "days"} until departure`;
    } else if (daysUntil === 0) {
        daysEl.textContent = "Today";
        daysSub.textContent = "trip starts today";
    } else {
        daysEl.textContent = "—";
        daysSub.textContent = "trip has started or ended";
    }
}

function populateRoster(registrations, program) {
    const list = document.getElementById("roster-list");
    const countEl = document.getElementById("stat-registrations");

    countEl.textContent = `${registrations.length} / ${program.max_participants || "?"}`;
    document.getElementById("roster-sub").textContent =
        `${registrations.length} ${registrations.length === 1 ? "traveler" : "travelers"} signed up for this trip.`;

    if (registrations.length === 0) {
        list.innerHTML = `<p class="org-empty">No participants registered yet.</p>`;
        return;
    }

    list.innerHTML = registrations.map(r => `
        <div class="org-person">
            <div class="org-person-avatar">${escapeHtml(initials(r.first_name, r.last_name))}</div>
            <div class="org-person-info">
                <div class="org-person-name">${escapeHtml(r.first_name || "")} ${escapeHtml(r.last_name || "")}
                    ${isOrgView && program.payment_link && Number(program.cost) > 0 ? `
                        <button class="org-pill ${r.paid ? "org-pill-green" : "org-pill-red"}" data-paid-id="${r.registration_id}" type="button">${r.paid ? "Paid" : "Unpaid"}</button>
                        `: ""}
                    
                </div>
                <div class="org-person-meta">${escapeHtml(r.email || "")}</div>
            </div>
            ${isOrgView ? `
            <div class="org-person-actions">
                <button class="btn btn-sm" data-program-id="${programId}" data-user-id="${r.user_id}" type="button">Make leader</button>
                <button class="btn-danger btn-sm" data-reg-id="${r.registration_id}" type="button">Remove</button>
            </div>
            ` : ""}
        </div>
    `).join("");

    if (!isOrgView) return;

    // wire up remove buttons

    list.querySelectorAll("button[data-paid-id]").forEach(btn => {
        btn.addEventListener("click", () => {
            if (btn.classList.contains("org-pill-green")) {
                markAsUnpaid(btn.dataset.paidId);
            } else {
                markAsPaid(btn.dataset.paidId);
            }
        });
    });
    list.querySelectorAll("button[data-reg-id]").forEach(btn => {
        btn.addEventListener("click", () => removeRegistration(btn.dataset.regId));
    });
    list.querySelectorAll("button[data-program-id]").forEach(btn => {
        btn.addEventListener("click", () => {
            const programId = btn.dataset.programId;
            const userId = btn.dataset.userId;
            addTripLeader(programId, userId);
        });
    });
}

function populateLeaders(leaders) {
    const list = document.getElementById("leader-list");

    if (leaders.length === 0) {
        list.innerHTML = `<p class="org-empty">No trip leaders assigned yet.</p>`;
        return;
    }

    list.innerHTML = leaders.map(l => `
        <div class="org-person">
            <div class="org-person-avatar">${escapeHtml(initials(l.first_name, l.last_name))}</div>
            <div class="org-person-info">
                <div class="org-person-name">${escapeHtml(l.first_name || "")} ${escapeHtml(l.last_name || "")}</div>
                <div class="org-person-meta">${escapeHtml(l.email || "")}</div>
            </div>
            ${isOrgView ? `
            <div class="org-person-actions">
                <button class="btn-danger btn-sm" type="button" onclick="removeTripLeader(${Number(l.user_id)})">Remove</button>
            </div>` : ""}
        </div>
    `).join("");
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
            const err = await res.json().catch(() => ({}));
            showStatus(err.message || "Failed to add trip leader.", true);
            return;
        }
        showStatus("Trip leader added successfully.", false);
        loadTripDetails();
    } catch (error) {
        console.error("Error adding trip leader:", error);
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

async function markAsPaid(registrationId) {
    if (!confirm("Mark this participant as paid?")) return;

    try {
        const res = await fetch(`/registrations/${registrationId}/payment`, {
            method: "PATCH",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                paid: true
            })
        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message);
        }

        window.location.reload();

    } catch (err) {
        console.error(err);
        alert(err.message);
    }
}

async function markAsUnpaid(registrationId) {
    if (!confirm("Mark this participant as unpaid?")) return;

    try {
        const res = await fetch(`/registrations/${registrationId}/payment`, {
            method: "PATCH",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                paid: false
            })
        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message);
        }

        window.location.reload();

    } catch (err) {
        console.error(err);
        alert(err.message);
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

    // Upload new image if one was selected; otherwise keep the existing URL
    let imageUrl = originalProgram?.image_url || null;
    const fileInput = document.getElementById("tripImageFile");
    if (fileInput && fileInput.files[0]) {
        const formData = new FormData();
        formData.append("image", fileInput.files[0]);
        const uploadRes = await fetch(`/programs/${programId}/image`, {
            method: "POST",
            credentials: "include",
            body: formData
        });
        if (uploadRes.ok) {
            const uploadData = await uploadRes.json();
            imageUrl = uploadData.image_url;
        } else {
            if (uploadRes.status === 413) {
                showStatus("Image is too large. Please select a smaller image.", true);
            } else {
                showStatus("Failed to upload image.", true);
            }

            saveBtn.disabled = false;
            saveBtn.textContent = "Save Changes";
            return;
        }
    }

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
        payment_link: getValue("tripPayment"),
        waiver: getValue("tripWaiver"),
        image_url: imageUrl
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
            populateForm(updated);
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

    console.log(message);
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
        console.log("Announcement response:", data);
        if (res.ok) {
            statusEl.textContent = `Sent to ${data.sent} participant${data.sent === 1 ? "" : "s"}.`;
            statusEl.style.color = "#2e7d32";
            document.getElementById("announce-subject").value = "";
            document.getElementById("announce-message").value = "";
            setTimeout(() => { statusEl.textContent = ""; }, 5000);
            await refreshAnnouncements();
            renderTripAnnouncements(true);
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

async function loadTripAnnouncements() {
    await announcementsReady;

    renderTripAnnouncements(true);

    markTripAnnouncementsRead(programId);

    document.addEventListener("announcements:updated", () => {
        renderTripAnnouncements(true);
    });

    document.getElementById("trip-announcements")
        .addEventListener("click", async (e) => {
            const btn = e.target.closest(".announcement-delete");

            if (!btn) return;

            if (!confirm("Delete this announcement? Travellers will no longer see it.")) return;

            btn.disabled = true;
            btn.textContent = "Deleting…";

            const ok = await deleteAnnouncement(btn.dataset.id);

            if (!ok) {
                btn.disabled = false;
                btn.textContent = "Couldn't delete, try again";
            }
        });
}

function renderTripAnnouncements() {
    const list = document.getElementById("trip-announcements");
    const tripAnnouncements = getTripAnnouncements(programId);

    if (tripAnnouncements.length === 0) {
        list.innerHTML = `<p class="announcement-empty">
            No announcements for this trip yet.
        </p>`;
        return;
    }

    list.innerHTML = tripAnnouncements.map(a => `
        <div class="announcement-item ${a.is_read ? "" : "unread"}">
            <div class="announcement-top">

                <div class="announcement-content">
                    <h3>${escapeHtml(a.subject)}</h3>
                    <p>${escapeHtml(a.message)}</p>

                
                </div>

                <button class="btn-danger announcement-delete"
                        type="button"
                        data-id="${Number(a.announcement_id)}">
                    Delete
                </button>
            </div>
            <span class="announcement-date">
                    ${formatAnnouncementDate(a.created_at)}
                    &nbsp;•&nbsp;
                    ${escapeHtml(a.program_name)}
            </span>
        </div>
    `).join("");
}

function initials(first, last) {
    return ((first?.[0] ?? "") + (last?.[0] ?? "")).toUpperCase() || "?";
}

function formatDateRange(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate || startDate);
    if (isNaN(start)) return "";

    const startMonth = start.toLocaleString("default", { month: "short" });
    const endMonth = end.toLocaleString("default", { month: "short" });
    const year = end.getFullYear();

    if (startMonth === endMonth) {
        return start.getDate() === end.getDate()
            ? `${startMonth} ${start.getDate()}, ${year}`
            : `${startMonth} ${start.getDate()}–${end.getDate()}, ${year}`;
    }
    return `${startMonth} ${start.getDate()} – ${endMonth} ${end.getDate()}, ${year}`;
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}