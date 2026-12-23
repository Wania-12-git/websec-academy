
const test = require('node:test');
const assert = require('node:assert/strict');

const csrf = require('../server/middleware/csrf');
const sameOrigin = require('../server/middleware/sameOrigin');

function responseMock() {
  return {
    statusCode: 200,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(value) {
      this.body = value;
      return this;
    }
  };
}

test('safe HTTP methods do not require a CSRF token', () => {
  let continued = false;

  csrf.requireToken(
    {
      method: 'GET',
      get: () => undefined,
      session: {}
    },
    responseMock(),
    () => {
      continued = true;
    }
  );

  assert.equal(continued, true);
});

test('state-changing requests reject a missing CSRF token', () => {
  const res = responseMock();
  let continued = false;

  csrf.requireToken(
    {
      method: 'POST',
      get: () => undefined,
      session: {
        csrfToken: 'expected-token'
      }
    },
    res,
    () => {
      continued = true;
    }
  );

  assert.equal(continued, false);
  assert.equal(res.statusCode, 403);
  assert.equal(
    res.body.message,
    'Invalid or missing security token.'
  );
});

test('state-changing requests accept a matching CSRF token', () => {
  const token = 'test-csrf-token';
  let continued = false;

  csrf.requireToken(
    {
      method: 'POST',
      get: name =>
        name === 'x-csrf-token' ? token : undefined,
      session: {
        csrfToken: token
      }
    },
    responseMock(),
    () => {
      continued = true;
    }
  );

  assert.equal(continued, true);
});

test('state-changing requests reject an incorrect CSRF token', () => {
  const res = responseMock();
  let continued = false;

  csrf.requireToken(
    {
      method: 'DELETE',
      get: () => 'incorrect-token',
      session: {
        csrfToken: 'expected-token'
      }
    },
    res,
    () => {
      continued = true;
    }
  );

  assert.equal(continued, false);
  assert.equal(res.statusCode, 403);
});

test('CSRF token endpoint creates and saves a session token', async () => {
  const req = {
    session: {
      save(callback) {
        callback(null);
      }
    }
  };

  const res = responseMock();

  csrf.issueToken(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(typeof req.session.csrfToken, 'string');
  assert.equal(req.session.csrfToken.length > 20, true);

  assert.deepEqual(res.body, {
    csrfToken: req.session.csrfToken
  });
});

test('same-origin middleware allows matching and absent origins', () => {
  let matchingOriginPassed = false;

  sameOrigin(
    {
      method: 'POST',
      get: name =>
        name === 'origin'
          ? 'http://localhost:3000'
          : name === 'host'
            ? 'localhost:3000'
            : undefined,
      protocol: 'http'
    },
    responseMock(),
    () => {
      matchingOriginPassed = true;
    }
  );

  let absentOriginPassed = false;

  sameOrigin(
    {
      method: 'POST',
      get: name =>
        name === 'host'
          ? 'localhost:3000'
          : undefined,
      protocol: 'http'
    },
    responseMock(),
    () => {
      absentOriginPassed = true;
    }
  );

  assert.equal(matchingOriginPassed, true);
  assert.equal(absentOriginPassed, true);
});

test('same-origin middleware rejects a different origin', () => {
  const res = responseMock();
  let continued = false;

  sameOrigin(
    {
      method: 'POST',
      get: name =>
        name === 'origin'
          ? 'https://attacker.example'
          : name === 'host'
            ? 'localhost:3000'
            : undefined,
      protocol: 'http'
    },
    res,
    () => {
      continued = true;
    }
  );

  assert.equal(continued, false);
  assert.equal(res.statusCode, 403);
  assert.equal(
    res.body.message,
    'Cross-origin request blocked.'
  );
});

test('teacher role middleware allows teachers', () => {
  const requireRole = require('../server/middleware/requireRole');

  let continued = false;

  requireRole('teacher')(
    {
      session: {
        user: {
          id: 12,
          role: 'teacher'
        }
      }
    },
    responseMock(),
    () => {
      continued = true;
    }
  );

  assert.equal(continued, true);
});

test('teacher role middleware rejects students without removing role protection', () => {
  const requireRole = require('../server/middleware/requireRole');
  const res = responseMock();

  let continued = false;

  requireRole('teacher')(
    {
      session: {
        user: {
          id: 13,
          role: 'student'
        }
      }
    },
    res,
    () => {
      continued = true;
    }
  );

  assert.equal(continued, false);
  assert.equal(res.statusCode, 403);

  assert.equal(
    res.body.message,
    'You do not have permission to do that.'
  );
});

test('lesson question route requires authentication but delegates authorization to the controller', () => {
  const route = require('node:fs').readFileSync(
    require('node:path').join(
      __dirname,
      '../server/routes/courseRoutes.js'
    ),
    'utf8'
  );

  const controller = require('node:fs').readFileSync(
    require('node:path').join(
      __dirname,
      '../server/controllers/lessonController.js'
    ),
    'utf8'
  );

  assert.match(
    route,
    /lessons\/:lessonSlug\/questions',\s*requireAuth,\s*asyncHandler\(lessons\.getLessonQuestions\)/
  );

  // Teacher authorization.
  assert.match(controller, /user\.role === 'teacher'/);
  assert.match(controller, /teacher_id = \$2/);

  // Student authorization uses the redesigned assignment model.
  assert.match(controller, /user\.role === 'student'/);
  assert.match(controller, /assigned_teacher_id/);
  assert.match(controller, /teacher_id IS NULL/);

  // Legacy enrollment data must not be required.
  assert.doesNotMatch(controller, /class_enrollments/);
});
