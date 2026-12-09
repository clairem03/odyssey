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
    if (!data) return false;

    // Allow organizations
    if (data.user.role === "organization") {
        return true;
    }

    try {
        // Get trips the user leads
        const response = await fetch("/programs/leading", {
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Failed to check leader permissions");
        }

        const leadingTrips = await response.json();

        // Check if user leads this specific trip
        const isLeader = leadingTrips.some(
            trip => String(trip.program_id) === String(programId)
        );

        if (isLeader) {
            return true;
        }

    } catch (err) {
        console.error(err);
    }

    window.location.href = "/login.html";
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
