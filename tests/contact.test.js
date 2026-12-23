const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = relative =>
  fs.readFileSync(
    path.join(__dirname, '..', relative),
    'utf8'
  );

test('public contact route applies rate limiting', () => {
  const routes = read('server/routes/contactRoutes.js');

  assert.match(routes, /express-rate-limit/);
  assert.match(routes, /limit:\s*5/);
  assert.match(routes, /contact\.submit/);
});

test('contact inbox requires designated administrator access', () => {
  const routes = read('server/routes/adminRoutes.js');

  assert.match(
    routes,
    /const adminOnly = \[requireAuth, requireSoleAdmin\]/
  );

  assert.match(routes, /\/contact-messages/);
  assert.match(routes, /requireSoleAdmin/);
});

test('contact controller uses parameterized SQL', () => {
  const controller =
    read('server/controllers/contactController.js');

  assert.match(
    controller,
    /VALUES \(\$1, \$2, \$3, \$4\)/
  );

  assert.match(
    controller,
    /\['new', 'read', 'resolved'\]/
  );

  assert.match(controller, /LIMIT 100/);
});

test('contact migration creates an additional protected table', () => {
  const migration =
    read('database/migrations/002-contact-messages.sql');

  assert.match(
    migration,
    /CREATE TABLE IF NOT EXISTS contact_messages/
  );

  assert.match(
    migration,
    /CHECK \(status IN \('new', 'read', 'resolved'\)\)/
  );

  assert.match(
    migration,
    /CREATE INDEX IF NOT EXISTS/
  );
});

test('contact form uses CSRF protection', () => {
  const form = read('public/contact.js');

  assert.match(form, /\/api\/auth\/csrf/);
  assert.match(form, /X-CSRF-Token/);
  assert.match(form, /\/api\/contact/);
});

test('admin inbox displays untrusted messages as text', () => {
  const admin = read('public/admin.js');

  assert.match(
    admin,
    /body\.textContent = item\.message/
  );

  assert.doesNotMatch(admin, /\.innerHTML\s*=/);
});