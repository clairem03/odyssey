//javascript for my trips page

const userId = localStorage.getItem("userId");
//^^id of user that is logged in, global variable

console.log("User ID:", userId);


document.addEventListener("DOMContentLoaded", () => {
    setupTabs();
    loadMyRegistrations();
});

document.addEventListener("DOMContentLoaded", () => {
  const role = localStorage.getItem("role");
  const homeHref = role === "admin" ? "organization_home.html" : "home_traveler.html";

  // logo link and the Home nav link both go to the role's home page
  const homeLink = document.getElementById("home-link");
  const homeNav = document.getElementById("home-link-nav");
  if (homeLink) homeLink.href = homeHref;
  if (homeNav) homeNav.href = homeHref;
});

async function loadMyRegistrations(){
    try{ 
        const response = await fetch("/registrations/full");
        const registrations = await response.json();

        console.log(registrations);

        const subtitle = document.getElementById("my-trips-sub");
        const trip_grid = document.getElementById("my-trip-grid");

        let my_trips = 0;
        let upcoming = 0;
        let past = 0;

        //add programs (trips)
        /*looping through registrations to find ones the current user's id matches 
        and a programs id matches*/
        for (const registration of registrations){
            const r_user = registration.user_id; 
                
            if ((Number(userId) === Number(r_user))&&(registration.status==="active")) {
                const pid = registration.program_id;
                let p_response = await fetch("/programs/"+String(pid));
                let prog = await p_response.json();

                const card = document.createElement('article');
                card.classList.add("mt-card");

                let status_key = "upcoming";
                let status_text = "Registered";
                let button_text = "View trip";

                const start = new Date(prog.start_date);
                const today = new Date();
                if(today>start){
                    status_key = "past";
                    status_text = "Completed";
                    button_text = "View summary";
                    card.classList.add("mt-card-past");
                    past++;
                } else {
                    upcoming++;
                }
                    //^if today's date is past the start date changes trip card accordingly

                let paid = "Paid";
                let paid_class = "mt-paid";
                if(registration.paid==false){
                    paid = "Unpaid";
                    paid_class = "mt-unpaid";
                };

                // Purpose: let travelers reach the payment cart (paymentpage.html) from an unpaid trip.
                // Change: for unpaid, upcoming trips the "Unpaid" pill becomes a link to the cart; other cards are unchanged.
                const paid_pill = (registration.paid==false && status_key !== "past")
                    ? `<a class="${paid_class}" href="paymentpage.html" title="Go to cart">${paid} →</a>`
                    : `<span class="${paid_class}">${paid}</span>`;

                card.dataset.status = status_key;

                const cost = Number(prog.cost).toFixed(2);
                const location = prog.location ? `<span class="mt-location">${prog.location}</span>` : "";

                card.innerHTML = `
                    <div class="mt-card-media">
                        <img class="mt-card-img" src="${prog.image_url}" alt="${prog.program_name}">
                        <span class="mt-badge mt-badge-${status_key}">${status_text}</span>
                        <div class="mt-card-overlay">
                            ${location}
                            <h2 class="mt-card-title">${prog.program_name}</h2>
                            <p class="mt-card-meta">${formatDateRange(prog.start_date, prog.end_date)} · ${prog.category}</p>
                        </div>
                    </div>
                    <div class="mt-card-footer">
                        <span class="mt-cost">$${cost} ${paid_pill}</span>
                        <button class="btn mt-card-btn" type="button">${button_text}</button>
                    </div>
                `;

                const button = card.querySelector("button");
                button.addEventListener("click", () => {
                    window.location.href = `trip_homepage.html?id=${pid}`;
                });
                card.querySelector(".mt-card-media").addEventListener("click", () => {
                    window.location.href = `trip_homepage.html?id=${pid}`;
                });
                    //^^code to bring user to the trip's homepage

                my_trips++; //to keep track how many trips 
                trip_grid.appendChild(card);
            }
        };

        subtitle.innerHTML = `${my_trips} ${my_trips === 1 ? "trip" : "trips"} · ${upcoming} upcoming · ${past} completed`;
        //changes subtitle to the number of trips user has 

        document.getElementById("count-all").textContent = my_trips;
        document.getElementById("count-upcoming").textContent = upcoming;
        document.getElementById("count-past").textContent = past;

        applyFilter("all");
    
    } catch (error) {
        console.error("Error loading programs:", error);
        document.getElementById("my-trips-sub").textContent = "Couldn't load your trips. Refresh to try again.";
    }
};

function setupTabs(){
    document.querySelectorAll(".my-trips-tab").forEach(tab => {
        tab.addEventListener("click", () => {
            document.querySelectorAll(".my-trips-tab").forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            applyFilter(tab.dataset.filter);
        });
    });
}

function applyFilter(filter){
    const cards = document.querySelectorAll("#my-trip-grid .mt-card");
    let visible = 0;

    cards.forEach(card => {
        const show = filter === "all" || card.dataset.status === filter;
        card.style.display = show ? "" : "none";
        if (show) visible++;
    });

    const empty = document.getElementById("my-trips-empty");
    const grid = document.getElementById("my-trip-grid");
    const title = document.getElementById("empty-title");
    const text = document.getElementById("empty-text");

    if (visible === 0) {
        if (filter === "past") {
            title.textContent = "No completed trips yet";
            text.textContent = "Trips you've been on will show up here after they wrap up.";
        } else if (filter === "upcoming") {
            title.textContent = "No upcoming trips yet";
            text.textContent = "Browse upcoming adventures to find your next expedition.";
        } else {
            title.textContent = "No trips yet";
            text.textContent = "Browse upcoming adventures to find your next expedition.";
        }
        empty.style.display = "";
        grid.style.display = "none";
    } else {
        empty.style.display = "none";
        grid.style.display = "";
    }
}

function formatDateRange(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const startMonth = start.toLocaleString("default", { month: "short" });
    const endMonth = end.toLocaleString("default", { month: "short" });

    const startDay = start.getDate();
    const endDay = end.getDate();
    const year = end.getFullYear();

    if (startMonth === endMonth) {
      if(startDay===endDay){
        return `${startMonth} ${startDay}, ${year}`;
      }else{
        return `${startMonth} ${startDay}–${endDay}, ${year}`;
      }
    } else {
        return `${startMonth} ${startDay} – ${endMonth} ${endDay}, ${year}`;
    }
};