// js for my trips calendar page

const params = new URLSearchParams(window.location.search);
const userId = localStorage.getItem("userId");
const role = localStorage.getItem("role");

let viewYear;
let viewMonth; // 0-11
let myTrips = [];
let selectedTripId = null;

document.addEventListener("DOMContentLoaded", async () => {
  const auth = await checkAuth();
  if (!auth) return;
  const homeLink = document.getElementById("home-link");
  if (homeLink) {
    homeLink.href =
      role === "admin" ? "organization_home.html" : "browse_trips.html";
  }

  document.getElementById("prev-month").addEventListener("click", () => {
    changeMonth(-1);
  });
  document.getElementById("next-month").addEventListener("click", () => {
    changeMonth(1);
  });

  loadMyTrips();
});

async function loadMyTrips() {
  try {
    const [regRes, leadingRes] = await Promise.all([
      fetch("/registrations/full"),
      fetch("/programs/leading", { credentials: "include" }),
    ]);
    const registrations = regRes.ok ? await regRes.json() : [];
    const leadingPrograms = leadingRes.ok ? await leadingRes.json() : [];

    //same trips as the my trips list: active registrations + trips the user leads
    const myRegs = registrations.filter(
      (r) => Number(r.user_id) === Number(userId) && r.status === "active",
    );
    const registeredPrograms = await Promise.all(
      myRegs.map((r) => fetch(`/programs/${r.program_id}`).then((res) => res.json())),
    );

    myTrips = registeredPrograms.map((p) => toCalendarTrip(p, "registered"));
    leadingPrograms.forEach((p) => {
      if (!myTrips.some((t) => t.program_id === Number(p.program_id))) {
        myTrips.push(toCalendarTrip(p, "leader"));
      }
    });
  } catch (err) {
    console.error("Error loading trips:", err);
    myTrips = [];
  }

  // soonest first
  myTrips.sort(
    (a, b) => parseLocalDate(a.start_date) - parseLocalDate(b.start_date),
  );

  const today = stripTime(new Date());
  const soonest =
    myTrips.find((t) => parseLocalDate(t.end_date) >= today) || myTrips[0];

  const initialDate = soonest ? parseLocalDate(soonest.start_date) : today;
  viewYear = initialDate.getFullYear();
  viewMonth = initialDate.getMonth();
  selectedTripId = soonest ? soonest.program_id : null;

  renderCalendar();
  renderSelectedTrip();
  renderUpcomingList();
}

function changeMonth(delta) {
  viewMonth += delta;
  if (viewMonth < 0) {
    viewMonth = 11;
    viewYear -= 1;
  } else if (viewMonth > 11) {
    viewMonth = 0;
    viewYear += 1;
  }
  renderCalendar();
}

function renderCalendar() {
  const monthLabel = document.getElementById("month-label");
  const grid = document.getElementById("calendar-grid");

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  monthLabel.textContent = `${monthNames[viewMonth]} ${viewYear}`;

  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const startWeekday = firstOfMonth.getDay(); // 0 = Sunday
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

  let html = "";
  for (let i = 0; i < totalCells; i++) {
    const cellIndex = i - startWeekday;
    let cellDate, otherMonth;

    if (cellIndex < 0) {
      cellDate = new Date(
        viewYear,
        viewMonth - 1,
        daysInPrevMonth + cellIndex + 1,
      );
      otherMonth = true;
    } else if (cellIndex >= daysInMonth) {
      cellDate = new Date(viewYear, viewMonth + 1, cellIndex - daysInMonth + 1);
      otherMonth = true;
    } else {
      cellDate = new Date(viewYear, viewMonth, cellIndex + 1);
      otherMonth = false;
    }

    const dateStr = formatISODate(cellDate);
    const eventsForDay = tripsOnDate(cellDate);

    let innerHtml = `<div class="day-num">${cellDate.getDate()}</div>`;

    eventsForDay.forEach((trip) => {
      const isStart = trip.start_date === dateStr;
      const isSelected = trip.program_id === selectedTripId;

      if (isStart) {
        innerHtml += `<div class="event-chip" data-trip-id="${trip.program_id}" title="${escapeHtml(trip.program_name)}">${escapeHtml(shortName(trip.program_name))}</div>`;
      }
      innerHtml += `<div class="event-bar ${isSelected ? "selected" : ""}" data-trip-id="${trip.program_id}"></div>`;
    });

    html += `<div class="day-cell ${otherMonth ? "other-month" : ""}" data-date="${dateStr}">${innerHtml}</div>`;
  }

  grid.innerHTML = html;

  grid.querySelectorAll("[data-trip-id]").forEach((el) => {
    el.addEventListener("click", () => {
      selectedTripId = Number(el.dataset.tripId);
      renderCalendar();
      renderSelectedTrip();
    });
  });
}

