
(() => {
  const $ = id => document.getElementById(id);
  let csrfToken = null;
  let courses = [];
  let submissionCourses = [];

  function showMessage(text, error = false) {
    $('teacher-message').textContent = text;
    $('teacher-message').classList.toggle('error-text', error);
  }

  async function getCsrfToken(refresh = false) {
    if (csrfToken && !refresh) return csrfToken;

    const response = await fetch('/api/auth/csrf', {
      credentials: 'same-origin',
      cache: 'no-store'
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.csrfToken) {
      throw new Error(data.message || 'Could not obtain a security token.');
    }

    csrfToken = data.csrfToken;
    return csrfToken;
  }

  async function api(url, options = {}) {
    const method = String(options.method || 'GET').toUpperCase();
    const mutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

    const send = async () => {
      const headers = { ...(options.headers || {}) };

      if (options.body) headers['Content-Type'] = 'application/json';
      if (mutating) headers['X-CSRF-Token'] = await getCsrfToken();

      const response = await fetch(url, {
        credentials: 'same-origin',
        ...options,
        method,
        headers
      });

      const data = await response.json().catch(() => ({}));
      return { response, data };
    };

    let result = await send();

    if (
      mutating &&
      result.response.status === 403 &&
      result.data.message === 'Invalid or missing security token.'
    ) {
      await getCsrfToken(true);
      result = await send();
    }

    if (!result.response.ok) {
      throw new Error(
        result.data.message || `Request failed (${result.response.status}).`
      );
    }

    return result.data;
  }

  function setOptions(select, rows, placeholder, label) {
    select.replaceChildren();

    const first = document.createElement('option');
    first.value = '';
    first.textContent = placeholder;
    select.append(first);

    rows.forEach(row => {
      const option = document.createElement('option');
      option.value = row.id;
      option.textContent = label(row);
      select.append(option);
    });
  }

  function formatMarks(value) {
    return value === null || value === undefined
      ? 'Not graded'
      : Number(value).toLocaleString(undefined, {
          maximumFractionDigits: 2
        });
  }

  async function loadCourses() {
    const data = await api('/api/teacher/classes');
    courses = data.classes || [];

    const host = $('teacher-courses');
    host.replaceChildren();

    setOptions(
      $('lesson-course'),
      courses,
      'Choose a course',
      course => course.title
    );

    const catalog = await api('/api/teacher/catalog');
    submissionCourses = catalog.courses || [];
    setOptions(
      $('submission-course'),
      submissionCourses,
      'All courses with my students’ answers',
      course => course.title
    );

    if (!courses.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'You have not created any courses yet.';
      host.append(empty);
      return;
    }

    courses.forEach(course => {
      const card = document.createElement('article');
      card.className = 'feature-card';

      const title = document.createElement('h3');
      title.textContent = course.title;

      const description = document.createElement('p');
      description.textContent = course.description;

      const metadata = document.createElement('p');
      metadata.className = 'muted';
      metadata.textContent =
        `${course.difficulty} · ${course.lesson_count} lessons`;

      const link = document.createElement('a');
      link.href = `/course.html?slug=${encodeURIComponent(course.slug)}`;
      link.textContent = 'Preview course';

      card.append(title, description, metadata, link);
      host.append(card);
    });
  }

  async function loadLessons() {
    const data = await api('/api/teacher/lessons');

    setOptions(
      $('question-lesson'),
      data.lessons || [],
      data.lessons?.length ? 'Choose a lesson' : 'Create a lesson first',
      lesson => `${lesson.course_title} — ${lesson.title}`
    );
  }

  async function loadStudents() {
    const host = $('teacher-students');
    host.replaceChildren();

    const data = await api('/api/teacher/students');
    const students = data.students || [];

    if (!students.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'No students are currently assigned to you.';
      host.append(empty);
      return;
    }

    students.forEach(student => {
      const row = document.createElement('article');
      row.className = 'lesson-row';

      const name = document.createElement('span');
      name.textContent = `${student.name} · ${student.email}`;

      const unassign = document.createElement('button');
      unassign.type = 'button';
      unassign.className = 'button danger';
      unassign.textContent = 'Unassign from teacher';

      unassign.addEventListener('click', async () => {
        if (!confirm(`Unassign ${student.name} from your teacher account?`)) {
          return;
        }

        unassign.disabled = true;

        try {
          await api(
            `/api/teacher/students/${student.id}`,
            { method: 'DELETE' }
          );

          showMessage('Student unassigned from your teacher account.');

          await Promise.all([
            loadStudents(),
            loadSubmissions(),
            loadAnalytics()
          ]);
        } catch (error) {
          showMessage(error.message, true);
        } finally {
          unassign.disabled = false;
        }
      });

      row.append(name, unassign);
      host.append(row);
    });
  }

  async function loadSubmissions() {
    const courseId = $('submission-course').value;

    const url = courseId
      ? `/api/teacher/submissions?courseId=${encodeURIComponent(courseId)}`
      : '/api/teacher/submissions';

    const data = await api(url);
    const host = $('submissions-list');
    host.replaceChildren();

    const submissions = data.submissions || [];

    if (!submissions.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'No submissions from your assigned students yet.';
      host.append(empty);
      return;
    }

    submissions.forEach(item => {
      const card = document.createElement('article');
      card.className = 'submission-card';

      const heading = document.createElement('h3');
      heading.textContent = `${item.student_name} · ${item.course_title}`;

      const lesson = document.createElement('p');
      lesson.textContent = `Lesson: ${item.lesson_title}`;

      const question = document.createElement('p');
      question.textContent = item.question_text;

      const answer = document.createElement('p');
      answer.className = 'student-answer';
      answer.textContent = `Student's answer: ${item.submitted_answer}`;

      const expected = document.createElement('p');
      expected.className = 'expected-answer';
      expected.textContent =
        `Expected answer: ${item.expected_answer || 'Not provided'}`;

      const status = document.createElement('p');
      status.textContent = item.answer_status === 'pending'
        ? 'Awaiting grading'
        : `${item.answer_status} · ${formatMarks(item.marks_awarded)}/${formatMarks(item.max_marks)} marks`;

      const marksLabel = document.createElement('label');
      marksLabel.textContent = 'Marks awarded';

      const marks = document.createElement('input');
      // Use a text field with digit-only validation so browsers cannot show
      // fractional number-spinner increments such as 0.01.
      marks.type = 'text';
      marks.inputMode = 'numeric';
      marks.pattern = '[0-9]+';
      marks.autocomplete = 'off';
      marks.required = true;

      if (item.marks_awarded !== null) {
        marks.value = item.marks_awarded;
      }

      marksLabel.append(marks);

      const feedbackLabel = document.createElement('label');
      feedbackLabel.textContent = 'Feedback';

      const feedback = document.createElement('textarea');
      feedback.rows = 3;
      feedback.maxLength = 3000;
      feedback.value = item.feedback || '';

      feedbackLabel.append(feedback);

      const save = document.createElement('button');
      save.type = 'button';
      save.className = 'button primary';
      save.textContent = 'Save grade';

      save.addEventListener('click', async () => {
        const score = Number(marks.value);

        if (
          marks.value.trim() === '' ||
          !/^[0-9]+$/.test(marks.value.trim()) ||
          !Number.isSafeInteger(score) ||
          score < 0 ||
          score > Number(item.max_marks)
        ) {
          showMessage(
            `Enter a whole-number mark between 0 and ${item.max_marks}.`,
            true
          );
          return;
        }

        save.disabled = true;

        try {
          await api(
            `/api/teacher/answers/${item.answer_id}/grade`,
            {
              method: 'PATCH',
              body: JSON.stringify({
                marks: score,
                feedback: feedback.value
              })
            }
          );

          showMessage('Grade and feedback saved.');

          await Promise.all([
            loadSubmissions(),
            loadAnalytics()
          ]);
        } catch (error) {
          showMessage(error.message, true);
        } finally {
          save.disabled = false;
        }
      });

      card.append(
        heading,
        lesson,
        question,
        answer,
        expected,
        status,
        marksLabel,
        feedbackLabel,
        save
      );

      host.append(card);
    });
  }

  async function loadAnalytics() {
    const data = await api('/api/teacher/analytics');
    const host = $('teacher-analytics');
    host.replaceChildren();

    const stats = [
      ['Courses', (data.classes || []).length],
      ['Assigned students', data.studentCount ?? 0],
      ['Pending submissions', data.submissions?.pending_submissions ?? 0],
      ['Graded submissions', data.submissions?.graded_submissions ?? 0]
    ];

    stats.forEach(([label, value]) => {
      const card = document.createElement('article');
      card.className = 'stat-card';

      const name = document.createElement('p');
      name.className = 'muted';
      name.textContent = label;

      const number = document.createElement('div');
      number.className = 'stat-value';
      number.textContent = value;

      card.append(name, number);
      host.append(card);
    });
  }

  $('course-form').addEventListener('submit', async event => {
    event.preventDefault();

    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));

    try {
      const data = await api('/api/teacher/courses', {
        method: 'POST',
        body: JSON.stringify(values)
      });

      form.reset();
      showMessage(`Course created: ${data.course.title}`);

      await Promise.all([
        loadCourses(),
        loadLessons(),
        loadAnalytics()
      ]);
    } catch (error) {
      showMessage(error.message, true);
    }
  });

  $('lesson-form').addEventListener('submit', async event => {
    event.preventDefault();

    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));

    try {
      const data = await api('/api/teacher/lessons', {
        method: 'POST',
        body: JSON.stringify(values)
      });

      form.reset();
      showMessage(`Lesson created: ${data.lesson.title}`);

      await Promise.all([
        loadCourses(),
        loadLessons()
      ]);
    } catch (error) {
      showMessage(error.message, true);
    }
  });

  $('question-form').addEventListener('submit', async event => {
    event.preventDefault();

    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));

    values.maxMarks = Number(values.maxMarks);
    values.options = String(values.optionsText || '')
      .split(/\r?\n/)
      .map(value => value.trim())
      .filter(Boolean);

    delete values.optionsText;

    try {
      const data = await api('/api/teacher/questions', {
        method: 'POST',
        body: JSON.stringify(values)
      });

      form.reset();
      showMessage(`Question created (ID ${data.question.id}).`);
      await loadLessons();
    } catch (error) {
      showMessage(error.message, true);
    }
  });

  $('submission-course').addEventListener('change', () => {
    loadSubmissions().catch(error => showMessage(error.message, true));
  });

  $('teacher-logout').addEventListener('click', async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
      location.replace('/index.html');
    } catch (error) {
      showMessage(error.message, true);
    }
  });

  async function start() {
    const session = await api('/api/auth/me');

    if (!session.user || !['teacher', 'admin'].includes(session.user.role)) {
      location.replace('/index.html');
      return;
    }

    $('teacher-heading').textContent =
      `Welcome, ${session.user.name}`;

    await loadCourses();

    await Promise.all([
      loadLessons(),
      loadStudents(),
      loadSubmissions(),
      loadAnalytics()
    ]);
  }

  start().catch(error => showMessage(error.message, true));
})();
