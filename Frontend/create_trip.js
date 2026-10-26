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

    const problem = validateTrip(trip_name, trip_startdate, trip_enddate, trip_capacity, trip_cost);
    if (problem) {
        showCreateMsg(problem.msg);
        document.getElementById(problem.field).focus();
        return;
    }
    showCreateMsg("");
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
                max_participants: Number(trip_capacity),
                start_date: trip_startdate,
                end_date: trip_enddate,
                cost: Number(trip_cost) || 0,  // blank cost -> 0 so a numeric column doesn't reject ""
                category: trip_category,
                image_url: trip_image,
                itinerary: trip_itinerary,
                packing_list: trip_packinglist,
                status: "open"
            })
        });

        // read as text first: some routes reply with plain text, which made .json() throw
        // and look like a failure even though the trip was created
        const raw = await response.text();
        let text = null;
        try { text = raw ? JSON.parse(raw) : null; } catch (_) { text = { message: raw }; }

        if (response.ok) {
            console.log(text);
            // go straight to the new trip if the backend sends its id back, otherwise org home
            const newId = text && (text.program_id || (text.program && text.program.program_id));
            window.location.href = newId ? `/trip_detail.html?id=${encodeURIComponent(newId)}` : "/organization_home.html";
        } else {
            
            console.error("Create trip failed:", response.status, raw);
            const serverMsg = text && (text.message || text.error);
            showCreateMsg(`Couldn't create the trip (error ${response.status})${serverMsg ? ": " + serverMsg : ". Check the fields and try again."}`);
        }
    }catch (error) {
        console.error("Create trip error:", error);
        showCreateMsg("Could not reach the server. Check the console for details.");
    } finally {
        create_trip_btn.disabled = false;
        create_trip_btn.textContent = "Create Trip";
    }

});
// ---- validation (runs before the POST above) ----

function validateTrip(name, start, end, capacity, cost) {
    if (!name.trim()) return { field: "tripName", msg: "Give the trip a name." };
    if (!start) return { field: "tripStartDate", msg: "Pick a start date." };
    if (!end) return { field: "tripEndDate", msg: "Pick an end date." };
    if (parseDate(end) < parseDate(start)) return { field: "tripEndDate", msg: "End date can't be before the start date." };
    if (!capacity || Number(capacity) < 1) return { field: "tripCapacity", msg: "Capacity needs to be at least 1." };
    if (cost !== "" && Number(cost) < 0) return { field: "tripCost", msg: "Cost can't be negative." };
    return null;
}

function showCreateMsg(msg) {
    document.getElementById("create-msg").textContent = msg;
}

// ---- live card preview (UI only, doesn't touch the submit above) ----

function updatePreview() {
    const v = id => document.getElementById(id).value.trim();
    const start = v("tripStartDate");
    const end = v("tripEndDate");
    const cap = v("tripCapacity");
    const cost = formatCost(v("tripCost"));
    const category = v("tripCategory");

    document.getElementById("preview-name").textContent = v("tripName") || "Your trip name";
    document.getElementById("preview-meta").textContent =
        `${start ? formatDateRange(start, end || start) : "Dates TBD"}${cost ? ` · ${cost}` : ""}`;
    document.getElementById("preview-capacity").textContent = `0 / ${cap || "?"} registered`;
    document.getElementById("preview-spots").textContent = cap ? `${cap} spots left` : "";

    const cat = document.getElementById("preview-category");
    cat.textContent = category;
    cat.hidden = !category;

    const img = document.getElementById("preview-img");
    const src = v("tripImage") || FALLBACK_TRIP_IMAGE;
    if (img.getAttribute("src") !== src) img.src = src;
}

["tripName", "tripStartDate", "tripEndDate", "tripCapacity", "tripCost", "tripCategory", "tripImage"]
    .forEach(id => document.getElementById(id).addEventListener("input", updatePreview));
useFallbackOnError(document.getElementById("preview-img"));
updatePreview();