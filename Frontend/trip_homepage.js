//trip homepage javascript for after a user has registered

const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
//^^gets trip id of trip that was click on (program=trip)
console.log("Trip ID:", programId);

const userId = localStorage.getItem("userId");
const role = localStorage.getItem("role");
//^^id of user that is logged in, global variable
console.log("User ID:", userId);

const leave_trip_btn = document.getElementById("leave-trip-btn");

document.addEventListener("DOMContentLoaded", () => {
    loadTripHomePage();
});

document.addEventListener("DOMContentLoaded", () => {
  
  const homeLink = document.getElementById("home-link");

  if (!homeLink) return;

  if (role === "admin") {
    homeLink.href = "organization_home.html";
  } else {
    homeLink.href = "home_traveler.html";
  }
});

async function loadTripHomePage(){
    const response = await fetch("http://sddec26-08.ece.iastate.edu:8082/programs/"+String(programId));
    const trip = await response.json();
    const res = await fetch("http://sddec26-08.ece.iastate.edu:8082/registrations");
    const registrations = await res.json();

    let user_reg_id;
    let reg_status;
    let user_paid;
    registrations.forEach(reg => {
            const r_pid = reg.program_id;
            const r_user = reg.user_id;
                
            if (Number(programId) === Number(r_pid) && Number(userId) === Number(r_user)) {
                user_reg_id = reg.registration_id;
                reg_status = reg.status;
                user_apid = reg.paid;//to indicate if user is registered
                console.log(user_reg_id);
            }
    });
           

    
    const start = new Date(trip.start_date);
    const end = new Date(trip.end_date);
    const today = new Date();

    const diffTime = start - today; // milliseconds
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    const diffT = end-start;
    const diffD = diffT / (1000 * 60 * 60 * 24);

    let status_text="Upcoming";
    let class_pill = "pill-open";
    let days_until = diffDays + " " + (diffDays+1 === 1 ? "day" : "days") + " until trip";
    if(today>start){
        status_text = "Past";
        class_pill = "pill-full";
        days_until = "See what happend on this trip";
    }

    const r_count = registrations.filter(reg => reg.program_id === trip.program_id).length;
    const fill_width = (r_count/trip.max_participants)*100;


    let trip_image_container = document.getElementById("trip-reg-image");
    trip_image_container.innerHTML = `
      <img src="${trip.image_url}" alt="${trip.program_name}">
    `
    

    let trip_container = document.getElementById("trip-home-left");
    trip_container.innerHTML=`
        <div class="trip-tags">
          <span class="pill ${class_pill}">${status_text}</span>
          <span class="pill pill-gray">${days_until+1}</span>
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
            <div class="stat-value">${diffD+1} ${diffD+1===1 ? "day" : "days"}</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Fee</div>
            <div class="stat-value">${trip.cost}</div>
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

        <h2 class="trip-h2">Itinerary</h2>
        <div class="about-box">
          ${trip.itinerary}
        </div>

        <h2 class="trip-h2">Packing List</h2>
        <div class="about-box">
          ${trip.packing_list}
        </div>

    `
    let status
    if(reg_status==="active"){
      status="Registered"
    }else{
      status="Unregistered"
    }
    let paid;
    if(!user_paid){
      paid="Unpaid"
    }else{
      paid="Paid"
    }
    
    let r_user;
    if(role==="admin"){
      r_user="Trip Administrator"
    }else{
      r_user="Trip Goer"
    }
    let trip_registration = document.getElementById("trip-home-right");
    trip_container.innerHTML=`
      <h2 class="form-title">Your Registration</h2>

      <div class="stat-box">
        <div class="stat-label">Status</div>
        <div class="stat-value">${status}</div>
      </div>

      <div class="stat-box">
        <div class="stat-label">Fee</div>
        <div class="stat-value">${trip.cost} - ${paid}</div>
      </div>

      <div class="stat-box">
        <div class="stat-label">Role</div>
        <div class="stat-value">${r_user}</div>
      </div>

      <button class="btn full-width" style="margin-top:14px;">View Waiver</button>
      <button class="btn-danger full-width" style="margin-top:8px;" id="leave-trip-btn">Leave Trip</button>
    `
   

};

 leave_trip_btn.addEventListener("click", async function(e){
    try {
            const response = await fetch("http://sddec26-08.ece.iastate.edu:8082/registrations/"+String(user_reg_id), {
            method: "DELETE",
            });
            const data = await response.json();
            console.log(data.message);
        
            window.location.href = `my_trips.html`;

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