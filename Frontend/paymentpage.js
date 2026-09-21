// javascript for the cart / payment page: /paymentpage.html
// Cart = all of the logged-in user's active, unpaid registrations. Checkout popup pays them one by one.
const userId = localStorage.getItem("userId");
if (!userId) window.location.href = "login.html";

const payBtn = document.getElementById("pay-btn");
const payMessage = document.getElementById("pay-message");
const modal = document.getElementById("checkout-modal");
const confirmBtn = document.getElementById("checkout-confirm");
const cancelBtn = document.getElementById("checkout-cancel");
const checkoutMessage = document.getElementById("checkout-message");

let cart = [];       // [{ reg, trip }] still to pay
let paidItems = [];  // paid during this visit
let onClick = () => {};

document.addEventListener("DOMContentLoaded", () => {
  // logo link and the Home nav link both go to the role's home page (same as the other pages)
  const homeHref = localStorage.getItem("role") === "admin" ? "organization_home.html" : "home_traveler.html";
  const homeLink = document.getElementById("home-link");
  const homeNav = document.getElementById("home-link-nav");
  if (homeLink) homeLink.href = homeHref;
  if (homeNav) homeNav.href = homeHref;
  if (userId) loadCart();
});

payBtn.addEventListener("click", () => onClick());
confirmBtn.addEventListener("click", checkout);
cancelBtn.addEventListener("click", closeCheckout);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden && !cancelBtn.disabled) closeCheckout(); });

// ---------- small helpers ----------
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text; // textContent: names/categories are user-supplied
  return e;
}
const cost = (trip) => Number(trip.cost) || 0;
const money = (n) => "$" + (Number.isInteger(n) ? n : n.toFixed(2));
const price = (trip) => (cost(trip) === 0 ? "Free" : money(cost(trip)));
const byDate = (a, b) => new Date(a.trip.start_date) - new Date(b.trip.start_date);
const goTo = (url) => () => { window.location.href = url; };

function setMessage(node, text, cls) {
  node.textContent = text;
  node.className = "pay-message " + (cls || "");
}

function setButton(label, handler, disabled) {
  payBtn.textContent = label;
  payBtn.disabled = !!disabled;
  onClick = handler;
}

// progress bar: 0 = cart, 1 = checkout popup open, 2 = done
function setSteps(stage) {
  document.querySelectorAll("#pay-steps li").forEach((li, i) => {
    li.className = i < stage || stage === 2 ? "done" : i === stage ? "current" : "";
  });
}

// UTC parts (no +1 workaround): API dates are midnight UTC or later, so the UTC day is the trip day in any timezone
function formatDateRange(startDate, endDate) {
  const opts = { month: "long", timeZone: "UTC" };
  const start = new Date(startDate);
  const end = new Date(endDate);
  const startMonth = start.toLocaleString("en-US", opts);
  const endMonth = end.toLocaleString("en-US", opts);
  const startDay = start.getUTCDate();
  const endDay = end.getUTCDate();
  if (startMonth === endMonth) {
    return startDay === endDay ? `${startMonth} ${startDay}` : `${startMonth} ${startDay}–${endDay}`;
  }
  return `${startMonth} ${startDay} – ${endMonth} ${endDay}`;
}

// ---------- loading ----------
async function loadCart() {
  try {
    const [programs, regs] = await Promise.all([
      fetch("/programs").then((r) => r.json()),
      fetch(`/registrations?user_id=${userId}`).then((r) => r.json()),
    ]);
    if (!Array.isArray(programs) || !Array.isArray(regs)) throw new Error("bad response");

    cart = regs
      .filter((r) => r.status === "active" && !r.paid)
      .map((reg) => ({ reg, trip: programs.find((p) => String(p.program_id) === String(reg.program_id)) }))
      .filter((item) => item.trip)
      .sort(byDate);
    render();
  } catch (err) {
    console.error(err);
    document.getElementById("cart-list").textContent = "Could not load your cart.";
    setButton("Try again", () => window.location.reload());
    setMessage(payMessage, "Something went wrong while loading your cart.", "error");
  }
}

