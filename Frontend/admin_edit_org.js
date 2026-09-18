let orgId = null;
let accountEmail = null;

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  orgId = params.get('id');
  if (!orgId) { window.location.href = '/admin_home.html'; return; }
  await loadOrg();
});

async function loadOrg() {
  try {
    const res = await fetch(`/organizations/${orgId}`, { credentials: 'include' });
    if (!res.ok) throw new Error();
    const org = await res.json();

    if (org.user_id) {
      try {
        const userRes = await fetch(`/users/${org.user_id}`, { credentials: 'include' });
        if (userRes.ok) {
          const user = await userRes.json();
          accountEmail = user.email || '';
          document.getElementById('account-email').value = accountEmail;
        }
      } catch {}
    }

    document.getElementById('org-title').textContent = org.name || 'Edit Organization';
    document.getElementById('org-name').value = org.name || '';
    document.getElementById('description').value = org.description || '';
    document.getElementById('org-type').value = org.organization_type || '';
    document.getElementById('founded-date').value = org.founded_date ? org.founded_date.split('T')[0] : '';
    document.getElementById('org-email').value = org.email || '';
    document.getElementById('phone').value = org.phone || '';
    document.getElementById('website').value = org.website || '';
    document.getElementById('address').value = org.address || '';
    document.getElementById('city').value = org.city || '';
    document.getElementById('state').value = org.state || '';
    document.getElementById('zip-code').value = org.zip_code || '';
    document.getElementById('country').value = org.country || '';
    document.getElementById('is-verified').checked = !!org.is_verified;
    document.getElementById('is-active').checked = org.is_active !== false;
  } catch {
    showBanner('Failed to load organization.', 'error');
  }
}

async function saveOrg() {
  const name = document.getElementById('org-name').value.trim();
  if (!name) { showBanner('Organization name is required.', 'error'); return; }

  const body = {
    contact_email: accountEmail,
    name,
    description: document.getElementById('description').value.trim(),
    organization_type: document.getElementById('org-type').value.trim(),
    founded_date: document.getElementById('founded-date').value || null,
    email: document.getElementById('org-email').value.trim(),
    phone: document.getElementById('phone').value.trim(),
    website: document.getElementById('website').value.trim(),
    address: document.getElementById('address').value.trim(),
    city: document.getElementById('city').value.trim(),
    state: document.getElementById('state').value.trim(),
    zip_code: document.getElementById('zip-code').value.trim(),
    country: document.getElementById('country').value.trim(),
    is_verified: document.getElementById('is-verified').checked,
    is_active: document.getElementById('is-active').checked,
  };

  try {
    const res = await fetch(`/organizations/${orgId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error();
    showBanner('Organization updated successfully.', 'success');
  } catch {
    showBanner('Failed to save changes.', 'error');
  }
}

function openDeleteModal() {
  document.getElementById('confirm-input').value = '';
  document.getElementById('confirm-input').style.borderColor = '';
  document.getElementById('delete-modal').classList.add('active');
}

function closeDeleteModal() {
  document.getElementById('delete-modal').classList.remove('active');
}

async function confirmDelete() {
  const val = document.getElementById('confirm-input').value.trim().toLowerCase();
  if (val !== 'confirm') {
    document.getElementById('confirm-input').style.borderColor = 'var(--danger)';
    document.getElementById('confirm-input').focus();
    return;
  }
  try {
    const res = await fetch(`/organizations/${orgId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!res.ok) throw new Error();
    window.location.href = '/admin_home.html';
  } catch {
    closeDeleteModal();
    showBanner('Failed to delete organization.', 'error');
  }
}

function showBanner(msg, type) {
  const el = document.getElementById('banner');
  el.textContent = msg;
  el.className = `auth-banner ${type}`;
  el.style.display = 'block';
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  if (type === 'success') setTimeout(() => { el.style.display = 'none'; }, 4000);
}
