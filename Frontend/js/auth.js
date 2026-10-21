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

// Turns every plain "avatar -> profile page" link into a small dropdown
// (View Profile / Log out) so logging out doesn't require opening the
// full profile page first. Admin pages use a bare <span class="avatar">
// with their own inline "Log out" button, so this selector skips them.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a.avatar[href]').forEach(initProfileDropdown);
});

function initProfileDropdown(avatarLink) {
  const wrapper = document.createElement('div');
  wrapper.className = 'profile-dropdown';

  const menu = document.createElement('div');
  menu.className = 'profile-dropdown-menu';
  menu.innerHTML = `
    <a href="#" data-action="view-profile">View Profile</a>
    <button type="button" data-action="logout">Log out</button>
  `;

  avatarLink.replaceWith(wrapper);
  wrapper.appendChild(avatarLink);
  wrapper.appendChild(menu);

  avatarLink.addEventListener('click', (e) => {
    e.preventDefault();
    menu.classList.toggle('open');
  });

  // Read avatarLink.href at click time, not at init time: some pages
  // (e.g. trip_homepage_register.js) rewrite it after load based on role.
  menu.querySelector('[data-action="view-profile"]').addEventListener('click', (e) => {
    e.preventDefault();
    window.location.href = avatarLink.getAttribute('href');
  });
  menu.querySelector('[data-action="logout"]').addEventListener('click', logout);

  document.addEventListener('click', (e) => {
    if (!wrapper.contains(e.target)) menu.classList.remove('open');
  });
}
