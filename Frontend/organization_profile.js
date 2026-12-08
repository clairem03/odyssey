// organization profile javascript - org leader version of profile.js
// Loads basic user info + organization info, plus dashboard "at a glance" stats.
// Different from profile.js: no trip-participant preferences (dietary/medical/
// emergency contact); instead loads role-specific organization info.

const userId = localStorage.getItem("userId");
console.log("User ID:", userId);

// Hold the user's current role so PUT /users/:id doesn't NULL it out
// (same gotcha as profile.js - backend overwrites all four columns).
let currentRole = null;

document.addEventListener("DOMContentLoaded", async () => {
    // If a non-admin somehow lands here, send them to the regular profile page
    // const role = localStorage.getItem("role");
    // if (role !== "admin") {
    //     window.location.href = "profile.html";
    //     return;
    // }
    await checkOrg();
    if (!userId) {
        showStatus("Not logged in. Please log in again.", true);
        return;
    }

    loadUserAvatar();
    loadProfile();
    loadOrgInfo();
    loadDashboardStats();
    loadLogoutButton();
    loadPasswordButton();

    
});

async function loadUserAvatar() {
    try {
        const response = await fetch("/users/"+String(userId), {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Could not get logged-in user");
        }

        const user = await response.json();
        console.log("user data:", user);

        const initials =
            user.first_name.charAt(0).toUpperCase() +
            user.last_name.charAt(0).toUpperCase();

        document.getElementById("profile-avatar").textContent = initials;
        document.getElementById("profile-initials").textContent=initials;

    } catch (error) {
        console.error("Error loading user:", error);
    }
}

async function loadProfile() {
    try {
        // Fetch basic user info and org info in parallel.
        // /users/:id/organization is a NEW endpoint - tolerates 404 for now
        // so a leader without org info filled in yet still sees the form.
        const [user, org] = await Promise.all([
            fetch(`/users/${userId}`,       { credentials: "include" }),
            fetch(`/organizations/me`,      { credentials: "include" })
        ]);
        const userRes = await user.json();
        const orgRes  = await org.json();
        console.log("userRes:", userRes);
        console.log("orgRes:", orgRes);

        if (!user.ok) {
            showStatus("Could not load your profile.", true);
        } else if (!org.ok) {
            showStatus("Could not load your organization info.", true);
        } else {

        //sidebar
        const profile_sidebar = document.getElementById("ur-profile");
        profile_sidebar.innerHTML= `
            <p class="profile-user">${userRes.first_name} ${userRes.last_name}</p>
            <p class ="profile-name">${orgRes.name}</p>
            <p class="profile-email">${userRes.email}</p>
        `;


        const profile_change = document.getElementById("change-profile");
        profile_change.innerHTML = `
            <div>
                <label>First Name</label>
                <input type="text" id="first-name" value="${userRes.first_name}" readonly/>
            </div>
            <div>
                <label>Last Name</label>
                <input type="text" id="last-name" value="${userRes.last_name}" readonly />
            </div>
            <div>
                <label>Email</label>
                <input type="text" id="email" value="${userRes.email}" readonly/>
            </div>
        `;

        } // end else

    } catch (err) {
        console.error(err);
        showStatus("Could not reach the server.", true);
    }

    const editProfileBtn = document.getElementById('edit-profile-btn');
    const saveProfileBtn = document.getElementById('save-profile-btn');
    const noFillMsg = document.getElementById('no-fill-msg');
    const confirmMsg = document.getElementById('confirm-msg');
    const confirmYes = document.getElementById('confirm-yes');
    const confirmNo = document.getElementById('confirm-no');
    const profileInputs = document.querySelectorAll('#change-profile input');

    let firstName, lastName, email_p;

    editProfileBtn.addEventListener('click', async function() {
        profileInputs.forEach(input => input.removeAttribute('readonly'));
        editProfileBtn.style.display = 'none';
        saveProfileBtn.style.display = 'inline';
    });

    saveProfileBtn.addEventListener('click', async function() {
        firstName = document.getElementById("first-name").value.trim();
        lastName = document.getElementById("last-name").value.trim();
        email_p = document.getElementById("email").value.trim();
        if (!firstName || !lastName || !email_p) {
            noFillMsg.style.display = 'inline'
            return;
        }
        confirmMsg.style.display = 'inline';
        saveProfileBtn.style.display = 'none';
        noFillMsg.style.display = 'none';
        
    });

    confirmNo.addEventListener('click', async function() {
        confirmMsg.style.display = 'none';
        saveProfileBtn.style.display = 'inline';
    });

    confirmYes.addEventListener('click', async function() {
        
        try {
            const response = await fetch("/users/"+String(userId), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    first_name: firstName,
                    last_name:  lastName,
                    email:      email_p,
                    role: "participant"
                })
            });

            if(response.ok){
                profileInputs.forEach(input => input.setAttribute('readonly', true));
                confirmMsg.style.display = 'none';
                editProfileBtn.style.display = 'inline';
                alert('Changes saved!');
                loadProfile();
            }
            if(!response.ok){
                alert('Something went wrong'+response.error);
            }
        }catch(error){
            console.error(error);
            
        }
        
    });

    const tabLinks = document.querySelectorAll('.tab-link');
    const tabSections = document.querySelectorAll('.profile-tab');

    tabLinks.forEach(link => {
        link.addEventListener('click', () => {
        tabLinks.forEach(l => l.classList.remove('active'));
        tabSections.forEach(s => s.style.display = 'none');
        link.classList.add('active');
        document.getElementById(link.dataset.tab).style.display = 'block';
        });
    });

}

