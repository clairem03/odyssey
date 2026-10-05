document.addEventListener("DOMContentLoaded", async () => {
    await checkOrg();
    createTrip();
});

async function createTrip(){
    const create_trip_btn = document.getElementById("create-trip-btn");

    create_trip_btn.addEventListener("click", async function(e){
        let trip_name = document.getElementById("tripName").value;
        let trip_description = document.getElementById("tripAbout").value;
        let trip_capacity = document.getElementById("tripCapacity").value;
        let trip_startdate = document.getElementById("tripStartDate").value;
        let trip_enddate = document.getElementById("tripEndDate").value;
        let trip_cost = document.getElementById("tripCost").value;
        let trip_category = document.getElementById("tripCategory").value;
        let trip_image = document.getElementById("tripImage").value;
        let trip_itinerary = document.getElementById("itinerary").value;
        let trip_packinglist = document.getElementById("packingList").value;
        let trip_waiver = document.getElementById("tripWaiver").value;


        try {
            const response = await fetch("/programs/", {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    program_name: trip_name,
                    description: trip_description,
                    max_participants: trip_capacity,
                    start_date: trip_startdate,
                    end_date: trip_enddate,
                    cost: trip_cost,
                    category: trip_category,
                    image_url: trip_image,
                    itinerary: trip_itinerary,
                    packing_list: trip_packinglist,
                    status: "open"
                })
            });

            const text = await response.json();

            if (response.ok) {
                window.location.href="/organization_home.html";
                console.log(text);
            } else {
                
                console.log(response.status);
            }
        }catch (error) {
            console.error(error);
            
        }

    });
}
    