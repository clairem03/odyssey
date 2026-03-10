fetch("./Test_JSON/trips.json")
    .then(response => response.json())
    .then(seeTrip => loadTrip(seeTrip))
    .catch(err => console.error("Error loading JSON: ", err));

function loadTrip(seeTrip){
    var tripImage = document.getElementById("trip-img");
    var tripContent = document.getElementById("t-Content");

    var data1 = seeTrip.trips;
   
    let image = document.createElement('div');
    image.innerHTML=`
        <img src="${data1[0].image}" alt="${data1[0].title}">
    `;
    tripImage.appendChild(image);

    let content = document.createElement('div');
    content.innerHTML=`
        <span class="pill pill-open">Open</span>
        <h1>${data1[0].title} </h1>
        <p>Org name, Team leaders</p>
        <div class="stat-grid">
          <div class="stat-box">
            <p>Date: </p>
            <h2>Mar 15-17</h2>
          </div>

          <div class="stat-box">
              <p>Duration: </p>
              <h2>3 Days</h2>
          </div>
          <div class="stat-box">
            <p>Cost: </p>
            <h2>${data1[0].cost}$/person</h2>
          </div>

          <div class="stat-box">
            <p>Capacity</p>
            <h2>${data1[0].sign_ons}/${data1[0].capacity} spots</h2>
            <div class="progress-track">
                <div class="progress-fill" style="width: 57%"></div>
            </div>
          </div>
        </div>
        <h2>About This Trip: </h1>
        <hr>
        <div class="about-box">
          <p>${data1[0].description}</p>
        </div>

    `;
    tripContent.appendChild(content);
    
    
}