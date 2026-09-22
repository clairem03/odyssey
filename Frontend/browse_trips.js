const userId = localStorage.getItem("userId");

let allPrograms = [];
let allRegistrations = [];
let activeFilters = { activity: "", duration: "", price: "" };

document.addEventListener("DOMContentLoaded", () => {
    const role = localStorage.getItem("role");
    const homeLink = document.getElementById("home-link");
    if (homeLink) {
        homeLink.href = role === "admin" ? "organization_home.html" : "home_traveler.html";
    }

    loadUserAvatar();
    loadPrograms();
    initFilterPanel();
    initSearch();
});

async function loadUserAvatar() {
    try {
        const response = await fetch("/users/" +String(userId), {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Could not get logged-in user");
        }

        const user = await response.json();

        const initials =
            user.first_name.charAt(0).toUpperCase() +
            user.last_name.charAt(0).toUpperCase();

        document.getElementById("profile-avatar").textContent = initials;

    } catch (error) {
        console.error("Error loading user:", error);
    }
}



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

        const card = document.createElement("article");
        card.classList.add("trip-card-new");
        card.innerHTML = `
            <div class="trip-img-wrap">
                <img src="${program.image_url}" alt="${program.program_name}" class="trip-img" />
                <span class="trip-badge ${isFull ? "trip-badge-full" : "trip-badge-open"}">${isFull ? "FULL" : "FEATURED"}</span>
            </div>
            <div class="trip-card-body">
                <h3 class="trip-card-name">${program.program_name}</h3>
                <div class="trip-card-row">
                    <span class="trip-card-registered">&#9733; ${r_count} registered</span>
                    <span class="trip-card-price">$${program.cost}</span>
                </div>
            </div>
        `;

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
