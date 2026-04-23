//javascript for my trips page

const userId = localStorage.getItem("userId");
//^^id of user that is logged in, global variable

console.log("User ID:", userId);


document.addEventListener("DOMContentLoaded", () => {
    loadMyRegistrations();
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

async function loadMyRegistrations(){
    try{ 
        const response = await fetch("http://sddec26-08.ece.iastate.edu:8082/registrations/full");
        const registrations = await response.json();
       
       
        console.log(registrations);

        const subtitle = document.getElementById("my-trips-sub");
        let my_trips=0;
        //^^to get page's subtitle that tells how many trips are scheduled

        const trip_grid = document.getElementById("my-trip-grid");

        //add programs (trips)
        /*looping through registrations to find ones the current user's id matches 
        and a programs id matches*/
        for (const registration of registrations){
            const r_user = registration.user_id; 
                
            if ((Number(userId) === Number(r_user))&&(registration.status==="active")) {
                const pid = registration.program_id;
                let p_response = await fetch("http://sddec26-08.ece.iastate.edu:8082/programs/"+String(pid));
                let prog = await p_response.json();

                const card = document.createElement('article');
                card.classList.add("trip-card");

                let status_text = "Upcoming";
                let class_pill = "pill-open";
                let btn_class = "btn-primary";
                let button_text = "View Trip"

                const start = new Date(prog.start_date);
                const today = new Date();
                if(today>start){
                    status_text = "Past";
                    class_pill = "pill-full";
                    btn_class = "btn";
                    button_text = "View Summary"
                }
                let paid = "Paid";
                if(registration.paid==false){
                    paid = "Unpaid";
                };
                    //^if today's date is past the start date changes trip card accordingly

                card.innerHTML = `
                    <div class="trip-image"><img src="${prog.image_url}" alt="${prog.program_name}"></div>
                    <div class="trip-body">
                        <span class="pill ${class_pill}">${status_text}</span>

                        <h2 class="trip-title">${prog.program_name}</h2>
                        <p class="trip-meta">${formatDateRange(prog.start_date, prog.end_date)} · ${prog.category}</p>

                        <div class="trip-footer">
                            <span class="trip-price">${prog.cost} - ${paid}</span>
                            <button class="btn ${btn_class}" >${button_text}</button>
                        </div>
                    </div>
                `
                const button = card.querySelector("button");

                button.addEventListener("click", () => {
                    window.location.href = `trip_homepage.html?id=${pid}`;
                });
                    //^^code to bring user to the trip's homepage

                my_trips++; //to keep track how many trips 
                trip_grid.appendChild(card);
                    
            }
            
            
            subtitle.innerHTML = `${my_trips} ${my_trips === 1 ? "trip" : "trips"} scheduled`;
            //changes subtitle to the number of trips user has 


        };
    
    } catch (error) {
        console.error("Error loading programs:", error);
    }
};

function formatDateRange(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const startMonth = start.toLocaleString("default", { month: "long" });
    const endMonth = end.toLocaleString("default", { month: "long" });

    const startDay = start.getDate();
    const endDay = end.getDate();

    if (startMonth === endMonth) {
      if(startDay===endDay){
        return `${startMonth} ${startDay}`;
      }else{
        return `${startMonth} ${startDay}–${endDay}`;
      }
    } else {
        return `${startMonth} ${startDay} – ${endMonth} ${endDay}`;
    }
};