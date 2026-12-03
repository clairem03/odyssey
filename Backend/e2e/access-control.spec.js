const { test, expect } = require('@playwright/test');
const { loginAs } = require('./helpers/auth');
const { PARTICIPANT } = require('./setup/fixtures');

// ─── Unauthenticated redirects ────────────────────────────────────────────────

test('unauthenticated user visiting my_trips → redirected to login', async ({ page }) => {
  await page.goto('/my_trips.html');
  await page.waitForURL('**/login.html', { timeout: 8000 });
  await expect(page).toHaveURL(/login\.html/);
});

test('unauthenticated user visiting profile → redirected to login', async ({ page }) => {
  await page.goto('/profile.html');
  await page.waitForURL('**/login.html', { timeout: 8000 });
  await expect(page).toHaveURL(/login\.html/);
});

test('unauthenticated user visiting admin_home → redirected to login', async ({ page }) => {
  await page.goto('/admin_home.html');
  await page.waitForURL('**/login.html', { timeout: 8000 });
  await expect(page).toHaveURL(/login\.html/);
});

test('unauthenticated user visiting organization_home → redirected to login', async ({ page }) => {
  await page.goto('/organization_home.html');
  await page.waitForURL('**/login.html', { timeout: 8000 });
  await expect(page).toHaveURL(/login\.html/);
});

// ─── Participant role restrictions ────────────────────────────────────────────

test('participant visiting admin_home → redirected to login or access denied', async ({ page }) => {
  await loginAs(page, PARTICIPANT);

  await page.goto('/admin_home.html');

  // Should be kicked back to login (auth.js redirects non-admin roles)
  await page.waitForURL('**/login.html', { timeout: 8000 });
  await expect(page).toHaveURL(/login\.html/);
});
