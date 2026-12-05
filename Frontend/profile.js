//profile javascript

const userId = localStorage.getItem("userId");
//^^id of user that is logged in, global variable

console.log("User ID:", userId);

document.addEventListener("DOMContentLoaded", async () => {
    const auth = await checkAuth();
    if (!auth) return;
    loadProfile();
    loadDefault();
    loadDeleteButton();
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

async function loadProfile(){
    try {
        const response = await fetch("/users/" + String(userId));
        const profile = await response.json();

        const initials = ((profile.first_name?.[0] ?? '') + (profile.last_name?.[0] ?? '')).toUpperCase();
        if (initials) {
            document.querySelectorAll('.avatar').forEach(el => { el.textContent = initials; });
            const profileInitials = document.getElementById('profile-initials');
            if (profileInitials) profileInitials.textContent = initials;
        }

        /*to display user information on the sidebar to the left */
        const profile_sidebar = document.getElementById("ur-profile");

        profile_sidebar.innerHTML = `
            <p class="profile-name">${profile.first_name} ${profile.last_name}</p>
            <p class="profile-email">${profile.email}</p>
        `;

        /*To display what user information is already saved*/
        const profile_change = document.getElementById("change-profile");

        profile_change.innerHTML = `
            <div>
                <label>First Name</label>
                <input type="text" id="first-name" value="${profile.first_name}" readonly/>
            </div>
            <div>
                <label>Last Name</label>
                <input type="text" id="last-name" value="${profile.last_name}" readonly />
            </div>
            <div>
                <label>Email</label>
                <input type="text" id="email" value="${profile.email}" readonly/>
            </div>
        `;
    } catch (err) {
        console.error("Failed to load profile:", err);
    }

    // Personal Info — Edit / Save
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

    // Tab switching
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

async function loadDefault(){
    try{
        const response_s = await fetch("/users/" + String(userId)+"/sensitive");
        const sensitive = await response_s.json();

       
        let   diet_restrict = sensitive.dietary_restrictions ?? "";
        let   medicalInfo = sensitive.medical_info ?? "";
        let   emergency_name = sensitive.emergency_contact_name ?? "";
        let   emergency_phone_num = sensitive.emergency_contact_phone ?? "";

        

        const default_change = document.getElementById("change-default");

        default_change.innerHTML = `
             <div>
                <label>Dietary Restrictions</label>
                <input type="text" id="dietary" value="${diet_restrict}" readonly />
            </div>
            <div>
                <label>Medical Considerations</label>
                <input type="text" id="medical" value="${medicalInfo}" readonly />
            </div>
            <div>
                <label>Emergency Contact Name</label>
                <input type="text" id="emergency-name" value="${emergency_name}" readonly />
            </div>
            <div>
                <label>Emergency Contact Phone</label>
                <input type="text" id="emergency-phone" value="${emergency_phone_num}" readonly />
            </div>
        `;
        

    }catch(error){
        console.log(error);
    }
    // Default Preferences — Edit / Save
    const editPrefsBtn = document.getElementById('edit-prefs-btn');
    const savePrefsBtn = document.getElementById('save-prefs-btn');
    const confirmPrefsMsg = document.getElementById('confirm-prefs-msg');
    const confirmPrefsYes = document.getElementById('confirm-prefs-yes');
    const confirmPrefsNo = document.getElementById('confirm-prefs-no');
    const prefsInputs = document.querySelectorAll('#default-preferences input');

    let diet_input, medical_input, eName, ePhone;

    editPrefsBtn.addEventListener('click', async function() {
        prefsInputs.forEach(input => input.removeAttribute('readonly'));
        editPrefsBtn.style.display = 'none';
        savePrefsBtn.style.display = 'inline';
    });
    savePrefsBtn.addEventListener('click', async function() {
        confirmPrefsMsg.style.display = 'inline';
        savePrefsBtn.style.display = 'none';
    });
    confirmPrefsNo.addEventListener('click', async function() {
        confirmPrefsMsg.style.display = 'none';
        savePrefsBtn.style.display = 'inline';
    });

    confirmPrefsYes.addEventListener('click', async function() {
        diet_input = document.getElementById("dietary").value;
        medical_input = document.getElementById("medical").value;
        eName = document.getElementById("emergency-name").value;
        ePhone = document.getElementById("emergency-phone").value;
        try {
           const response = await fetch("/users/" + String(userId) + "/sensitive", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    dietary_restrictions: diet_input,
                    medical_info: medical_input,
                    emergency_contact_name: eName,
                    emergency_contact_phone: ePhone
                })
            });

            if(response.ok){
                prefsInputs.forEach(input => input.setAttribute('readonly', true));
                confirmPrefsMsg.style.display = 'none';
                editPrefsBtn.style.display = 'inline';
                alert('Preferences saved!');
                loadDefault();
            }
            if(!response.ok){
                alert('Something went wrong'+response.error);
            }
        }catch(error){
            console.error(error);
            alert('Something went wrong'+response.error);
        }
       
    });

}

