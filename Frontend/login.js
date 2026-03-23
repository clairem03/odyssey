const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");
const register_container = document.getElementById("reg-container");
const login_container = document.getElementById("log-container");
const register_btn = document.getElementById("register-btn");
const login_btn = document.getElementById("login-btn");


loginTab.onclick = () => {
    loginTab.classList.add("active");
    registerTab.classList.remove("active");
    register_container.style.display = "none";
    login_container.style.display = "block";
};

registerTab.onclick = () => {
    registerTab.classList.add("active");
    loginTab.classList.remove("active");
    register_container.style.display = "block";
    login_container.style.display = "none";
};

register_btn.addEventListener("click", async function(e){
    let first_n = document.getElementById("first-name").value;
    let last_n = document.getElementById("last-name").value;
    let email_v = document.getElementById("email").value;
    let password = document.getElementById("password").value;
    try {
        const response = await fetch("http://sddec26-08.ece.iastate.edu:3001/users", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                first_name:first_n,
                last_name: last_n,
                email: email_v,
            })
        });

        const text = await response.json();

        if (response.ok) {
            
            console.log(text);
        } else {
            
            console.log(response.status);
        }
    }catch (error) {
        console.error(error);
        
    }
    
});

login_btn.addEventListener("click", async function(e){
    let email_l  = document.getElementById("email-l").value
    try{
        const response = await fetch("http://sddec26-08.ece.iastate.edu:3001/users");

        const users = await response.json();

        const user = users.find(u => u.email === email_l);
        

        if (user) {
        console.log("User found:", user);
        const userId = user.user_id;
        console.log("User ID:", userId);
         window.location.href = `browse_trips.html?user_id=${userId}`;
        } else {
            console.log("Email not found");
        }

    }catch (error) {
        console.error(error);
    }
});


