const params = new URLSearchParams(window.location.search);
const programId = params.get("id");

console.log("Trip ID:", programId);

document.addEventListener("DOMContentLoaded", () => {
    loadTripHomePage();
});

async function loadTripHomePage(){
    try{ 
        const response = await fetch("http://sddec26-08.ece.iastate.edu:3001/programs/"+String(programId));
        const program = await response.json();

        const about_trip = document.getElementById("about-trip");

    } catch (error) {
        console.error("Error loading programs:", error);
    }
}