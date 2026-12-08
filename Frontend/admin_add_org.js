document.getElementById('add-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const firstName  = document.getElementById('first-name').value.trim();
  const lastName   = document.getElementById('last-name').value.trim();
  const loginEmail = document.getElementById('login-email').value.trim();
  const orgName    = document.getElementById('org-name').value.trim();

  if (!firstName || !lastName || !loginEmail || !orgName) {
    showBanner('First name, last name, login email, and organization name are required.', 'error');
    return;
  }

  const btn = document.getElementById('submit-btn');
  btn.disabled = true;
  btn.textContent = 'Creating...';

  const crypto = require("crypto");

  function generatePassword() {
    return crypto.randomBytes(6).toString("base64url");
  }
  const password = generatePassword();
  
  try {
    // 1. Create user account with organization role
    const userRes = await fetch('/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        first_name: firstName,
        last_name: lastName,
        email: loginEmail,
        password: password,
        role: 'organization',
      }),
    });

    if(userRes.ok){
      console.log(userRes, "userRes");
    }

    if (!userRes.ok) {
      const err = await userRes.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create user account. The email may already be in use.');
    }

    // 2. Create the organization linked to that user
    const orgEmail = document.getElementById('org-email').value.trim() || loginEmail;
    const orgRes = await fetch('/organizations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        contact_email: loginEmail,
        name: orgName,
        description: document.getElementById('description').value.trim(),
        organization_type: document.getElementById('org-type').value.trim(),
        founded_date: document.getElementById('founded-date').value || null,
        email: orgEmail,
        phone: document.getElementById('phone').value.trim(),
        website: document.getElementById('website').value.trim(),
        address: document.getElementById('address').value.trim(),
        city: document.getElementById('city').value.trim(),
        state: document.getElementById('state').value.trim(),
        zip_code: document.getElementById('zip-code').value.trim(),
        is_verified: document.getElementById('is-verified').checked,
        is_active: document.getElementById('is-active').checked,
      }),
    });

    if (!orgRes.ok) {
      const err = await orgRes.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create organization.');
    }

   

    window.location.href = '/admin_home.html';
  } catch (err) {
    showBanner(err.message || 'Something went wrong. Please try again.', 'error');
    btn.disabled = false;
    btn.textContent = 'Create Organization';
  }
});

function showBanner(msg, type) {
  const el = document.getElementById('banner');
  el.textContent = msg;
  el.className = `auth-banner ${type}`;
  el.style.display = 'block';
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
