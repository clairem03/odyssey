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

// Notification bell (issue #42) — wired globally so pages don't need their own JS.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.app-header').forEach(initNotifBell);
});

function initNotifBell(header) {
  const avatar = header.querySelector('.avatar');
  if (!avatar) return;

  // wrap bell + avatar together so they share the header's last grid slot
  const actions = document.createElement('div');
  actions.className = 'header-actions';
  avatar.before(actions);

  const bellWrap = document.createElement('div');
  bellWrap.className = 'notif-bell-wrap';
  bellWrap.innerHTML = `
    <button type="button" class="notif-bell" aria-label="Notifications">
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
        <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
      </svg>
      <span class="notif-badge" hidden></span>
    </button>
    <div class="notif-dropdown-menu"></div>
  `;
  actions.appendChild(bellWrap);
  actions.appendChild(avatar);

  const bell = bellWrap.querySelector('.notif-bell');
  const badge = bellWrap.querySelector('.notif-badge');
  const menu = bellWrap.querySelector('.notif-dropdown-menu');
  let loaded = false;

  refreshUnreadCount(badge);

  bell.addEventListener('click', async () => {
    const opening = !menu.classList.contains('open');
    menu.classList.toggle('open');
    if (opening && !loaded) {
      loaded = true;
      await loadNotifications(menu, badge);
    }
  });

  document.addEventListener('click', (e) => {
    if (!bellWrap.contains(e.target)) menu.classList.remove('open');
  });
}

async function refreshUnreadCount(badge) {
  try {
    const res = await fetch('/notifications/unread-count', { credentials: 'include' });
    if (!res.ok) return;
    const { count } = await res.json();
    if (count > 0) {
      badge.textContent = count > 9 ? '9+' : String(count);
      badge.hidden = false;
    } else {
      badge.hidden = true;
    }
  } catch {}
}

async function loadNotifications(menu, badge) {
  menu.innerHTML = '<p class="notif-empty">Loading…</p>';
  try {
    const res = await fetch('/notifications', { credentials: 'include' });
    if (!res.ok) {
      menu.innerHTML = '<p class="notif-empty">Could not load notifications.</p>';
      return;
    }
    const items = await res.json();
    if (items.length === 0) {
      menu.innerHTML = '<p class="notif-empty">No notifications yet.</p>';
      return;
    }
    menu.innerHTML = '';
    items.forEach(n => menu.appendChild(buildNotifItem(n, badge)));
  } catch {
    menu.innerHTML = '<p class="notif-empty">Could not load notifications.</p>';
  }
}

function buildNotifItem(n, badge) {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'notif-item' + (n.is_read ? '' : ' unread');
  item.innerHTML = `<strong>${escapeNotifHtml(n.title)}</strong><span>${escapeNotifHtml(n.body || '')}</span>`;

  item.addEventListener('click', async () => {
    if (!n.is_read) {
      try {
        await fetch(`/notifications/${n.notification_id}/read`, { method: 'PUT', credentials: 'include' });
      } catch {}
      n.is_read = true;
      item.classList.remove('unread');
      refreshUnreadCount(badge);
    }
    if (n.program_id) window.location.href = `trip_homepage.html?id=${n.program_id}`;
  });

  return item;
}

function escapeNotifHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
