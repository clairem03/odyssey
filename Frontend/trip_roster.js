const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
console.log("Trip ID:", programId);
const programName = params.get("name");
console.log(programName);

document.addEventListener("DOMContentLoaded", async ()=>{
    await checkOrg();
    loadRegistrations();
});

async function loadRegistrations(){
    const response = await fetch("/registrations/full");
    const registrations = await response.json();

    let trip_title = document.getElementById("trip-title");
    trip_title.innerHTML = ` ${programName}`;
    
    let table_container = document.getElementById("rosterBody")
    table_container.innerHTML = ` `

     for (const registration of registrations){
        const r_pid = registration.program_id; 
        if ((Number(programId) === Number(r_pid))&&(registration.status==="active")) {
            let reg_user = registration.user_id;
            const u_response = await fetch(`/users/${reg_user}`, {
                credentials: "include"
            });
            if (!u_response.ok) {
                const text = await response.text();
                console.error("Server error:", response.status, text);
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

            row.innerHTML = `
                <td><button class="btn">Delete Registered User</button></td>
                <td>${user.first_name ?? ""}</td>
                <td>${user.last_name ?? ""}</td>
                <td>${user.email ?? ""}</td>
                <td>${user_info.dietary_restrictions ?? ""}</td>
                <td>${user_info.medical_information ?? ""}</td>
                <td>${user_info.emergency_contact_name ?? ""}</td>
                <td>${user_info.emergency_contact_phone ?? ""}</td>
            `;

            const button = row.querySelector("button");

            button.addEventListener("click", async() => {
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

        }
     }
};