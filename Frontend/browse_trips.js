//javascript for browse trips page

const userId = localStorage.getItem("userId");
//^^id of user that is logged in, global variable

console.log("User ID:", userId);

document.addEventListener("DOMContentLoaded", () => {
    loadPrograms();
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

async function loadPrograms(){
    try{
        const response = await fetch("http://sddec26-08.ece.iastate.edu:8082/programs/");
        const programs = await response.json();
        const reg_response = await fetch("http://sddec26-08.ece.iastate.edu:8082/registrations/");
        const registrations = await reg_response.json();
        console.log(programs);
        console.log(registrations);

        const subtitle = document.getElementById("browse-trips-sub");
        let available_trips=0;
         //^^to get page's subtitle that tells how many trips are available

        const trip_grid = document.getElementById("browse-trip-grid");

        //add programs
        /*looping through every program if a registration's program_id matches the current program id and if current user 
        matches that registraion's user_id, means that user is already registered for the program and does not render it */
        programs.forEach(program=>{
            const pid = program.program_id;
            console.log(pid);
            let userReg = false;

            registrations.forEach(reg => {
                const r_pid = reg.program_id;
                const r_user = reg.user_id;
                
                if (Number(pid) === Number(r_pid) && Number(userId) === Number(r_user)) {
                    userReg = true; //to indicate if user is registered
                    console.log(userReg);
                }
            });
           
            if (!userReg){
                const card = document.createElement('article');
                card.classList.add("trip-card");

                //calculates trips duration
                const startDate = new Date(program.start_date);
                const endDate = new Date(program.end_date);
                const diffTime = endDate - startDate; // milliseconds
                const diffDays = diffTime / (1000 * 60 * 60 * 24);

                //to see how many people are are registered for program
                const r_count = registrations.filter(reg => reg.program_id === program.program_id).length;
                
                //to see if the maximum amount of people have already registered
                let status = "open";
                let class_pill = "pill-open";
                if(r_count===program.max_participants ){  
                    status = "closed";
                    class_pill = "pill-full";
                }

                //percentage of how many people are already registered
                const fill_width = (r_count/program.max_participants)*100;

                card.innerHTML = `
                    <div class="trip-image"> <img src="${program.image_url}" alt="${program.program_name}"></div>
                    <div class="trip-body">
                        <span class="pill ${class_pill}">${status}</span>

                        <h2 class="trip-title">${program.program_name}</h2>
                        <p class="trip-meta">${diffDays+1} day - ${program.category}</p>

                        <p class="trip-spots">Spots: ${r_count} / ${program.max_participants}</p>

                        <div class="progress-track">
                            <div class="progress-fill" style="width: ${fill_width}%"></div>
                        </div>

                        <div class="trip-footer">
                            <span class="trip-price">$${program.cost} / person</span>
                            <button class="btn btn-primary" >Register</button>
                        </div>
                    </div>
                `
           
                const button = card.querySelector("button");

                button.addEventListener("click", () => {
                    window.location.href = `trip_homepage_register.html?id=${pid}`;
                });
           
                available_trips++;
                trip_grid.appendChild(card);
            }
            //^^does not added card to trip grid if user is already register for trip

           

            //^^code to bring user to the trip's homepage to register 




        });

        subtitle.innerHTML = `Spring 2026 · ${available_trips} ${available_trips === 1 ? "trip" : "trips"} available`;
        // adds how many available trips there are 

        
    
    } catch (error) {
        console.error("Error loading programs:", error);
    }
};

