document.addEventListener('DOMContentLoaded', async () => {
  await checkAdmin();
  loadOrganizations();
});

async function loadOrganizations() {
  const container = document.getElementById('org-list');
  try {
    const res = await fetch('/organizations', { credentials: 'include' });
    if (!res.ok) throw new Error('Failed to load');
    const orgs = await res.json();

    if (!orgs.length) {
      container.innerHTML = '<p class="empty-state">No organizations yet. <a href="admin_add_org.html" class="link-btn">Add one.</a></p>';
      return;
    }

    container.innerHTML = orgs.map(org => `
      <div class="org-trip-row" style="cursor:pointer;" onclick="window.location.href='admin_edit_org.html?id=${org.organization_id}'">
        <div>
          <strong style="font-size:15px;">${esc(org.name)}</strong>
          <p>${esc(org.organization_type || '—')}${org.city ? ' &middot; ' + esc(org.city) : ''}${org.state ? ', ' + esc(org.state) : ''}</p>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">
          ${org.is_verified
            ? '<span class="role-pill">Verified</span>'
            : '<span class="role-pill" style="background:var(--green-tint);color:var(--muted);">Unverified</span>'}
          ${org.is_active
            ? '<span class="pill pill-open">Active</span>'
            : '<span class="pill pill-gray">Inactive</span>'}
          <span class="btn">Edit</span>
        </div>
      </div>
    `).join('');
  } catch {
    container.innerHTML = '<p class="empty-state">Failed to load organizations.</p>';
  }
}

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
