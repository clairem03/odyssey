const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
console.log("Trip ID:", programId);
const programName = params.get("name");
console.log(programName);

document.addEventListener("DOMContentLoaded", ()=>{
    const manageLink = document.getElementById("manage-trip-link");
    if (programId) manageLink.href = `trip_detail.html?id=${encodeURIComponent(programId)}`;
    else manageLink.hidden = true;

    loadRegistrations();
});

async function loadRegistrations(){
    const response = await fetch("/registrations/full");
    const registrations = await response.json();

    let trip_title = document.getElementById("trip-title");
    trip_title.textContent = programName || "Trip Roster";
    if (programName) document.title = `Odyssey | ${programName} roster`;
    let row_count = 0;

    let table_container = document.getElementById("rosterBody")
    table_container.innerHTML = ` `

     for (const registration of registrations){
        const r_pid = registration.program_id; 
        if ((Number(programId) === Number(r_pid))&&(registration.status==="active")) {
            let reg_user = registration.user_id;
            let u_response = await fetch("/users/"+String(reg_user));
            let user = await u_response.json();
            let s_response = await fetch("/users/"+String(reg_user)+"/sensitive");
            let user_info = await s_response.json();

            const row = document.createElement("tr");

            row.innerHTML = `
                <td class="cell-name">${cell(user.first_name)}</td>
                <td class="cell-name">${cell(user.last_name)}</td>
                <td>${cell(user.email)}</td>
                <td>${cell(user_info.dietary_restrictions)}</td>
                <td>${cell(user_info.medical_information)}</td>
                <td>${cell(user_info.emergency_contact_name)}</td>
                <td>${cell(user_info.emergency_contact_phone)}</td>
                <td class="cell-action"><button class="btn-danger btn-sm" type="button">Remove</button></td>
            `;

            const button = row.querySelector("button");

            button.addEventListener("click", async() => {
                if (!confirm(`Remove ${user.first_name ?? ""} ${user.last_name ?? ""} from this trip?`)) return;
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
            row_count++;

        }
     }

     // header subtitle + empty state
     document.getElementById("roster-sub").textContent =
        `${row_count} active ${row_count === 1 ? "registration" : "registrations"}`;
     document.getElementById("roster-empty").hidden = row_count > 0;
     document.querySelector(".table-wrap").hidden = row_count === 0;
};

// table cell text, escaped, with a dash when empty
function cell(value) {
    const v = value == null ? "" : String(value).trim();
    return v ? escapeHtml(v) : `<span class="cell-empty">—</span>`;
}