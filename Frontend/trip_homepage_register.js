//javascript for trip homepage before user has registered

const params = new URLSearchParams(window.location.search);
const programId = params.get("id");
//^^gets trip id of trip that was click on (program=trip)

console.log("Trip ID:", programId);

const userId = localStorage.getItem("userId");
//^^id of user that is logged in, global variable

/*TODO*/