
(() => {
  const $ = id => document.getElementById(id);

  const loginForm = $('login-form');
  const registerForm = $('register-form');
  const authSection = $('auth-section');
  const dashboardSection = $('dashboard-section');
  const dashboardMessage = $('dashboard-message');
  const authMessage = $('auth-message');

  let csrfToken = null;

  function showMessage(node, text, error = false) {
    node.textContent = text;
    node.classList.toggle('error-text', error);
  }

  async function getCsrfToken(forceRefresh = false) {
    if (csrfToken && !forceRefresh) return csrfToken;

    const response = await fetch('/api/auth/csrf', {
      credentials: 'same-origin',
      cache: 'no-store'
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || typeof data.csrfToken !== 'string') {
      throw new Error(data.message || 'Could not obtain a security token.');
    }

    csrfToken = data.csrfToken;
    return csrfToken;
  }

  async function api(url, options = {}) {
    const method = String(options.method || 'GET').toUpperCase();

    const changesState = [
      'POST',
      'PUT',
      'PATCH',
      'DELETE'
    ].includes(method);

    async function sendRequest() {
      const headers = { ...(options.headers || {}) };

      if (options.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }

      if (changesState) {
        headers['X-CSRF-Token'] = await getCsrfToken();
      }

      const response = await fetch(url, {
        credentials: 'same-origin',
        ...options,
        headers
      });

      const data = await response.json().catch(() => ({}));

      return { response, data };
    }

    let result = await sendRequest();

    if (
      changesState &&
      result.response.status === 403 &&
      result.data.message === 'Invalid or missing security token.'
    ) {
      await getCsrfToken(true);
      result = await sendRequest();
    }

    if (!result.response.ok) {
      throw new Error(result.data.message || 'Request failed.');
    }

    return result.data;
  }

  function setTab(tab) {
    const login = tab === 'login';

    loginForm.hidden = !login;
    registerForm.hidden = login;

    $('show-login').classList.toggle('active', login);
    $('show-register').classList.toggle('active', !login);
  }

  $('show-login').addEventListener('click', () => setTab('login'));
  $('show-register').addEventListener('click', () => setTab('register'));

  document.querySelectorAll('.role-choice').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.role-choice').forEach(choice => {
        choice.classList.remove('selected');
        choice.setAttribute('aria-pressed', 'false');
      });

      button.classList.add('selected');
      button.setAttribute('aria-pressed', 'true');

      $('selected-role').value = button.dataset.role;
    });
  });

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();

    const form = new FormData(loginForm);

    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password')
        })
      });

      csrfToken = null;

      showMessage(authMessage, 'Login successful.');
      await showDashboard(data.user);
    } catch (error) {
      showMessage(authMessage, error.message, true);
    }
  });

  registerForm.addEventListener('submit', async event => {
    event.preventDefault();

    const form = new FormData(registerForm);

    try {
      const data = await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          password: form.get('password'),
          role: form.get('role')
        })
      });

      csrfToken = null;

      showMessage(authMessage, 'Account created.');
      await showDashboard(data.user);
    } catch (error) {
      showMessage(authMessage, error.message, true);
    }
  });

  async function loadStudentClass() {
    const data = await api('/api/student/class');

    const host = $('student-class-content');

    host.replaceChildren();
    $('student-class-section').hidden = false;

    $('assigned-teacher').textContent = data.teacher
      ? `Your assigned teacher: ${data.teacher.name} (${data.teacher.email})`
      : 'You have not been assigned a teacher yet. You can still access global courses. Ask your administrator to assign a teacher for teacher-led courses.';

    (data.courses || []).forEach(course => {
      const card = document.createElement('article');
      card.className = 'feature-card';

      const title = document.createElement('h3');
      title.textContent = course.title;

      const description = document.createElement('p');
      description.textContent = course.description;

      const meta = document.createElement('p');
      meta.className = 'muted';
      meta.textContent =
        `${course.difficulty} · ${course.lesson_count} lessons`;

      const link = document.createElement('a');
      link.className = 'card-link';
      link.href = `/course.html?slug=${encodeURIComponent(course.slug)}`;
      link.textContent = 'Open course';

      card.append(title, description, meta, link);
      host.append(card);
    });

    if (!(data.courses || []).length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'No courses are available yet.';
      host.append(empty);
    }
  }

  async function loadStudentProgress() {
    const host = $('dashboard-content');
    const data = await api('/api/progress');
    const progress = data.progress;

    const grid = document.createElement('div');
    grid.className = 'stats-grid';

    [
      ['Attempted', progress.attempted],
      ['Pending', progress.pending],
      ['Marks', progress.marks_awarded]
    ].forEach(([label, value]) => {
      const card = document.createElement('article');
      card.className = 'stat-card';

      const heading = document.createElement('p');
      heading.className = 'muted';
      heading.textContent = label;

      const number = document.createElement('div');
      number.className = 'stat-value';
      number.textContent = value;

      card.append(heading, number);
      grid.append(card);
    });

    const feedbackHeading = document.createElement('h3');
    feedbackHeading.textContent = 'Recent submissions';

    host.replaceChildren(grid, feedbackHeading);

    if (!data.submissions.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'No submitted answers yet.';
      host.append(empty);
      return;
    }

    data.submissions.slice(0, 10).forEach(submission => {
      const card = document.createElement('article');
      card.className = 'submission-card';

      const lesson = document.createElement('h4');
      lesson.textContent = submission.lesson_title;

      const question = document.createElement('p');
      question.textContent = submission.question_text;

      const status = document.createElement('p');

      status.textContent = submission.answer_status === 'pending'
        ? 'Awaiting teacher feedback'
        : `${submission.answer_status} · ${submission.marks_awarded}/${submission.max_marks}`;

      const feedback = document.createElement('p');
      feedback.className = 'answer-feedback-text';
      feedback.textContent = submission.feedback || 'No feedback recorded.';

      card.append(lesson, question, status, feedback);
      host.append(card);
    });
  }

  $('logout-button').addEventListener('click', async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
      location.reload();
    } catch (error) {
      showMessage(dashboardMessage, error.message, true);
    }
  });

  async function showDashboard(user) {
    authSection.hidden = true;
    dashboardSection.hidden = false;

    $('welcome-heading').textContent = `Welcome, ${user.name}`;

    $('role-label').textContent =
      user.role === 'admin' ? 'Administrator workspace' :
      user.role === 'teacher' ? 'Teacher workspace' :
      'Student workspace';

    if (user.role === 'student') {
      await loadStudentClass();
      await loadStudentProgress();
    } else if (user.role === 'teacher') {
      $('student-class-section').hidden = true;

      const link = document.createElement('a');
      link.className = 'button primary';
      link.href = '/teacher.html';
      link.textContent = 'Open teacher dashboard';

      $('dashboard-content').replaceChildren(link);
    } else if (user.role === 'admin') {
      $('student-class-section').hidden = true;

      const link = document.createElement('a');
      link.className = 'button primary';
      link.href = '/admin.html';
      link.textContent = 'Open Admin Dashboard';

      $('dashboard-content').replaceChildren(link);
    }
  }

  async function start() {
    try {
      const data = await api('/api/auth/me');

      if (data.user) {
        await showDashboard(data.user);
      }
    } catch (error) {
      showMessage(authMessage, error.message, true);
    }
  }

  setTab('login');
  start();
})();
