//trip homepage javascript for after a user has registered

const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
//^^gets trip id of trip that was click on (program=trip)
console.log("Trip ID:", programId);

const userId = localStorage.getItem("userId");
const role = localStorage.getItem("role");
//^^id of user that is logged in, global variable
console.log("User ID:", userId);

const leave_trip_btn = document.getElementById("leave-trip-btn");

document.addEventListener("DOMContentLoaded", async () => {
    const auth = await checkAuth();
    if (!auth) return;
    loadTripHomePage();
});

document.addEventListener("DOMContentLoaded", () => {
  const homeLink = document.getElementById("home-link");

  if (!homeLink) return;

  if (role === "admin") {
    homeLink.href = "organization_home.html";
  } else {
    homeLink.href = "browse_trips.html";
  }
});

async function loadTripHomePage(){
    const [tripRes, regRes, leadersRes] = await Promise.all([
        fetch("/programs/" + String(programId)),
        fetch("/registrations"),
        fetch("/programs/" + String(programId) + "/leaders", { credentials: "include" })
    ]);

    const trip = await tripRes.json();
    const registrations = await regRes.json();
    const leaders = leadersRes.ok ? await leadersRes.json() : [];

    const isLeader = leaders.some(l => Number(l.user_id) === Number(userId));

    let user_reg_id, reg_status, user_paid;
    registrations.forEach(reg => {
        if (Number(programId) === Number(reg.program_id) && Number(userId) === Number(reg.user_id)) {
            user_reg_id = reg.registration_id;
            reg_status = reg.status;
            user_paid = reg.paid;
        }
    });

    const start = new Date(trip.start_date);
    const end = new Date(trip.end_date);
    const today = new Date();
    const diffDays = Math.ceil((start - today) / (1000 * 60 * 60 * 24));
    const diffD = (end - start) / (1000 * 60 * 60 * 24);

    const isPast = today > start;
    const status_text = isPast ? "Past" : "Upcoming";
    const class_pill = isPast ? "pill-full" : "pill-open";
    const days_until = isPast ? "Trip has passed" : `${diffDays} ${diffDays === 1 ? "day" : "days"} until trip`;

    const leaderUserIds = new Set(leaders.map(l => Number(l.user_id)));
    const r_count = registrations.filter(
        reg => Number(reg.program_id) === Number(programId) && !leaderUserIds.has(Number(reg.user_id))
    ).length;
    const fill_width = (r_count / trip.max_participants) * 100;

    const heroEl = document.getElementById("trip-reg-image");
    const heroImgUrl = trip.image_url || "images/trip-demo.jpg";
    heroEl.innerHTML = `<img src="${heroImgUrl}" alt="${trip.program_name}" onerror="this.src='images/trip-demo.jpg'">`;

    const statsHtml = `
        <div class="trip-tags">
            <span class="pill ${class_pill}">${status_text}</span>
            <span class="pill pill-gray">${days_until}</span>
            ${isLeader ? `<span class="pill pill-open">Trip Leader</span>` : ""}
        </div>
        <h1 class="trip-h1">${trip.program_name}</h1>
        <div class="trip-stats">
            <div class="stat-box">
                <div class="stat-label">Date</div>
                <div class="stat-value">${formatDateRange(trip.start_date, trip.end_date)}</div>
            </div>
            <div class="stat-box">
                <div class="stat-label">Duration</div>
                <div class="stat-value">${diffD + 1} ${diffD + 1 === 1 ? "day" : "days"}</div>
            </div>
            <div class="stat-box">
                <div class="stat-label">Fee</div>
                <div class="stat-value">$${Number(trip.cost).toFixed(2)}</div>
            </div>
            <div class="stat-box">
                <div class="stat-label">Capacity</div>
                <div class="stat-value">${r_count} / ${trip.max_participants} spots</div>
                <div class="progress-track">
                    <div class="progress-fill" style="width:${fill_width}%"></div>
                </div>
            </div>
        </div>
    `;

    if (isLeader) {
        renderLeaderView(trip, statsHtml);
        renderRoster();
    } else {
        renderParticipantView(trip, statsHtml, user_reg_id, reg_status, user_paid);
    }
}

