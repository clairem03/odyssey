//javascript for trip homepage before user has registered

const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
//^^gets trip id of trip that was click on (program=trip)

console.log("Trip ID:", programId);

const userId = localStorage.getItem("userId");
//^^id of user that is logged in, global variable


document.addEventListener("DOMContentLoaded", async () => {
    const auth = await checkAuth();
    if (!auth) return;
    loadtriphomeWreg();
    loadRegTrip();
});

document.addEventListener("DOMContentLoaded", () => {
  const role = localStorage.getItem("role");
  const homeLink = document.getElementById("home-link");
  const topNavBar = document.getElementById("topNav");
  const profileLink = document.getElementById("profile-link");

  if (!homeLink) return;

  if (role === "organization") {
    topNavBar.textContent = " ";
    homeLink.href = "organization_home.html";
    profileLink.href = "organization_profile.html";
    const backContainer = document.getElementById("org-back-container");
    if (backContainer) {
      backContainer.innerHTML = `<a href="trip_detail.html?id=${programId}" class="org-back">← Back to Trip Details</a>`;
    }
  } else {
    homeLink.href = "browse_trips.html";
    profileLink.href = "profile.html"
    
  }
});

async function loadtriphomeWreg(){
    try{
        const [response, reg_response, leadersRes] = await Promise.all([
            fetch("/programs/" + String(programId)),
            fetch("/registrations"),
            fetch("/programs/" + String(programId) + "/leaders", { credentials: "include" })
        ]);
        const trip = await response.json();
        const registrations = await reg_response.json();
        const leaders = leadersRes.ok ? await leadersRes.json() : [];
        console.log(trip);

        const startDate = new Date(trip.start_date);
        const endDate = new Date(trip.end_date);

        const diffTime = endDate - startDate; // milliseconds
        const diffDays = diffTime / (1000 * 60 * 60 * 24);

        const leaderUserIds = new Set(leaders.map(l => Number(l.user_id)));
        const r_count = registrations.filter(
            reg => reg.program_id === trip.program_id && !leaderUserIds.has(Number(reg.user_id))
        ).length;
        
        let status = "open";
        let class_pill = "pill-open";
        if(r_count===trip.max_participants ){  
          status = "closed";
          class_pill = "pill-full";
        }
        const fill_width = (r_count/trip.max_participants)*100;

        const trip_image_container = document.getElementById("trip-hero-image");
        const heroImgUrl = trip.image_url || "images/trip-demo.jpg";
        trip_image_container.innerHTML = `<img src="${heroImgUrl}" alt="${trip.program_name}" onerror="this.src='images/trip-demo.jpg'">`;
        const payBtn = document.getElementById("pay-now-btn");

        if (
            Number(trip.cost) > 0 &&
            trip.payment_link
        ) {
            payBtn.hidden = false;

            payBtn.onclick = () => {
                const url = new URL(trip.payment_link);

                if (url.protocol !== "https:") {
                    alert("Invalid payment link");
                    return;
                }

                window.open(
                    url.href,
                    "_blank",
                    "noopener,noreferrer"
                );
            };
        } else {
            payBtn.hidden = true;
        }
        
        const waiverBtn = document.getElementById("view-waiver-btn-registered");
        const waiverText = document.getElementById("waiver-text");

        waiverText.textContent = trip.waiver || "No waiver provided.";

        waiverBtn.addEventListener("click", () => {
            waiverText.hidden = !waiverText.hidden;

            waiverBtn.textContent = waiverText.hidden
                ? "View Waiver"
                : "Hide Waiver";
        });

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

          <h2 class="trip-h2">Itinerary</h2>
          <div class="about-box">
            ${trip.itinerary}
          </div>
        `

    }catch (error) {
        console.error(error);
    }
};

async function loadRegTrip(){
  try{
    const response_reg_info = await fetch("/users/"+String(userId)+"/sensitive");
    const reg_info = await response_reg_info.json();
    
    const input_dietRestrict = document.getElementById("input-diet-restrict");
    const input_medicalInfo = document.getElementById("input-medical-info");
    const input_emergencyName = document.getElementById("input-emergency-name");
    const input_emergencyPhone = document.getElementById("input-emergency-phone");

    input_dietRestrict.value = reg_info.dietary_restrictions ?? "";
    input_medicalInfo.value = reg_info.medical_info ?? "";
    input_emergencyName.value = reg_info.emergency_contact_name ?? "";
    input_emergencyPhone.value = reg_info.emergency_contact_phone ?? "";

    console.log(reg_info.dietary_restrictions)
    console.log(input_dietRestrict.value);

    const saveRegBtn = document.getElementById("save-reg-btn");

    const trip_reg_btn = document.getElementById("home-reg-btn");
    const confirm_reg_msg = document.getElementById("confirm-reg-msg");
    const confirmRegYes = document.getElementById("confirm-reg-yes");
    const confirmRegNo = document.getElementById("confirm-reg-no");

    // Fields start editable (this is a first-time sign-up, not a saved profile to unlock);
    // Save Changes is always visible rather than gated behind an Edit button.
    saveRegBtn.addEventListener('click', async function() {
      try{
        const response = await fetch("/users/" + String(userId) + "/sensitive", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dietary_restrictions: input_dietRestrict.value,
            medical_info: input_medicalInfo.value,
            emergency_contact_name: input_emergencyName.value,
            emergency_contact_phone: input_emergencyPhone.value
          })
        });
        
        if(response.ok){
          alert("Changes saved");
        }
        if(!response.ok){
                alert('Something went wrong'+response.error);
        }

      }catch(error){
        console.log(error);
      }
     
    
    });
    trip_reg_btn.addEventListener('click', async function(){
      trip_reg_btn.style.display = "none"
      confirm_reg_msg.style.display = "inline"

    } );

    confirmRegNo.addEventListener('click', async function() {
      confirm_reg_msg.style.display = "none";
      trip_reg_btn.style.display = "inline";
    });

    confirmRegYes.addEventListener("click", async function(e){
      // Waiver must be checked before we even try to register; the server enforces this too.
      if (!document.getElementById("waiver").checked) {
        alert("Please agree to the waiver before registering.");
        return;
      }
      try {
            const response = await fetch("/registrations", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    user_id: userId,
                    program_id: programId,
                    status: "active",
                    waiver: true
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
  }catch(error){
    console.log(error);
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
        return `${startMonth} ${startDay+1}–${endDay+1}`;
      }
    } else {
        return `${startMonth} ${startDay} – ${endMonth} ${endDay}`;
    }
};

