// js for my trips calendar page

const params = new URLSearchParams(window.location.search);
const userId = localStorage.getItem("userId");
const role = localStorage.getItem("role");

let viewYear;
let viewMonth; // 0-11
let myTrips = [];
let selectedTripId = null;

document.addEventListener("DOMContentLoaded", () => {
  const homeLink = document.getElementById("home-link");
  if (homeLink) {
    homeLink.href =
      role === "admin" ? "organization_home.html" : "home_traveler.html";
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
  // TODO: replace hardcoded trips with fetch from /registrations + /programs

  myTrips = [
    {
      program_id: 1,
      program_name: "Boundary Waters Canoe Expedition",
      start_date: "2026-10-10",
      end_date: "2026-10-13",
      location: "Boundary Waters, MN",
      image_url: "./images/loginbackground.jpeg",
      status: "active",
    },
    {
      program_id: 4,
      program_name: "Horseback Riding Day Trip",
      start_date: "2026-10-24",
      end_date: "2026-10-24",
      location: "Riverside Ranch",
      image_url: "./images/loginbackground.jpeg",
      status: "active",
    },
    {
      program_id: 2,
      program_name: "Ice Climbing Weekend",
      start_date: "2026-12-05",
      end_date: "2026-12-07",
      location: "Sandstone, MN",
      image_url: "./images/loginbackground.jpeg",
      status: "active",
    },
    {
      program_id: 3,
      program_name: "Winter Survival Skills",
      start_date: "2027-01-16",
      end_date: "2027-01-18",
      location: "Backcountry Basecamp",
      image_url: "./images/loginbackground.jpeg",
      status: "waitlisted",
    },
  ];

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

  const badgeClass = trip.status === "waitlisted" ? "waitlisted" : "registered";
  const badgeLabel = trip.status === "waitlisted" ? "Waitlisted" : "Registered";

  panel.innerHTML = `
    <div class="selected-trip-card">
      <div class="trip-photo" style="background-image:url('${trip.image_url}')"></div>
      <div class="trip-body">
        <div class="meta-row">
          <span class="selected-label">SELECTED TRIP</span>
          <span class="badge ${badgeClass}">${badgeLabel}</span>
        </div>
        <h3>${escapeHtml(trip.program_name)}</h3>
        <div class="info-line">${formatDateRange(trip.start_date, trip.end_date)}</div>
        <div class="info-line">${escapeHtml(trip.location || "Location TBD")}</div>
        <hr>
        <a class="view-details-link" href="trip_detail.html?id=${trip.program_id}">View Trip Details →</a>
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
      const badgeClass =
        trip.status === "waitlisted" ? "waitlisted" : "registered";
      const badgeLabel =
        trip.status === "waitlisted" ? "Waitlisted" : "Registered";
      return `
        <div class="upcoming-trip-item" data-trip-id="${trip.program_id}">
          <div>
            <div class="name">${escapeHtml(trip.program_name)}</div>
            <div class="date">${formatDateRange(trip.start_date, trip.end_date)}</div>
          </div>
          <span class="badge ${badgeClass}">${badgeLabel}</span>
        </div>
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