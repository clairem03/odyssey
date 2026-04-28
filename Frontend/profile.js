//profile javascript
//TODO: needs code to change user information

const userId = localStorage.getItem("userId");
//^^id of user that is logged in, global variable

console.log("User ID:", userId);

const banner = document.getElementById("p-info-banner");
const REDIRECT_DELAY_MS = 1500;

function showBanner(message, type) {
    // type: "success" | "error" | "info"
    banner.className = `auth-banner ${type}`;
    banner.innerHTML = `
        <span>${escapeHtml(message)}</span>
        <button class="banner-close" type="button" aria-label="Dismiss">×</button>
    `;
    banner.style.display = "block";
    banner.querySelector(".banner-close").addEventListener("click", clearBanner);
}

function clearBanner() {
    banner.style.display = "none";
    banner.textContent = "";
}

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

document.addEventListener("DOMContentLoaded", () => {
    loadProfile();
});

document.addEventListener("DOMContentLoaded", () => {
  const role = localStorage.getItem("role");
  const homeLink = document.getElementById("home-link");

  if (!homeLink) return;

  if (role === "admin") {
    homeLink.href = "organization_home.html";
  } else {
    homeLink.href = "home_traveler.html";
  }
});

async function loadProfile(){
    clearBanner();
    const response  = await fetch("/users/"+String(userId));
    const profile = await response.json();
    
    /*to display user information on the sidebar to the left */
    const profile_sidebar = document.getElementById("ur-profile");

    profile_sidebar.innerHTML = `
        <p class="profile-name">${profile.first_name} ${profile.last_name}</p>
        <p class="profile-email">${profile.email}</p>
    `
    /*To display what user information is already saved*/
    const profile_change = document.getElementById("change-profile");

    profile_change.innerHTML=`
        <div>
            <label>First Name</label>
            <input type="text" id="p-first-name" value="${profile.first_name}" />
        </div>
        <div>
            <label>Last Name</label>
            <input type="text" id="p-last-name" value="${profile.last_name}" />
        </div>
        <div>
            <label>Email</label>
            <input type="text" id="p-email" value="${profile.email}" />
        </div>
        <div>
            <label>Student ID</label>
            <input type="text" value="U0012345" />
        </div>

        <button class="btn" id="id-info-btn">Save</button>
    `
    let id_info_btn = document.getElementById("id-info-btn");
    id_info_btn.addEventListener("click", async function(e){
        clearBanner();
        const firstName = document.getElementById("p-first-name");
        const lastName = document.getElementById("p-last-name");
        const pEmail = document.getElementById("p-email");
        if (!firstName || !lastName || !pEmail) {
            showBanner("Please fill all fields", "error");
            return;
        }
        try {
            const response = await fetch("/user/"+String(userId), {
                method: "PUT",
                headers: {
                        "Content-Type": "application/json"
                },
                body: JSON.stringify({
                        user_id: userId,
                        first_name: firstName,
                        last_name: lastName,
                        email: pEmail
                })
            });
            showBanner("Profile successfully updated", "success");
        }catch(error){
            console.error(error);
            showBanner("Update failed", "error");
        }
    });

}
