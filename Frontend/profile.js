//profile javascript

const userId = localStorage.getItem("userId");
//^^id of user that is logged in, global variable

console.log("User ID:", userId);

document.addEventListener("DOMContentLoaded", () => {
    loadProfile();
});

async function loadProfile(){
    // TODO: once backend is confirmed working, this function will overwrite the hardcoded
    // values in #ur-profile (sidebar) and #change-profile (personal info form).
    // At that point, remove the hardcoded HTML in those two sections of profile.html.
    try {
        const response = await fetch("http://sddec26-08.ece.iastate.edu:3000/users/" + String(userId));
        const profile = await response.json();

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
                <input type="text" id="first-name" value="${profile.first_name}" />
            </div>
            <div>
                <label>Last Name</label>
                <input type="text" id="last-name" value="${profile.last_name}" />
            </div>
            <div>
                <label>Email</label>
                <input type="text" id="email" value="${profile.email}" />
            </div>
        `;
    } catch (err) {
        console.error("Failed to load profile:", err);
    }
}
