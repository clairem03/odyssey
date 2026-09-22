const user_Id = localStorage.getItem("userId");

async function loadUserAvatar() {
    try {
        const response = await fetch("/users/" +String(user_Id), {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Could not get logged-in user");
        }

        const user = await response.json();

        const initials =
            user.first_name.charAt(0).toUpperCase() +
            user.last_name.charAt(0).toUpperCase();

        document.getElementById("profile-avatar").textContent = initials;

    } catch (error) {
        console.error("Error loading user:", error);
    }
}

loadCurrentUser();