document.addEventListener("DOMContentLoaded", async () => {
    await checkOrg();
    setupPreview();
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
        let trip_itinerary = document.getElementById("itinerary").value;
        let trip_packinglist = document.getElementById("packingList").value;
        let trip_payment = document.getElementById("tripPayment").value;
        let trip_waiver = document.getElementById("tripWaiver").value;

        // basic validation before hitting the server
        clearInvalid();
        const missing = [];
        if (!trip_name.trim()) missing.push("tripName");
        if (!trip_startdate) missing.push("tripStartDate");
        if (!trip_enddate) missing.push("tripEndDate");
        if (!trip_capacity || Number(trip_capacity) < 1) missing.push("tripCapacity");
        if (missing.length) {
            missing.forEach(id => document.getElementById(id).classList.add("org-invalid"));
            showCreateStatus("Please fill in the trip name, dates, and capacity.", true);
            return;
        }
        if (new Date(trip_enddate) < new Date(trip_startdate)) {
            document.getElementById("tripEndDate").classList.add("org-invalid");
            showCreateStatus("End date must be on or after the start date.", true);
            return;
        }
        if (trip_payment) {
            try {
                const url = new URL(trip_payment);

                if (url.protocol !== "https:") {
                    throw new Error("Invalid protocol");
                }
            } catch {
                alert("Please enter a valid HTTPS payment link.");
                return;
            }
        }

        create_trip_btn.disabled = true;
        create_trip_btn.textContent = "Creating...";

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
                    cost: trip_cost || 0,
                    category: trip_category,
                    itinerary: trip_itinerary,
                    packing_list: trip_packinglist,
                    status: "open",
                    payment_link: trip_payment || null
                })
            });

            const text = await response.json().catch(() => ({}));

            if (response.ok) {
                const file = document.getElementById("tripImageFile").files[0];
                if (file && text.program_id) {
                    const formData = new FormData();
                    formData.append("image", file);
                    await fetch(`/programs/${text.program_id}/image`, {
                        method: "POST",
                        credentials: "include",
                        body: formData
                    });
                }

                const userId = localStorage.getItem("userId");

                await addTripLeader(text.program_id, Number(userId));

                window.location.href = "/organization_home.html";
            } else {
                console.log(response.status);
                showCreateStatus(text.message || "Couldn't create the trip. Try again.", true);
            }
        }catch (error) {
            console.error(error);
            showCreateStatus("Could not reach the server.", true);
        } finally {
            create_trip_btn.disabled = false;
            create_trip_btn.textContent = "Create Trip";
        }

    });
}

// keeps the preview card on the right in sync with the form
function setupPreview(){
    const ids = ["tripName", "tripAbout", "tripStartDate", "tripEndDate", "tripCapacity", "tripCost", "tripCategory"];
    ids.forEach(id => document.getElementById(id).addEventListener("input", updatePreview));

    const img = document.getElementById("preview-img");
    img.onerror = () => { img.src = "images/trip-demo.jpg"; };

    document.getElementById("tripImageFile").addEventListener("change", (e) => {
        const file = e.target.files[0];
        img.src = file ? URL.createObjectURL(file) : "images/trip-demo.jpg";
    });

    updatePreview();
}

function updatePreview(){
    const val = id => document.getElementById(id).value.trim();

    document.getElementById("preview-title").textContent = val("tripName") || "Your trip name";
    document.getElementById("preview-desc").textContent = val("tripAbout") || "Your trip description will show here.";

    const start = val("tripStartDate");
    const end = val("tripEndDate") || start;
    const dates = start ? formatDateRange(start, end) : "Dates";
    document.getElementById("preview-meta").textContent = `${dates} · ${val("tripCategory") || "Category"}`;

    const cap = Number(val("tripCapacity")) || 0;
    document.getElementById("preview-capacity").textContent = `${cap} ${cap === 1 ? "spot" : "spots"}`;
    document.getElementById("preview-cost").textContent = `$${(Number(val("tripCost")) || 0).toFixed(2)}`;

    // preview image is updated by the file input's change listener
}

function formatDateRange(startDate, endDate) {
    // date inputs give YYYY-MM-DD; parse as local time so the day doesn't shift
    const start = new Date(startDate + "T00:00:00");
    const end = new Date(endDate + "T00:00:00");
    if (isNaN(start) || isNaN(end)) return "Dates";

    const startMonth = start.toLocaleString("default", { month: "short" });
    const endMonth = end.toLocaleString("default", { month: "short" });
    const year = end.getFullYear();

    if (startMonth === endMonth) {
        return start.getDate() === end.getDate()
            ? `${startMonth} ${start.getDate()}, ${year}`
            : `${startMonth} ${start.getDate()}–${end.getDate()}, ${year}`;
    }
    return `${startMonth} ${start.getDate()} – ${endMonth} ${end.getDate()}, ${year}`;
}

function clearInvalid(){
    document.querySelectorAll(".org-invalid").forEach(el => el.classList.remove("org-invalid"));
}

function showCreateStatus(msg, isError){
    const el = document.getElementById("create-status");
    el.textContent = msg;
    el.style.color = isError ? "#b23b3b" : "#2e7d32";
}

async function addTripLeader(programId,userId){
    try{
        const res = await fetch(`/programs/${programId}/leaders`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ user_id: userId })
        });
        if (!res.ok) {
            console.log(`Failed to add trip leader: ${res.status}`);
            return;
        }
        
        loadTripDetails();
    } catch (error) {
        console.error("Error adding trip leader:", error);
        
    }
};