//javascript for my trips page

const userId = localStorage.getItem("userId");
//^^id of user that is logged in, global variable

console.log("User ID:", userId);


document.addEventListener("DOMContentLoaded", async () => {
    const auth = await checkAuth();
    if (!auth) return;
    setupTabs();
    loadMyRegistrations();
    loadAnnouncements();
});

document.addEventListener("DOMContentLoaded", () => {
  const role = localStorage.getItem("role");
  const homeHref = role === "admin" ? "organization_home.html" : "browse_trips.html";

  // logo link and the Home nav link both go to the role's home page
  const homeLink = document.getElementById("home-link");
  const homeNav = document.getElementById("home-link-nav");
  if (homeLink) homeLink.href = homeHref;
  if (homeNav) homeNav.href = homeHref;
});

async function loadMyRegistrations(){
    try{
        const [regResponse, leadingResponse] = await Promise.all([
            fetch(`/registrations/full?programId=${programId}`, { credentials: "include" }),
            fetch("/programs/leading", { credentials: "include" })
        ]);
        const registrations = await regResponse.json();
        const leadingPrograms = leadingResponse.ok ? await leadingResponse.json() : [];

        const subtitle = document.getElementById("my-trips-sub");

        let my_trips = 0;
        let upcoming = 0;
        let past = 0;

        // track program IDs already added to avoid duplicates
        const addedIds = new Set();

        // registered trips
        for (const registration of registrations){
            const r_user = registration.user_id;
            if ((Number(userId) === Number(r_user)) && (registration.status === "active")) {
                const pid = registration.program_id;
                addedIds.add(pid);

                let p_response = await fetch("/programs/" + String(pid));
                let prog = await p_response.json();

                const card = buildTripCard(prog, pid, "registered", registration);
                document.getElementById(`${card.dataset.status}-grid`).appendChild(card);
                const start = new Date(prog.start_date);
                const today = new Date();
                if (today > start) { past++; } else { upcoming++; }
                my_trips++;
            }
        }

        // leader trips (not already shown as a registrant)
        for (const prog of leadingPrograms) {
            if (addedIds.has(prog.program_id)) continue;

            const card = buildTripCard(prog, prog.program_id, "leader", null);
            document.getElementById(`${card.dataset.status}-grid`).appendChild(card);
            const start = new Date(prog.start_date);
            const today = new Date();
            if (today > start) { past++; } else { upcoming++; }
            my_trips++;
        }

        subtitle.innerHTML = `${my_trips} ${my_trips === 1 ? "trip" : "trips"} · ${upcoming} upcoming · ${past} completed`;

        document.getElementById("count-all").textContent = my_trips;
        document.getElementById("count-upcoming").textContent = upcoming;
        document.getElementById("count-past").textContent = past;

        applyFilter("all");

    } catch (error) {
        console.error("Error loading programs:", error);
        document.getElementById("my-trips-sub").textContent = "Couldn't load your trips. Refresh to try again.";
    }
}

function buildTripCard(prog, pid, type, registration) {
    const card = document.createElement("article");
    card.classList.add("mt-card");

    const start = new Date(prog.start_date);
    const today = new Date();
    const isPast = today > start;

    if (isPast) card.classList.add("mt-card-past");
    card.dataset.status = isPast ? "past" : "upcoming";

    let status_text, button_text;
    if (type === "leader") {
        status_text = isPast ? "Led" : "Trip Leader";
        button_text = isPast ? "View summary" : "Manage trip";
    } else {
        status_text = isPast ? "Completed" : "Registered";
        button_text = isPast ? "View summary" : "View trip";
    }

    const status_key = isPast ? "past" : "upcoming";
    const cost = Number(prog.cost).toFixed(2);

    let footerRight;
    if (type === "leader") {
        footerRight = `<span style="font-size:13px;font-weight:600;color:#2e7d32;">Trip Leader</span>`;
    } else {
        const paid = registration?.paid ? "Paid" : "Unpaid";
        const paid_class = registration?.paid ? "mt-paid" : "mt-unpaid";
        footerRight = `<span class="mt-cost">$${cost} <span class="${paid_class}">${paid}</span></span>`;
    }

    card.innerHTML = `
        <div class="mt-card-media">
            <img class="mt-card-img" src="${prog.image_url || 'images/trip-demo.jpg'}" alt="${prog.program_name}">
            <span class="mt-badge mt-badge-${status_key}">${status_text}</span>
            <div class="mt-card-overlay">
                <h2 class="mt-card-title">${prog.program_name}</h2>
                <p class="mt-card-meta">${formatDateRange(prog.start_date, prog.end_date)} · ${prog.category}</p>
            </div>
        </div>
        <div class="mt-card-footer">
            ${footerRight}
            <button class="btn mt-card-btn" type="button">${button_text}</button>
        </div>
    `;

    const cardImg = card.querySelector(".mt-card-img");
    cardImg.onerror = () => { cardImg.onerror = null; cardImg.src = "images/trip-demo.jpg"; };

    card.querySelector("button").addEventListener("click", () => {
        window.location.href = `trip_homepage.html?id=${pid}`;
    });
    card.querySelector(".mt-card-media").addEventListener("click", () => {
        window.location.href = `trip_homepage.html?id=${pid}`;
    });

    return card;
}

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
    const cards = document.querySelectorAll(".my-trips-grid .mt-card");
    let visible = 0;

    cards.forEach(card => {
        const show = filter === "all" || card.dataset.status === filter;
        card.style.display = show ? "" : "none";
        if (show) visible++;
    });

    //hide a section if none of its cards are showing
    document.querySelectorAll(".mt-section").forEach(section => {
        const showing = [...section.querySelectorAll(".mt-card")].some(card => card.style.display !== "none");
        section.style.display = showing ? "" : "none";
    });

    const empty = document.getElementById("my-trips-empty");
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
    } else {
        empty.style.display = "none";
    }
}

async function loadAnnouncements(){
    await announcementsReady;
    renderAnnouncements();
    document.addEventListener("announcements:updated", renderAnnouncements);
    //^^redraws when something is marked read (from the bell or here)

    //clicking an announcement marks it read, then opens the trip
    document.getElementById("announcement-list").addEventListener("click", async (e) => {
        const item = e.target.closest(".announcement-item");
        if (!item) return;
        e.preventDefault();
        await markAnnouncementRead(item.dataset.id);
        window.location.href = item.href;
    });
}

function renderAnnouncements(){
    const list = document.getElementById("announcement-list");

    if (announcements.length === 0) {
        list.innerHTML = `<p class="announcement-empty">No announcements yet. Updates from your trip leaders will show up here.</p>`;
        return;
    }

    list.innerHTML = announcements.map(a => `
        <a class="announcement-item ${a.is_read ? "" : "unread"}" data-id="${Number(a.announcement_id)}" href="trip_homepage.html?id=${Number(a.program_id)}">
            <h3>${escapeAnnouncementHtml(a.program_name)}</h3>
            <p><strong>${escapeAnnouncementHtml(a.subject)}</strong> · ${escapeAnnouncementHtml(a.message)}</p>
            <span class="announcement-date">${formatAnnouncementDate(a.created_at)}</span>
        </a>
    `).join("");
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