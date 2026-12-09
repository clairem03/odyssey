async function checkAuth() {
  const res = await fetch('/users/me', { credentials: 'include' });
  if (!res.ok) {
    window.location.href = '/login.html';
    return null;
  }
  const data = await res.json();
  const user = data.user ?? data;
  const initials = ((user.first_name?.[0] ?? '') + (user.last_name?.[0] ?? '')).toUpperCase();
  if (initials) {
    document.querySelectorAll('.avatar').forEach(el => { el.textContent = initials; });
  }
  return data;
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted) checkAuth();
});

async function checkOrg() {
  const data = await checkAuth();
  if (!data) return;
  if (data.user.role !== 'organization') {
    window.location.href = '/login.html';
  }
}

async function checkOrgOrLeader() {
    const data = await checkAuth();

    console.log("Auth data:", data);
    console.log("Current trip ID:", programId);

    if (!data) return false;

    console.log("User role:", data.user.role);

    if (data.user.role === "organization") {
        return true;
    }

    try {
        const response = await fetch("/programs/leading", {
            credentials: "include"
        });

        console.log("Response status:", response.status);

        if (!response.ok) {
            throw new Error("Failed to fetch leading trips");
        }

        const leadingTrips = await response.json();

        console.log("Leading trips:", leadingTrips);

        const isLeader = leadingTrips.some(
            trip => String(trip.program_id) === String(programId)
        );

        console.log("Is trip leader:", isLeader);

        if (isLeader) {
            return true;
        }

    } catch (err) {
        console.error(err);
    }

    console.error("Access denied");

    // Temporarily disable redirect for debugging
    // window.location.href = "/login.html";

    return false;
}

async function checkAdmin() {
  const data = await checkAuth();
  if (!data) return;
  if (data.user.role !== 'admin') {
    window.location.href = '/login.html';
  }
}

async function logout() {
  try {
    await fetch('/users/logout', { method: 'POST', credentials: 'include' });
  } catch {}
  localStorage.removeItem('userId');
  localStorage.removeItem('role');
  window.location.href = '/login.html?logout=1';
}
