const userId = localStorage.getItem("userId");

console.log("User ID:", userId);

document.addEventListener("DOMContentLoaded", () => {
    loadProfile();
});

async function loadProfile(){
    const response  = await fetch("http://sddec26-08.ece.iastate.edu:3001/users/", Number(userId));
    const profile = await response.json();

    const profile_sidebar = document.getElementById("ur-profile");

    profile_sidebar.innerHTML = `
        <p class="profile-name">${profile.first_name} ${profile.last_name}</p>
        <p class="profile-email">${profile.email}</p>
    `
    const profile_change = document.getElementById("change-profile");

    profile_change.innerHTML=`
        <div>
            <label>First Name</label>
            <input type="text" value="${profile.first_name}" />
        </div>
        <div>
            <label>Last Name</label>
            <input type="text" value="${profile.last_name}" />
        </div>
        <div>
            <label>Email</label>
            <input type="text" value="${profile.email}" />
        </div>
        <div>
            <label>Student ID</label>
            <input type="text" value="U0012345" />
        </div>
    `

}