async function loadDeleteButton(){
    const deleteBtn = document.getElementById("delete-account-btn");
    const confirmDeleteBox = document.getElementById("confirm-delete-account");
    const confirmDeleteYes = document.getElementById("confirm-delete-yes");
    const confirmDeleteNo = document.getElementById("confirm-delete-no");

    deleteBtn.addEventListener('click', async function(){
        deleteBtn.style.display = "none";
        confirmDeleteBox.style.display = "inline";
    });

    confirmDeleteNo.addEventListener('click', async function (){
        deleteBtn.style.display = "inline";
        confirmDeleteBox.style.display = "none";
    });

    confirmDeleteYes.addEventListener('click', async function() {
        try{
            const response = await fetch("/users/" + String(userId),{
                method:  "DELETE"
            });
            const deleteres = await response.json();

            if(deleteres.message==="User deleted"){
                alert('Account Successfully deleted');
                window.location.href = "./login.html";
            }
            else{
                console.log(deleteres);
                alert('Trouble deleting your account');
            }

        }catch(error){
            console.error(error);
            alert('Something went wrong'+response.error);
        }
    });
}

async function loadPasswordButton(){
    const savePasswordBtn = document.getElementById("save-password-btn");
    savePasswordBtn.addEventListener("click", changePassword);
};

async function changePassword() {
    const currentPassword = document.getElementById("current-password").value;
    const newPassword = document.getElementById("new-password").value;
    const confirmPassword = document.getElementById("confirm-password").value;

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
            document.getElementById("current-password").value = "";
            document.getElementById("new-password").value = "";
            document.getElementById("confirm-password").value = "";
        }

    } catch (error) {
        console.error(error);
        alert("Failed to change password.");
    }
}

async function loadLogoutButton(){
    const logoutBtn = document.getElementById("logout-btn");
    const confirmLogout = document.getElementById("confirm-logout-account");
    const confirmLogoutYes = document.getElementById("confirm-logout-yes");
    const confirmLogoutNo = document.getElementById("confirm-logout-no");

    logoutBtn.addEventListener('click', async function(){
        logoutBtn.style.display = "none";
        confirmLogout.style.display = "inline";

    });

    confirmLogoutNo.addEventListener('click', async function(){
        logoutBtn.style.display = "inline";
        confirmLogout.style.display = "none";
    });
    
    confirmLogoutYes.addEventListener('click', async function (){
        try{
            const reponse = await fetch("/users/logout",{
                method: "POST",
                credentials: "include"
            });
            const logoutresponse = await reponse.json();

            if (logoutresponse.message=="Logged out"){
                window.location.href="./login.html";
            }else{
                alert("trouble logging out");
            }
            
        }catch(error){
            alert(error);
            console.log(error);
        }
    });
}


  

  

  
 

  

  
