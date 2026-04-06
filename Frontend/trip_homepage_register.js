//javascript for trip homepage before user has registered

const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
//^^gets trip id of trip that was click on (program=trip)

console.log("Trip ID:", programId);

const userId = localStorage.getItem("userId");
//^^id of user that is logged in, global variable

document.addEventListener("DOMContentLoaded", () => {
    loadtriphomeWreg();
});

async function loadtriphomeWreg(){
    try{
        const response = await fetch("http://sddec26-08.ece.iastate.edu:3000/programs/"+String(programId));
        const trip = await response.json();
        console.log(trip);

        const trip_content_container = document.getElementById("trip-left-prereg");

        trip_content_container.innerHTML=`
          <div class="trip-tags">
            <span class="pill pill-open">Open</span>
            <span class="pill pill-gray">Hiking</span>
          </div>

          <h1 class="trip-h1">Cascade Peak Hike</h1>
          <p class="trip-organizer">Organized by Rec Dept · Led by T. Wilson</p>

          <div class="trip-stats">
            <div class="stat-box">
              <div class="stat-label">Date</div>
              <div class="stat-value">Mar 15–17</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Duration</div>
              <div class="stat-value">3 days</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Cost</div>
              <div class="stat-value">$45 / person</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Capacity</div>
              <div class="stat-value">8 / 14 spots</div>
              <div class="progress-track">
                <div class="progress-fill" style="width:57%"></div>
              </div>
            </div>
          </div>
      

          <h2 class="trip-h2">About This Trip</h2>
          <div class="about-box">
            Trip description — terrain, difficulty, what to expect, gear requirements, meeting location, departure time…
          </div>
        `

    }catch (error) {
        console.error(error);
    }
};