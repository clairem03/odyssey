const userId = localStorage.getItem("userId");

document.addEventListener("DOMContentLoaded", () => {
    loadhomepage();
});

async function loadhomepage(){
    const response = await fetch("http://sddec26-08.ece.iastate.edu:8080/users/"+String(userId));
    const user = await response.json();
    let title = document.getElementById("home-travel-title");
    title.innerHTML=`Welcome back, ${user.first_name}`

    

};