function renderLeaderView(trip, statsHtml) {
    // leaders don't see the right-side registration panel or the leave/waiver buttons
    document.querySelector(".trip-right").style.display = "none";
    document.getElementById("leave-trip-btn").style.display = "none";
    document.querySelector(".trip-right .btn.full-width")?.style && (document.querySelector(".trip-right .btn.full-width").style.display = "none");

    document.getElementById("trip-home-left").innerHTML = `
        ${statsHtml}

        <h2 class="trip-h2">About This Trip</h2>
        <textarea id="edit-description" class="create-trip-panel" rows="5" style="width:100%;padding:10px;font-size:14px;border:1px solid #cfcfcf;border-radius:4px;resize:vertical;">${escapeHtml(trip.description || "")}</textarea>

        <h2 class="trip-h2">Itinerary</h2>
        <textarea id="edit-itinerary" class="create-trip-panel" rows="6" style="width:100%;padding:10px;font-size:14px;border:1px solid #cfcfcf;border-radius:4px;resize:vertical;">${escapeHtml(trip.itinerary || "")}</textarea>

        <h2 class="trip-h2">Packing List</h2>
        <textarea id="edit-packing" class="create-trip-panel" rows="5" style="width:100%;padding:10px;font-size:14px;border:1px solid #cfcfcf;border-radius:4px;resize:vertical;">${escapeHtml(trip.packing_list || "")}</textarea>

        <div style="display:flex;gap:10px;margin-top:16px;">
            <button class="primary-btn" id="leader-save-btn" type="button" style="flex:1;">Save Changes</button>
        </div>
        <p id="leader-save-status" style="margin-top:8px;font-size:13px;"></p>

        <section class="org-panel">
            <div class="panel-head">
            <h2>Registered participants</h2>
            <p>Contact, dietary, medical, and emergency info for everyone on this trip. Keep it private.</p>
            </div>
            <div class="org-table-wrap">
            <table class="org-table" id="rosterTable">
                <thead>
                <tr>
                    <th>Participant</th>
                    <th>Dietary Restrictions</th>
                    <th>Medical Information</th>
                    <th>Emergency Contact</th>
                    <th></th>
                </tr>
                </thead>
                <tbody id="rosterBody"></tbody>
            </table>
            </div>
            <p class="org-empty" id="roster-empty" style="display:none;padding-top:16px;">No one has registered for this trip yet.</p>
        </section>
    `;


    document.getElementById("trip-announcements-panel").innerHTML = `
        <h2 class="form-title">Post Announcement</h2>
        <p style="color:#666;font-size:13px;margin:0 0 12px 0;">Shows on this trip page for everyone on the trip and emails all active registrants.</p>
        <label for="announce-subject" style="font-size:13px;font-weight:600;">Subject</label>
        <input type="text" id="announce-subject" placeholder="Trip update, packing reminder…" style="width:100%;padding:9px;margin:4px 0 12px;border:1px solid #cfcfcf;border-radius:4px;font-size:14px;box-sizing:border-box;">
        <label for="announce-message" style="font-size:13px;font-weight:600;">Message</label>
        <textarea id="announce-message" rows="5" placeholder="Write your message here…" style="width:100%;padding:9px;margin:4px 0 0;border:1px solid #cfcfcf;border-radius:4px;font-size:14px;resize:vertical;box-sizing:border-box;"></textarea>
        <div style="display:flex;gap:10px;margin-top:12px;">
            <button class="primary-btn" id="announce-btn" type="button" style="flex:1;">Post Announcement</button>
        </div>
        <p id="announce-status" style="margin-top:8px;font-size:13px;"></p>

        <h2 class="form-title" style="margin-top:24px;">Posted Announcements</h2>
        <div id="trip-announcements"></div>
    `;

    document.getElementById("leader-save-btn").addEventListener("click", saveLeaderEdits);
    document.getElementById("announce-btn").addEventListener("click", sendAnnouncement);
    loadTripAnnouncements(true);
}