async function loadOrgInfo(){
    let orgId;
    try{
        const orgRes = await fetch(`/organizations/me`, { credentials: "include" });
        const orgData = await orgRes.json();
        orgId = orgData.organization_id;
        const orgInfoDiv = document.getElementById("change-org-info");
        orgInfoDiv.innerHTML = `
            <div>
                <label for="org-name">Organization Name</label>
                <input type="text" id="org-name" value="${orgData.name}" readonly />
            </div>
            <div>
                <label for="org-description">Description</label>
                <textarea id="org-description" readonly>${orgData.description}</textarea>
            </div>
        `;
   }catch(error){
        console.log(error);
   }
    const editOrgBtn = document.getElementById('edit-org-btn');
    const saveOrgBtn = document.getElementById('save-org-btn');
    const confirmOrgMsg = document.getElementById('confirm-org-msg');
    const noFillOrgMsg = document.getElementById('no-fill-org-msg');
    const confirmOrgYes = document.getElementById('confirm-org-yes');
    const confirmOrgNo = document.getElementById('confirm-org-no');
    const orgInputs = document.querySelectorAll('#change-org-info input, #change-org-info textarea');
    let orgName, orgDescription;
    editOrgBtn.addEventListener('click', async function() {
            orgInputs.forEach(input => input.removeAttribute('readonly'));
            editOrgBtn.style.display = 'none';
            saveOrgBtn.style.display = 'inline';
    });

    saveOrgBtn.addEventListener('click', async function() {
        orgName = document.getElementById("org-name").value.trim();
        orgDescription = document.getElementById("org-description").value.trim();
        if (!orgName || !orgDescription) {
            noFillOrgMsg.style.display = 'inline'
            return;
        }
        confirmOrgMsg.style.display = 'inline';
        saveOrgBtn.style.display = 'none';
        noFillOrgMsg.style.display = 'none';
        
    });
    
    confirmOrgNo.addEventListener('click', async function() {
        confirmOrgMsg.style.display = 'none';
        saveOrgBtn.style.display = 'inline';
    });

     confirmOrgYes.addEventListener('click', async function() {
    
        try {
            const response = await fetch("/organizations/"+String(orgId), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: orgName,
                    description: orgDescription
                })
            });

            if(response.ok){
                orgInputs.forEach(input => input.setAttribute('readonly', true));
                confirmOrgMsg.style.display = 'none';
                editOrgBtn.style.display = 'inline';
                alert('Changes saved!');
                (loadOrgInfo());
            }
            if(!response.ok){
                alert('Something went wrong'+response.error);
            }
        }catch(error){
            console.error(error);
            
        }
        
    }); 


}

