const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");
const register_container = document.getElementById("reg-container");
const login_container = document.getElementById("log-container");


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

register_container.addEventListener("click", async function(e){
    let first_name = document.getElementById("first-name").value;
    let last_name = document.getElementById("last-name").value;
    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;
    console.log(first_name);
    console.log(last_name);
    console.log(email);
    console.log(password);
    try {
        const response = await fetch("http://localhost:3000/users", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                first_name,
                last_name,
                email,
                role: "participant"
            })
        });

        const data = await response.json();

        if (response.ok) {
            
            console.log(data);
        } else {
            
            console.log(failed);
        }
    }catch (error) {
        console.error(error);
        registerMessage.textContent = "Server error";
    }
    
});