// ---------- cart view ----------
function itemCard(item, badge) {
  const { trip } = item;
  const days = Math.round((new Date(trip.end_date) - new Date(trip.start_date)) / 86400000) + 1;
  const card = el("article", "pay-card cart-item");
  const img = el("img", "pay-photo");
  img.src = trip.image_url || "images/trip-demo.jpg"; // demo fallback until every trip has an image_url
  img.alt = trip.program_name;
  img.onerror = () => { img.onerror = null; img.src = "images/trip-demo.jpg"; }; // external image_url links can break
  const tags = el("div", "trip-tags");
  tags.append(el("span", "pill pill-gray", trip.category || "Trip"));
  if (badge) tags.append(el("span", "pill pill-open", badge));
  const info = el("div", "pay-info");
  info.append(
    tags,
    el("h2", "cart-title", trip.program_name),
    el("p", "trip-meta", `${formatDateRange(trip.start_date, trip.end_date)} · ${days} ${days === 1 ? "day" : "days"}`),
    el("div", "cart-price", price(trip))
  );
  card.append(img, info);
  return card;
}

function lineRow(name, amount) {
  const row = el("div", "pay-row");
  row.append(el("span", null, name), el("span", null, amount));
  return row;
}

function render() {
  const list = document.getElementById("cart-list");
  const lines = document.getElementById("cart-lines");
  const title = document.getElementById("summary-title");
  list.replaceChildren();
  lines.replaceChildren();

  if (cart.length) {
    title.textContent = "Order Summary";
    cart.forEach((item) => {
      list.append(itemCard(item));
      lines.append(lineRow(item.trip.program_name, price(item.trip)));
    });
    document.getElementById("pay-total").textContent = money(cart.reduce((s, i) => s + cost(i.trip), 0));
    setButton("Proceed to Checkout", openCheckout);
  } else if (paidItems.length) {
    title.textContent = "Payment Complete";
    [...paidItems].sort(byDate).forEach((item) => list.append(itemCard(item, cost(item.trip) ? "Paid" : "Confirmed")));
    document.getElementById("pay-total").textContent = money(paidItems.reduce((s, i) => s + cost(i.trip), 0));
    setButton("View My Trips", goTo("my_trips.html"));
    setMessage(payMessage, "You're all set!", "ok");
  } else {
    title.textContent = "Order Summary";
    const empty = el("div", "pay-card cart-empty");
    empty.append(el("p", null, "Your cart is empty. Trips you register for will show up here until they are paid."));
    const link = el("a", null, "Browse trips");
    link.href = "browse_trips.html";
    empty.append(link);
    list.append(empty);
    document.getElementById("pay-total").textContent = "$0";
    setButton("Proceed to Checkout", () => {}, true);
  }
  setSteps(!modal.hidden ? 1 : cart.length || !paidItems.length ? 0 : 2);
}

// ---------- checkout popup ----------
function fillCheckout() {
  const total = cart.reduce((s, i) => s + cost(i.trip), 0);
  const lines = document.getElementById("checkout-lines");
  lines.replaceChildren(...cart.map((i) => lineRow(i.trip.program_name, price(i.trip))));
  document.getElementById("checkout-total").textContent = money(total);
  confirmBtn.textContent = total === 0 ? "Confirm ($0)" : "Confirm & Pay " + money(total);
}

function openCheckout() {
  setMessage(checkoutMessage, "");
  fillCheckout();
  setSteps(1);
  modal.hidden = false;
}

function closeCheckout() {
  modal.hidden = true;
  setSteps(cart.length || !paidItems.length ? 0 : 2);
}

async function checkout() {
  confirmBtn.disabled = true;
  cancelBtn.disabled = true;
  setMessage(checkoutMessage, "");
  let ok = false;
  let message = "Payment failed. Please try again.";
  try {
    const res = await fetch("/registrations/pay", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registration_ids: cart.map((i) => i.reg.registration_id) }),
    });
    ok = res.ok;
    if (!ok) message = (await res.json()).message || message;
  } catch (err) {
    console.error(err);
  }
  confirmBtn.disabled = false;
  cancelBtn.disabled = false;

  if (ok) {
    paidItems.push(...cart);
    cart = [];
    modal.hidden = true;
    render();
    setSteps(2);
    return;
  }
  // server pays all or nothing; reload the cart in case it changed (e.g. already paid in another tab)
  await loadCart();
  if (cart.length) {
    fillCheckout();
    setMessage(checkoutMessage, message, "error");
  } else {
    closeCheckout();
  }
}
