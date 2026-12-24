
const { test, expect } = require('@playwright/test');

test('Unauthenticated session returns no user', async ({ request }) => {
  const response = await request.get('/api/auth/me');

  expect(response.ok()).toBeTruthy();

  const data = await response.json();
  expect(data.user).toBeFalsy();
});

test('CSRF endpoint provides a token', async ({ request }) => {
  const response = await request.get('/api/auth/csrf');

  expect(response.ok()).toBeTruthy();

  const data = await response.json();
  expect(data.csrfToken).toBeTruthy();
});

test('Protected admin API rejects unauthenticated access', async ({ request }) => {
  const response = await request.get('/api/admin/contact-messages');

  expect(response.status()).toBe(401);
});



test('All teacher endpoints reject unauthenticated access', async ({ request }) => {
  const endpoints = [
    '/api/teacher/catalog',
    '/api/teacher/classes',
    '/api/teacher/lessons',
    '/api/teacher/students',
    '/api/teacher/submissions',
    '/api/teacher/analytics'
  ];

  for (const endpoint of endpoints) {
    const response = await request.get(endpoint);

    expect(
      response.status(),
      `${endpoint} should reject unauthenticated access`
    ).toBe(401);
  }
});


test('Student endpoint rejects unauthenticated access', async ({ request }) => {
  const response = await request.get('/api/student/class');

  expect(response.status()).toBe(401);
});