async function saveLeaderEdits() {
    const btn = document.getElementById("leader-save-btn");
    const statusEl = document.getElementById("leader-save-status");
    btn.disabled = true;
    btn.textContent = "Saving...";

    try {
        // fetch current program first so we don't wipe fields we're not editing
        const current = await fetch("/programs/" + String(programId)).then(r => r.json());

        const res = await fetch("/programs/" + String(programId), {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
                ...current,
                description: document.getElementById("edit-description").value,
                itinerary: document.getElementById("edit-itinerary").value,
                packing_list: document.getElementById("edit-packing").value,
            })
        });

        if (res.ok) {
            statusEl.textContent = "Changes saved.";
            statusEl.style.color = "#2e7d32";
            setTimeout(() => { statusEl.textContent = ""; }, 3500);
        } else {
            statusEl.textContent = "Failed to save changes.";
            statusEl.style.color = "#b23b3b";
        }
    } catch (err) {
        console.error(err);
        statusEl.textContent = "Could not reach server.";
        statusEl.style.color = "#b23b3b";
    } finally {
        btn.disabled = false;
        btn.textContent = "Save Changes";
    }
}



function renderParticipantView(trip, statsHtml, user_reg_id, reg_status, user_paid) {
    document.getElementById("trip-home-left").innerHTML = `
        ${statsHtml}

        <h2 class="trip-h2">About This Trip</h2>
        <div class="about-box">${trip.description || ""}</div>

        <h2 class="trip-h2">Itinerary</h2>
        <div class="about-box">${trip.itinerary || ""}</div>

        <h2 class="trip-h2">Packing List</h2>
        <div class="about-box">${trip.packing_list || ""}</div>
    `;

    document.getElementById("trip-announcements-panel").innerHTML = `
        <h2 class="form-title">Announcements</h2>
        <div id="trip-announcements"></div>
    `;

    loadTripAnnouncements(false);
    const status = reg_status === "active" ? "Registered" : "Unregistered";
    const waiverBtn = document.getElementById("view-waiver-btn-registered");
    const waiverText = document.getElementById("waiver-text");

    waiverText.textContent = trip.waiver || "No waiver provided.";

    waiverBtn.addEventListener("click", () => {
        waiverText.hidden = !waiverText.hidden;

        waiverBtn.textContent = waiverText.hidden
            ? "View Waiver"
            : "Hide Waiver";
    });
    const paid = user_paid ? "Paid" : "Unpaid";
    const payBtn = document.getElementById("pay-now-btn");
    if(trip.payment_link && !user_paid && Number(trip.cost)>0){
        
        payBtn.hidden =false;
        payBtn.onclick = () => {
                const url = new URL(trip.payment_link);

                if (url.protocol !== "https:") {
                    alert("Invalid payment link");
                    return;
                }

                window.open(
                    url.href,
                    "_blank",
                    "noopener,noreferrer"
                );
        };
    }else{
        payBtn.hideen=true;
    }

    document.getElementById("trip-home-right").innerHTML = `
        <h2 class="form-title">Your Registration</h2>
        <div class="stat-box">
            <div class="stat-label">Status</div>
            <div class="stat-value">${status}</div>
        </div>
        <div class="stat-box">
            <div class="stat-label">Fee</div>
            <div class="stat-value">$${Number(trip.cost).toFixed(2)} · ${paid}</div>
        </div>
        <div class="stat-box">
            <div class="stat-label">Role</div>
            <div class="stat-value">Participant</div>
        </div>
    `;

    leave_trip_btn.addEventListener("click", async () => {
        try {
            const res = await fetch("/registrations/" + String(user_reg_id), { method: "DELETE" });
            const data = await res.json();
            console.log(data.message);
            window.location.href = "my_trips.html";
        } catch (error) {
            console.error(error);
        }
    });
}