function tripsOnDate(date) {
  return myTrips.filter((trip) => {
    const start = parseLocalDate(trip.start_date);
    const end = parseLocalDate(trip.end_date);
    return date >= start && date <= end;
  });
}

function renderSelectedTrip() {
  const panel = document.getElementById("selected-trip-panel");
  const trip = myTrips.find((t) => t.program_id === selectedTripId);

  if (!trip) {
    panel.innerHTML = `<p style="font-size:13px;color:#888;">No trip selected.</p>`;
    return;
  }

  const badgeLabel = trip.tripRole === "leader" ? "Trip Leader" : "Registered";

  panel.innerHTML = `
    <div class="selected-trip-card">
      <div class="trip-photo" style="background-image:url('${trip.image_url}')"></div>
      <div class="trip-body">
        <div class="meta-row">
          <span class="selected-label">SELECTED TRIP</span>
          <span class="badge registered">${badgeLabel}</span>
                  </div>
        <h3>${escapeHtml(trip.program_name)}</h3>
        <div class="info-line">${formatDateRange(trip.start_date, trip.end_date)}
        </div>
        <div class="info-line">${escapeHtml(trip.category || "")}</div>        <hr>
        <a class="view-details-link" href="trip_homepage.html?id=${trip.program_id}">View Trip Details →</a>
      </div>
    </div>
  `;
}

function renderUpcomingList() {
  const list = document.getElementById("upcoming-trip-list");
  const today = stripTime(new Date());

  const upcoming = myTrips.filter(
    (t) =>
      t.program_id !== selectedTripId && parseLocalDate(t.end_date) >= today,
  );

  if (upcoming.length === 0) {
    list.innerHTML = `<p style="font-size:13px;color:#888;">No other upcoming trips.</p>`;
    return;
  }

  list.innerHTML = upcoming
    .map((trip) => {
      const badgeLabel =
        trip.tripRole === "leader" ? "Trip Leader" : "Registered";
      return `
        <div class="upcoming-trip-item" data-trip-id="${trip.program_id}">
          <div>
            <div class="name">${escapeHtml(trip.program_name)}</div>
            <div class="date">${formatDateRange(trip.start_date, trip.end_date)}
            </div>
          </div>
          <span class="badge registered">${badgeLabel}</span>        </div>
      `;
    })
    .join("");

  list.querySelectorAll("[data-trip-id]").forEach((el) => {
    el.addEventListener("click", () => {
      selectedTripId = Number(el.dataset.tripId);
      const trip = myTrips.find((t) => t.program_id === selectedTripId);
      if (trip) {
        const tripStart = parseLocalDate(trip.start_date);
        viewYear = tripStart.getFullYear();
        viewMonth = tripStart.getMonth();
      }
      renderCalendar();
      renderSelectedTrip();
      renderUpcomingList();
    });
  });
}

// helpers

function stripTime(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

// new Date("YYYY-MM-DD") uses UTC and can land a day early, so parse as local
function parseLocalDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatISODate(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

//keeps only what the calendar needs. dates come back from the db as full timestamps
//("2026-12-05T06:00:00.000Z"), so trim them to "YYYY-MM-DD" for parseLocalDate
function toCalendarTrip(prog, tripRole) {
  return {
    program_id: Number(prog.program_id),
    program_name: prog.program_name,
    start_date: String(prog.start_date).slice(0, 10),
    end_date: String(prog.end_date).slice(0, 10),
    category: prog.category,
    image_url: prog.image_url,
    tripRole: tripRole,
  };
}

function shortName(name) {
  return name.length > 16 ? name.slice(0, 14) + "…" : name;
}

function formatDateRange(startDate, endDate) {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  const startMonth = start.toLocaleString("default", { month: "short" });
  const endMonth = end.toLocaleString("default", { month: "short" });
  const startDay = start.getDate();
  const endDay = end.getDate();
  const year = end.getFullYear();

  if (startMonth === endMonth) {
    return `${startMonth} ${startDay}-${endDay}, ${year}`;
  }
  return `${startMonth} ${startDay} - ${endMonth} ${endDay}, ${year}`;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}