async function loadDashboardStats() {
    try {
        const [progRes, regRes] = await Promise.all([
            fetch(`/programs/mine`, { credentials: "include" }),
            fetch(`/registrations/`, { credentials: "include" })
        ]);

        if (!progRes.ok) return;

        const programs      = await progRes.json();
        const allRegs       = regRes.ok ? await regRes.json() : [];

        const today      = new Date();
        const programIds = new Set(programs.map(p => p.program_id));
        const orgRegs    = allRegs.filter(r => programIds.has(r.program_id));

        const activeCount  = programs.filter(p => new Date(p.end_date) >= today).length;
        const totalRegs    = orgRegs.length;
        const formsPending = orgRegs.filter(r => !r.paid || !r.waiver).length;

        document.getElementById("stat-trips-created").textContent =
            `${programs.length} ${programs.length === 1 ? "trip" : "trips"}`;
        document.getElementById("stat-active-trips").textContent =
            `${activeCount} active`;
        document.getElementById("stat-total-regs").textContent =
            `${totalRegs} ${totalRegs === 1 ? "person" : "people"}`;
        document.getElementById("stat-forms-pending").textContent =
            `${formsPending} pending`;

        renderOrgTrips(programs, orgRegs);

    } catch (err) {
        console.error("Stats load failed:", err);
    }
}

function renderOrgTrips(programs, registrations) {
    const container = document.getElementById("org-trip-list");
    if (!container) return;

    if (programs.length === 0) {
        container.innerHTML = '<p class="org-empty">No trips created yet.</p>';
        return;
    }

    container.innerHTML = "";
    const today = new Date();

    programs.forEach(p => {
        const regCount     = registrations.filter(r => r.program_id === p.program_id).length;
        const pendingCount = registrations.filter(r => r.program_id === p.program_id && (!r.paid || !r.waiver)).length;
        const isActive     = new Date(p.end_date) >= today;
        const startLabel   = new Date(p.start_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

        const row = document.createElement("div");
        row.className = "org-trip-list-row";
        row.innerHTML = `
            <div>
                <strong style="font-size:14px;">${p.program_name}</strong>
                <p>${startLabel} · ${p.category || "Outdoor"} · $${p.cost}</p>
            </div>
            <div class="org-trip-list-right">
                <span class="org-pill ${isActive ? "org-pill-green" : ""}">${isActive ? "Active" : "Past"}</span>
                <p>${regCount} / ${p.max_participants} registered${pendingCount > 0 ? ` · <span style="color:#b23b3b;">${pendingCount} pending</span>` : ""}</p>
            </div>
        `;
        row.addEventListener("click", () => {
            window.location.href = `trip_detail.html?id=${p.program_id}`;
        });
        container.appendChild(row);
    });
}

async function loadPasswordButton(){
    const savePasswordBtn = document.getElementById("save-password-btn-org");
    savePasswordBtn.addEventListener("click", changePassword);
    console.log("Change password function called");
};

async function changePassword() {
    const currentPassword = document.getElementById("current-password-org").value;
    const newPassword = document.getElementById("new-password-org").value;
    const confirmPassword = document.getElementById("confirm-password-org").value;

    if (!currentPassword || !newPassword || !confirmPassword) {
        alert("Please fill in all password fields.");
        return;
    }

    if (newPassword !== confirmPassword) {
        alert("New passwords do not match.");
        return;
    }

    if (newPassword.length < 8) {
        alert("Password must be at least 8 characters long.");
        return;
    }

    try {
        const response = await fetch(`/users/${userId}/change-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
                current_password: currentPassword,
                new_password: newPassword
            })
        });

        const data = await response.json();

        alert(data.message);

        if (response.ok) {
            document.getElementById("current-password-org").value = "";
            document.getElementById("new-password-org").value = "";
            document.getElementById("confirm-password-org").value = "";
        }

    } catch (error) {
        console.error(error);
        alert("Failed to change password.");
    }
}


function loadLogoutButton() {
    const logoutBtn        = document.getElementById("logout-btn");
    const confirmLogout    = document.getElementById("confirm-logout-account");
    const confirmLogoutYes = document.getElementById("confirm-logout-yes");
    const confirmLogoutNo  = document.getElementById("confirm-logout-no");

    logoutBtn.addEventListener("click", () => {
        logoutBtn.style.display  = "none";
        confirmLogout.style.display = "inline";
    });

    confirmLogoutNo.addEventListener("click", () => {
        logoutBtn.style.display  = "inline";
        confirmLogout.style.display = "none";
    });

    confirmLogoutYes.addEventListener("click", async () => {
        try {
            const res  = await fetch("/users/logout", { method: "POST" });
            const data = await res.json();
            if (data.message === "Logged out") {
                window.location.href = "./login.html";
            } else {
                alert("Trouble logging out.");
            }
        } catch (err) {
            alert(err);
            console.error(err);
        }
    });
}

// ---- helpers ----

function setValue(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val == null ? "" : val;
}

function getValue(id) {
    const el = document.getElementById(id);
    return el ? el.value : "";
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
