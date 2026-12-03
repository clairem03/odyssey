const { test, expect } = require('@playwright/test');
const { loginAs } = require('./helpers/auth');
const { PARTICIPANT, PROGRAM, PROGRAM_BROWSE } = require('./setup/fixtures');

// ─── Register new account ────────────────────────────────────────────────────

test('register new account → redirected to browse trips', async ({ page }) => {
  await page.goto('/login.html');

  // Switch to the Register tab
  await page.click('#register-tab');

  await page.fill('#first-name', 'New');
  await page.fill('#last-name',  'Tester');
  await page.fill('#email',      `new_${Date.now()}@test.com`);
  await page.fill('#password',   'Password1!');
  await page.click('#register-btn');

  await page.waitForURL('**/browse_trips.html', { timeout: 8000 });
  await expect(page).toHaveURL(/browse_trips\.html/);
});

// ─── Login ───────────────────────────────────────────────────────────────────

test('login as participant → lands on browse trips', async ({ page }) => {
  await loginAs(page, PARTICIPANT);
  await expect(page).toHaveURL(/browse_trips\.html/);
});

// ─── Browse trips ─────────────────────────────────────────────────────────────

test('browse trips page loads trip cards', async ({ page }) => {
  await loginAs(page, PARTICIPANT);

  // Wait for at least one trip card to appear (populated by browse_trips.js)
  await page.waitForSelector('.trip-card-new', { timeout: 8000 });
  await expect(page.locator('.trip-card-new').first()).toBeVisible();
});

test('unregistered trip appears on browse page', async ({ page }) => {
  await loginAs(page, PARTICIPANT);

  await page.waitForSelector('.trip-card-new', { timeout: 8000 });
  // PROGRAM_BROWSE has no pre-seeded registration so it appears in the grid
  await expect(page.getByText(PROGRAM_BROWSE.program_name)).toBeVisible();
});

// ─── Register for a trip ──────────────────────────────────────────────────────

test('participant registers for a trip → confirmation shown', async ({ page }) => {
  await loginAs(page, PARTICIPANT);

  await page.waitForSelector('.trip-card-new', { timeout: 8000 });

  // Click the first trip card
  await page.locator('.trip-card-new').first().click();
  await page.waitForURL('**/trip_homepage_register.html**', { timeout: 8000 });

  // Check waiver and confirm
  await page.check('#waiver');
  await page.click('#home-reg-btn');
  await page.click('#confirm-reg-yes');

  // The confirm message or a success indicator should appear
  // (the button is hidden after registration)
  await expect(page.locator('#home-reg-btn')).toBeHidden({ timeout: 8000 });
});

// ─── My Trips ─────────────────────────────────────────────────────────────────

// globalSetup seeds a registration for PARTICIPANT so this test is self-contained
// and doesn't depend on the "registers for a trip" test having run first.
test('registered trip appears on My Trips page', async ({ page }) => {
  await loginAs(page, PARTICIPANT);

  await page.goto('/my_trips.html');
  await page.waitForSelector('#my-trip-grid', { timeout: 8000 });

  await expect(page.getByText(PROGRAM.program_name)).toBeVisible();
});
