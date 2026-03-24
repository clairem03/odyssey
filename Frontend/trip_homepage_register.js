const params = new URLSearchParams(window.location.search);
const programId = params.get("id");

console.log("Trip ID:", programId);