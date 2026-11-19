document.addEventListener("DOMContentLoaded", async () => {
    await checkOrg();
    setupTabs();
    loadOrgPrograms();
});

async function loadOrgPrograms(){
     try{
        const response = await fetch("/programs/mine")
        const programs = await response.json();
        const reg_response = await fetch("/registrations/");
        const registrations = await reg_response.json();
        console.log(programs);
        console.log(registrations);

        const org_program_container = document.getElementById("org-trips");
        org_program_container.innerHTML = "";

        const today = new Date();
        let total_reg = 0;
        let total_capacity = 0;
        let forms_pending = 0;
        let active = 0;
        let upcoming = 0;
        let past = 0;

        // upcoming trips first (soonest at the top), then past trips (most recent first)
        const endOf = p => new Date(p.end_date || p.start_date);
        programs.sort((a, b) => {
            const aPast = endOf(a) < today, bPast = endOf(b) < today;
            if (aPast !== bPast) return aPast ? 1 : -1;
            return aPast ? new Date(b.start_date) - new Date(a.start_date)
                         : new Date(a.start_date) - new Date(b.start_date);
        });

        programs.forEach(program=>{
            //to see how many people are are registered for program
            const program_regs = registrations.filter(reg =>
                reg.program_id === program.program_id && (reg.status ?? "active") === "active"
            );
            const r_count = program_regs.length;
            total_reg += r_count;
            total_capacity += Number(program.max_participants) || 0;
            forms_pending += program_regs.filter(r => !r.paid || !r.waiver).length;

            const isPast = new Date(program.end_date || program.start_date) < today;
            if (isPast) { past++; } else { upcoming++; active++; }

            org_program_container.appendChild(buildOrgTripCard(program, r_count, isPast));
        });

        document.getElementById("trip-amount").textContent = active;
        document.getElementById("registration-amount").textContent = total_reg;
        document.getElementById("fill-amount").textContent =
            total_capacity > 0 ? `${Math.round((total_reg / total_capacity) * 100)}%` : "0%";
        document.getElementById("forms-amount").textContent = forms_pending;

        document.getElementById("org-home-sub").textContent =
            `${programs.length} ${programs.length === 1 ? "trip" : "trips"} · ${upcoming} upcoming · ${past} completed`;

        document.getElementById("count-all").textContent = programs.length;
        document.getElementById("count-upcoming").textContent = upcoming;
        document.getElementById("count-past").textContent = past;

        applyFilter("all");
     }catch (error) {
        console.error("Error loading programs:", error);
        document.getElementById("org-home-sub").textContent = "Couldn't load your trips. Refresh to try again.";
    }
}

function buildOrgTripCard(program, r_count, isPast) {
    const card = document.createElement("article");
    card.classList.add("mt-card", "org-card");
    if (isPast) card.classList.add("mt-card-past");
    card.dataset.status = isPast ? "past" : "upcoming";

    const capacity = Number(program.max_participants) || 0;
    const isFull = capacity > 0 && r_count >= capacity;
    const pct = capacity > 0 ? Math.min(100, Math.round((r_count / capacity) * 100)) : 0;

    let badge_text = "Upcoming";
    let badge_class = "mt-badge-upcoming";
    if (isPast) { badge_text = "Completed"; badge_class = "mt-badge-past"; }
    else if (isFull) { badge_text = "Full"; badge_class = "mt-badge-full"; }

    const rosterHref = `trip_roster.html?id=${program.program_id}&name=${encodeURIComponent(program.program_name || "")}`;
    const meta = [formatDateRange(program.start_date, program.end_date), program.category].filter(Boolean).join(" · ");

    card.innerHTML = `
        <div class="mt-card-media">
            <img class="mt-card-img" src="${escapeHtml(program.image_url || "images/trip-demo.jpg")}" alt="${escapeHtml(program.program_name)}">
            <span class="mt-badge ${badge_class}">${badge_text}</span>
            <div class="mt-card-overlay">
                <h2 class="mt-card-title">${escapeHtml(program.program_name)}</h2>
                <p class="mt-card-meta">${escapeHtml(meta)}</p>
            </div>
        </div>
        <div class="org-card-body">
            <div>
                <div class="org-card-fill-row">
                    <span><strong>${r_count}</strong> / ${capacity} registered</span>
                    <span>$${Number(program.cost || 0).toFixed(2)}</span>
                </div>
                <div class="progress-track"><div class="progress-fill ${isFull ? "progress-full" : ""}" style="width:${pct}%"></div></div>
            </div>
            <div class="org-card-actions">
                <a class="btn" href="${rosterHref}">View roster</a>
                <a class="btn btn-primary" href="trip_detail.html?id=${program.program_id}">Manage trip</a>
            </div>
        </div>
    `;

    // broken external image links fall back to the demo photo
    const img = card.querySelector(".mt-card-img");
    img.onerror = () => { img.onerror = null; img.src = "images/trip-demo.jpg"; };

    card.querySelector(".mt-card-media").addEventListener("click", () => {
        window.location.href = `trip_detail.html?id=${program.program_id}`;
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
    const cards = document.querySelectorAll("#org-trips .mt-card");
    let visible = 0;

    cards.forEach(card => {
        const show = filter === "all" || card.dataset.status === filter;
        card.style.display = show ? "" : "none";
        if (show) visible++;
    });

    const empty = document.getElementById("org-trips-empty");
    const grid = document.getElementById("org-trips");
    const title = document.getElementById("empty-title");
    const text = document.getElementById("empty-text");

    if (visible === 0) {
        if (filter === "past") {
            title.textContent = "No completed trips yet";
            text.textContent = "Trips will move here after they wrap up.";
        } else if (filter === "upcoming") {
            title.textContent = "No upcoming trips";
            text.textContent = "Create a trip to start taking registrations.";
        } else {
            title.textContent = "No trips yet";
            text.textContent = "Create your first trip and it will show up here.";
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

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
