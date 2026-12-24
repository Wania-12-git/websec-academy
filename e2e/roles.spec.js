
const { test, expect } = require('@playwright/test');
const accounts = require('./accounts.json');

async function login(page, account) {
  await page.goto('/');
  await page.locator('#login-form input[name="email"]').fill(account.email);
  await page.locator('#login-form input[name="password"]').fill(account.password);
  await page.locator('#login-form button[type="submit"]').click();

  await expect(page.locator('#dashboard-section')).toBeVisible({
    timeout: 15000
  });
}

test('Admin can log in and sees admin workspace', async ({ page }) => {
  await login(page, accounts.admin);

  await expect(page.locator('#role-label'))
    .toHaveText('Administrator workspace');

  await expect(page.locator('#dashboard-content a[href="/admin.html"]'))
    .toBeVisible();
});

test('Teacher can log in and sees teacher workspace', async ({ page }) => {
  await login(page, accounts.teacher);

  await expect(page.locator('#role-label'))
    .toHaveText('Teacher workspace');

  await expect(page.locator('#dashboard-content a[href="/teacher.html"]'))
    .toBeVisible();
});

test('Student can log in and sees student workspace', async ({ page }) => {
  await login(page, accounts.student);

  await expect(page.locator('#role-label'))
    .toHaveText('Student workspace');

  await expect(page.locator('#student-class-section')).toBeVisible();
});
