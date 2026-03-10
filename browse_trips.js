fetch("./Test_JSON/trips.json")
    .then(response => response.json())
    .then(seeTrip => loadTrips(seeTrip))
    .catch(err => console.error("Error loading JSON: ", err));

function loadTrips(seeTrip){
    var tripsBrowse = document.getElementById("trip-grid");
    
}