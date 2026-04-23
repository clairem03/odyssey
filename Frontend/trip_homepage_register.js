//javascript for trip homepage before user has registered

const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
//^^gets trip id of trip that was click on (program=trip)

console.log("Trip ID:", programId);

const userId = localStorage.getItem("userId");
//^^id of user that is logged in, global variable

const trip_reg_btn = document.getElementById("home-reg-btn");

document.addEventListener("DOMContentLoaded", () => {
    loadtriphomeWreg();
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

async function loadtriphomeWreg(){
    try{
        const response = await fetch("http://sddec26-08.ece.iastate.edu:8082/programs/"+String(programId));
        const trip = await response.json();
        const reg_response = await fetch("http://sddec26-08.ece.iastate.edu:8082/registrations");
        const registrations = await reg_response.json();
        console.log(trip);


        const startDate = new Date(trip.start_date);
        const endDate = new Date(trip.end_date);

        const diffTime = endDate - startDate; // milliseconds
        const diffDays = diffTime / (1000 * 60 * 60 * 24);

        const r_count = registrations.filter(reg => reg.program_id === trip.program_id).length;
        
        let status = "open";
        let class_pill = "pill-open";
        if(r_count===trip.max_participants ){  
          status = "closed";
          class_pill = "pill-full";
        }
        const fill_width = (r_count/trip.max_participants)*100;

        const trip_image_container = document.getElementById("trip-hero-image");
        trip_image_container.innerHTML=`
          <img src="${trip.image_url}" alt="${trip.program_name}">
        `

        const trip_content_container = document.getElementById("trip-left-prereg");

        trip_content_container.innerHTML=`
          <div class="trip-tags">
            <span class="pill ${class_pill}">${status}</span>
            <span class="pill pill-gray">${trip.category}</span>
          </div>

          <h1 class="trip-h1">${trip.program_name}</h1>
          <p class="trip-organizer">Organized by Rec Dept · Led by T. Wilson</p>

          <div class="trip-stats">
            <div class="stat-box">
              <div class="stat-label">Date</div>
              <div class="stat-value">${formatDateRange(trip.start_date, trip.end_date)}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Duration</div>
              <div class="stat-value">${diffDays+1} ${diffDays+1 === 1 ? "day" : "days"}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Cost</div>
              <div class="stat-value">$${trip.cost} / person</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Capacity</div>
              <div class="stat-value">${r_count} / ${trip.max_participants} spots</div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${fill_width}%"></div>
              </div>
            </div>
          </div>
      

          <h2 class="trip-h2">About This Trip</h2>
          <div class="about-box">
           ${trip.description}
          </div>
        `

    }catch (error) {
        console.error(error);
    }
};

trip_reg_btn.addEventListener("click", async function(e){
  try {
        const response = await fetch("http://sddec26-08.ece.iastate.edu:8082/registrations", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                user_id: userId,
                program_id: programId,
                status: "active"
            })
        });

        const text = await response.json();

        if (response.ok) {
           
            console.log(text);
             window.location.href = `trip_homepage.html?id=${programId}`;
        } else {
            
            console.log(response.status);
        }
    }catch (error) {
        console.error(error);
        
    }
        
});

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
        return `${startMonth} ${startDay+1}–${endDay+1}`;
      }
    } else {
        return `${startMonth} ${startDay} – ${endMonth} ${endDay}`;
    }
};