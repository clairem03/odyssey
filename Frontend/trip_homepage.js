//trip homepage javascript for after a user has registered

const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
//^^gets trip id of trip that was click on (program=trip)

console.log("Trip ID:", programId);

document.addEventListener("DOMContentLoaded", () => {
    loadTripHomePage();
});

async function loadTripHomePage(){
    /*TODO*/
}