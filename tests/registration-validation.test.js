const test = require('node:test');
const assert = require('node:assert/strict');
const validateRegistration = require('../server/middleware/validateRegistration');

function runMiddleware(body) {
  const req = { body: { ...body } };
  let statusCode = 200;
  let responseBody;
  let nextCalled = false;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      responseBody = payload;
      return this;
    }
  };
  validateRegistration(req, res, () => { nextCalled = true; });
  return { req, statusCode, responseBody, nextCalled };
}

test('accepts a valid student registration and normalizes name/email', () => {
  const result = runMiddleware({ name: '  Alex  ', email: ' ALEX@Example.com ', password: '12345678' });
  assert.equal(result.nextCalled, true);
  assert.equal(result.req.body.name, 'Alex');
  assert.equal(result.req.body.email, 'alex@example.com');
  assert.equal(result.req.body.role, 'student');
});

test('accepts teacher registration but does not permit admin registration', () => {
  const teacher = runMiddleware({ name: 'Teacher', email: 't@example.com', password: '12345678', role: 'teacher' });
  const admin = runMiddleware({ name: 'Admin', email: 'a@example.com', password: '12345678', role: 'admin' });
  assert.equal(teacher.nextCalled, true);
  assert.equal(admin.nextCalled, false);
  assert.equal(admin.statusCode, 400);
});

test('rejects passwords shorter than eight characters', () => {
  const result = runMiddleware({ name: 'Student', email: 's@example.com', password: '1234567' });
  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 400);
  assert.equal(result.responseBody.minimumPasswordLength, 8);
});

test('rejects malformed email and oversized password', () => {
  const malformedEmail = runMiddleware({ name: 'Student', email: 'not-an-email', password: '12345678' });
  const oversizedPassword = runMiddleware({ name: 'Student', email: 's@example.com', password: 'x'.repeat(129) });
  assert.equal(malformedEmail.nextCalled, false);
  assert.equal(oversizedPassword.nextCalled, false);
});
