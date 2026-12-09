const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
console.log("Trip ID:", programId);
const programName = params.get("name");
console.log(programName);

document.addEventListener("DOMContentLoaded", async ()=>{
    if (!(await checkOrgOrLeader())) return;
    loadRegistrations();
});

async function loadRegistrations(){
    const response = await fetch("/registrations/full");
    const registrations = await response.json();

    document.getElementById("trip-title").textContent = programName || "Trip Roster";
    document.getElementById("manage-trip-link").href = `trip_detail.html?id=${encodeURIComponent(programId)}`;

    let table_container = document.getElementById("rosterBody")
    table_container.innerHTML = ""
    let count = 0;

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
                <td>${cell(user_info.medical_information)}</td>
                <td>
                    ${cell(user_info.emergency_contact_name)}
                    ${user_info.emergency_contact_phone ? `<div class="org-person-meta">${escapeHtml(user_info.emergency_contact_phone)}</div>` : ""}
                </td>
                <td style="text-align:right;"><button class="btn-danger btn-sm" type="button">Remove</button></td>
            `;

            const button = row.querySelector("button");

            button.addEventListener("click", async() => {
                if (!confirm(`Remove ${first} ${last} from this trip?`)) return;
                try{

                    const res = await fetch(`/registrations/${registration.registration_id}`, {
                        method: "DELETE"
                    });
                    if (res.ok) {
                        loadRegistrations();
                    } else {
                        alert("Failed to remove participant.");
                    }

                }catch(error){
                    console.log(error);
                }
            });

            table_container.appendChild(row);
            count++;
        }
     }

    document.getElementById("roster-count").textContent =
        `${count} ${count === 1 ? "participant" : "participants"} registered`;
    document.getElementById("roster-empty").style.display = count === 0 ? "" : "none";
    document.getElementById("rosterTable").style.display = count === 0 ? "none" : "";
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
