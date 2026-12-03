/**
 * Log in via the UI and wait for the redirect to complete.
 * Returns the page, now sitting on the post-login destination.
 */
async function loginAs(page, { email, password }) {
  await page.goto('/login.html');

  await page.fill('#email-l', email);
  await page.fill('#login-password', password);
  await page.click('#login-btn');

  // Wait for redirect away from login page
  await page.waitForURL(url => !url.pathname.endsWith('login.html'), { timeout: 8000 });
}

module.exports = { loginAs };
