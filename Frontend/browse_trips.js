const userId = localStorage.getItem("userId");

let allPrograms = [];
let allRegistrations = [];
let activeFilters = { activity: "", duration: "", price: "" };

document.addEventListener("DOMContentLoaded", async () => {
    const auth = await checkAuth();
    if (!auth) return;

    const role = localStorage.getItem("role");
    const homeLink = document.getElementById("home-link");
    if (homeLink) {
        homeLink.href = role === "admin" ? "organization_home.html" : "browse_trips.html";
    }

    
    loadPrograms();
    initFilterPanel();
    initSearch();
});



async function loadPrograms() {
    try {
        const [progRes, regRes] = await Promise.all([
            fetch("/programs/"),
            fetch("/registrations/")
        ]);
        allPrograms = await progRes.json();
        allRegistrations = await regRes.json();
        renderCards();
    } catch (error) {
        console.error("Error loading programs:", error);
    }
}

function getDuration(program) {
    const days = Math.round((new Date(program.end_date) - new Date(program.start_date)) / (1000 * 60 * 60 * 24)) + 1;
    if (days <= 1) return "single";
    if (days <= 3) return "weekend";
    return "multi";
}

function matchesFilters(program) {
    const { activity, duration, price } = activeFilters;
    const search = document.getElementById("search-input")?.value.trim().toLowerCase() || "";

    if (search && !program.program_name.toLowerCase().includes(search)) return false;
    if (activity && !program.category?.toLowerCase().includes(activity)) return false;
    if (duration && getDuration(program) !== duration) return false;
    if (price) {
        const cost = Number(program.cost);
        if (price === "under100" && cost >= 100) return false;
        if (price === "100to200" && (cost < 100 || cost > 200)) return false;
        if (price === "over200" && cost <= 200) return false;
    }
    return true;
}

function renderCards() {
    const grid = document.getElementById("browse-trip-grid");
    const subtitle = document.getElementById("browse-trips-sub");
    grid.innerHTML = "";
    let count = 0;

    allPrograms.forEach(program => {
        const pid = program.program_id;
        const userReg = allRegistrations.some(
            reg => Number(reg.program_id) === Number(pid) && Number(reg.user_id) === Number(userId)
        );
        if (userReg || !matchesFilters(program)) return;

        const r_count = allRegistrations.filter(reg => reg.program_id === program.program_id).length;
        const isFull = r_count >= program.max_participants;
        if (isFull) return;

        const card = document.createElement("article");
        card.classList.add("trip-card-new");
        card.innerHTML = `
            <div class="trip-img-wrap">
                <img src="${program.image_url || 'images/trip-demo.jpg'}" alt="${program.program_name}" class="trip-img" />
                <span class="trip-badge ${isFull ? "trip-badge-full" : "trip-badge-open"}">${isFull ? "FULL" : "FEATURED"}</span>
            </div>
            <div class="trip-card-body">
                <h3 class="trip-card-name">${program.program_name}</h3>
                <div class="trip-card-row">
                    <span class="trip-card-registered"><svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg> ${r_count} / ${program.max_participants}</span>
                    <span class="trip-card-price">$${program.cost}</span>
                </div>
            </div>
        `;

        const cardImg = card.querySelector(".trip-img");
        cardImg.onerror = () => { cardImg.onerror = null; cardImg.src = "images/trip-demo.jpg"; };

        card.addEventListener("click", () => {
            window.location.href = `trip_homepage_register.html?id=${pid}`;
        });

        grid.appendChild(card);
        count++;
    });

    subtitle.textContent = `${count} ${count === 1 ? "trip" : "trips"} available · Register now. Equipment rentals and transport included.`;
}

function initFilterPanel() {
    const panel = document.getElementById("filter-panel");
    const backdrop = document.getElementById("filter-backdrop");
    const toggleBtn = document.getElementById("filter-toggle");
    const closeBtn = document.getElementById("filter-close");
    const applyBtn = document.getElementById("filter-apply");
    const resetBtn = document.getElementById("filter-reset");

    function openPanel() {
        panel.classList.add("open");
        backdrop.classList.add("open");
    }
    function closePanel() {
        panel.classList.remove("open");
        backdrop.classList.remove("open");
    }

    toggleBtn.addEventListener("click", openPanel);
    closeBtn.addEventListener("click", closePanel);
    backdrop.addEventListener("click", closePanel);

    document.querySelectorAll(".filter-chip").forEach(chip => {
        chip.addEventListener("click", () => {
            const filterKey = chip.dataset.filter;
            document.querySelectorAll(`.filter-chip[data-filter="${filterKey}"]`).forEach(c => c.classList.remove("active"));
            chip.classList.add("active");
            activeFilters[filterKey] = chip.dataset.value;
        });
    });

    applyBtn.addEventListener("click", () => {
        closePanel();
        renderCards();
    });

    resetBtn.addEventListener("click", () => {
        activeFilters = { activity: "", duration: "", price: "" };
        document.querySelectorAll(".filter-chip").forEach(chip => {
            chip.classList.toggle("active", chip.dataset.value === "");
        });
        renderCards();
    });
}

function initSearch() {
    document.getElementById("search-btn")?.addEventListener("click", renderCards);
    document.getElementById("search-input")?.addEventListener("keydown", e => {
        if (e.key === "Enter") renderCards();
    });
}