async function renderRoster() {
    const response = await fetch(
        `/registrations/full?programId=${programId}`,
        {
            credentials: "include"
        }
    );

    if (!response.ok) {
        console.error("Failed to fetch registrations:", response.status);
        return;
    }

    const registrations = await response.json();

    

    let table_container = document.getElementById("rosterBody");
    table_container.innerHTML = "";
    let count =0;

    for (const registration of registrations){
        const r_pid = registration.program_id;
        if ((Number(programId) === Number(r_pid))&&(registration.status==="active")) {
            let reg_user = registration.user_id;
            const u_response = await fetch(`/users/${reg_user}`, {
                credentials: "include"
            });
            if (!u_response.ok) {
                const text = await u_response.text();
                console.error("Server error:", u_response.status, text);
                return;
            }
            let user = await u_response.json();
             let s_response = await fetch(`/users/${reg_user}/sensitive`, {
                credentials: "include"
            });
            if (!s_response.ok) {
                const text = await s_response.text();
                console.error("Sensitive info fetch failed:", s_response.status, text);
                return;
            }
            let user_info = await s_response.json();

            const row = document.createElement("tr");
            const first = user.first_name ?? "";
            const last = user.last_name ?? "";
            const initials = ((first[0] ?? "") + (last[0] ?? "")).toUpperCase() || "?";

            row.innerHTML = `
                <td>
                    <div class="org-person">
                        <div class="org-person-avatar">${escapeHtml(initials)}</div>
                        <div class="org-person-info">
                            <div class="org-person-name">${escapeHtml(first)} ${escapeHtml(last)}</div>
                            <div class="org-person-meta">${escapeHtml(user.email ?? "")}</div>
                        </div>
                    </div>
                </td>
                <td>${cell(user_info.dietary_restrictions)}</td>
                <td>${cell(user_info.medical_info)}</td>
                <td>
                    ${cell(user_info.emergency_contact_name)}
                    ${user_info.emergency_contact_phone ? `<div class="org-person-meta">${escapeHtml(user_info.emergency_contact_phone)}</div>` : ""}
                </td>
            `;

            

            table_container.appendChild(row);
            count++;
        }
     }
     document.getElementById("roster-empty").style.display =
    count === 0 ? "block" : "none";

        document.getElementById("rosterTable").style.display =
            count === 0 ? "none" : "table";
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
    btn.textContent = "Posting…";

    try {
        const { ok, data } = await postAnnouncement(programId, subject, message);
        if (ok) {
            statusEl.textContent = `Posted and emailed to ${data.sent ?? 0} participant${data.sent === 1 ? "" : "s"}.`;
            statusEl.style.color = "#2e7d32";
            document.getElementById("announce-subject").value = "";
            document.getElementById("announce-message").value = "";
            setTimeout(() => { statusEl.textContent = ""; }, 5000);
        } else {
            statusEl.textContent = data.message || "Failed to post.";
            statusEl.style.color = "#b23b3b";
        }
    } catch (err) {
        console.error(err);
        statusEl.textContent = "Could not reach server.";
        statusEl.style.color = "#b23b3b";
    } finally {
        btn.disabled = false;
        btn.textContent = "Post Announcement";
    }
}

//announcements list on the trip page (leaders also get a delete button on each one)
async function loadTripAnnouncements(isLeader) {
    await announcementsReady;
    renderTripAnnouncements(isLeader);

    markTripAnnouncementsRead(programId);
    //^^opening the trip page counts as reading its announcements (they stay highlighted until you leave)

    document.addEventListener("announcements:updated", () => renderTripAnnouncements(isLeader));

    document.getElementById("trip-announcements").addEventListener("click", async (e) => {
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

function renderTripAnnouncements(isLeader) {
    const list = document.getElementById("trip-announcements");
    const tripAnnouncements = getTripAnnouncements(programId);

    if (tripAnnouncements.length === 0) {
        list.innerHTML = `<p class="announcement-empty">No announcements for this trip yet.</p>`;
        return;
    }

    list.innerHTML = tripAnnouncements.map(a => `
        <div class="announcement-item ${a.is_read ? "" : "unread"}">
            <div class="announcement-top">
                 <div class="announcement-content">
                    <h3>${escapeHtml(a.subject)}</h3>
                    <p>${escapeHtml(a.message)}</p>
                </div>
                ${isLeader ? `<button class="btn-danger announcement-delete" type="button" data-id="${Number(a.announcement_id)}">Delete</button>` : ""}
            </div>
            <span class="announcement-date">
                ${formatAnnouncementDate(a.created_at)}
                &nbsp;•&nbsp;
                ${escapeHtml(a.program_name)}
            </span>
        </div>
    `).join("");
}

function cell(val){
    return val ? escapeHtml(val) : `<span class="org-table-muted">—</span>`;
}

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

 



function formatDateRange(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const startMonth = start.toLocaleString("default", { month: "long" });
    const endMonth = end.toLocaleString("default", { month: "long" });

    const startDay = start.getDate();
    const endDay = end.getDate();

    if (startMonth === endMonth) {
      if(startDay===endDay){
        return `${startMonth} ${startDay}`;
      }else{
        return `${startMonth} ${startDay+1}–${endDay+1}`;
      }
    } else {
        return `${startMonth} ${startDay} – ${endMonth} ${endDay}`;
    }
};