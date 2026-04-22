//js for login/signup page
//TODO: needs something to indicate to user they have successfully signed up
//Note: it only uses email to login not password right now

//buttons for toggling between login and register forms
const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");

//login and signup <forms>
const register_container = document.getElementById("reg-container");
const login_container = document.getElementById("log-container");

//buttons to login and regiser
const register_btn = document.getElementById("register-btn");
const login_btn = document.getElementById("login-btn");


//to toggle between login and signup
loginTab.onclick=() => {
    loginTab.classList.add("active");
    registerTab.classList.remove("active");
    register_container.style.display = "none";
    login_container.style.display = "block";
};

registerTab.onclick=() => {
    registerTab.classList.add("active");
    loginTab.classList.remove("active");
    register_container.style.display = "block";
    login_container.style.display = "none";
};

//register
register_btn.addEventListener("click", async function(e){
    let first_n = document.getElementById("first-name").value;
    let last_n = document.getElementById("last-name").value;
    let email_v = document.getElementById("email").value;
    let password_s = document.getElementById("password").value;
    try {
        const response = await fetch("http://sddec26-08.ece.iastate.edu:8082/users/register", {
            method: "POST", 
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                first_name:first_n,
                last_name: last_n,
                email: email_v,
                password: password_s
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

//login
login_btn.addEventListener("click", async function(e){
    let email_l  = document.getElementById("email-l").value;
    let password_l = document.getElementById("login-password").value;
    console.log(email_l);
    console.log(password_l);
    try{
        const response = await fetch("http://sddec26-08.ece.iastate.edu:8082/users/login",{
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email_l,
                password: password_l
            })
        });

        const user = await response.json();

       

        if (user.error) {
            console.log(user.error);
        } else {
            console.log("User found:", user);
            localStorage.setItem("userId", user.user.id);
            //sets a global variable that holds user_id

            const data = await checkAuth();
            console.log(data);

            if (!data) {
                window.location.href = "/login.html";
                return;
            }

            if (data.user.role === "admin") {
                console.log("admin");
                //window.location.href = "/organization_home.html";
            } else {
                console.log("not admin");
                //window.location.href = "/home_traveler.html";
            }
           
        }

    }catch (error) {
        console.error(error);
    }
});


