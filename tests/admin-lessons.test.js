
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file =>
  fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('admin API exposes the global lesson list required by the question selector', () => {
  const routes = read('server/routes/adminRoutes.js');
  const controller = read('server/controllers/adminController.js');

  // Allow whitespace and line breaks between route arguments.
  assert.match(
    routes,
    /router\.get\(\s*['"]\/lessons['"]\s*,\s*\.\.\.adminOnly\s*,\s*asyncHandler\(\s*admin\.getGlobalLessons\s*\)\s*\)/
  );

  assert.match(
    controller,
    /exports\.getGlobalLessons\s*=\s*async/
  );

  assert.match(
    controller,
    /WHERE c\.teacher_id IS NULL/
  );

  assert.match(
    controller,
    /res\.json\(\{\s*lessons:\s*result\.rows\s*\}\)/
  );
});

test('admin dashboard loads lessons from the matching API endpoint', () => {
  const script = read('public/admin.js');
  const page = read('public/admin.html');

  assert.match(
    script,
    /api\(\s*['"]\/api\/admin\/lessons['"]\s*\)/
  );

  assert.match(script, /questionLesson/);
  assert.match(page, /id="question-lesson"/);
});
