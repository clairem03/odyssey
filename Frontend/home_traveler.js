const userId = localStorage.getItem("userId");

document.addEventListener("DOMContentLoaded", async () => {
    const auth = await checkAuth();
    if (!auth) return;
    loadhomepage();
});

async function loadhomepage(){
    const response = await fetch("/users/"+String(userId));
    const user = await response.json();
    let title = document.getElementById("home-travel-title");
    title.innerHTML=`Welcome back, ${user.first_name}`

    

};