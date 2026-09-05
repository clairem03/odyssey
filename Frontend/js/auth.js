async function checkAuth() {
  const res = await fetch('/users/me', { credentials: 'include' });
  if (!res.ok) {
    window.location.href = '/login.html';
    return null;
  }
  return res.json();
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

async function checkAdmin() {
  const data = await checkAuth();
  if (!data) return;
  if (data.user.role !== 'admin') {
    window.location.href = '/login.html';
  }
}
