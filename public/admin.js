(() => {
  const $ = id => document.getElementById(id);

  const message = $('admin-message');
  const courseForm = $('course-form');
  const lessonForm = $('lesson-form');
  const questionForm = $('question-form');

  const courseList = $('course-list');
  const lessonCourse = $('lesson-course');
  const questionLesson = $('question-lesson');

  const contactMessageList = $('contact-message-list');

  let csrfToken = null;

  function showMessage(text, error = false) {
    message.textContent = text;
    message.classList.toggle('error-text', error);
  }

  async function getCsrfToken(refresh = false) {
    if (csrfToken && !refresh) return csrfToken;

    const response = await fetch('/api/auth/csrf', {
      credentials: 'same-origin',
      cache: 'no-store'
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.csrfToken) {
      throw new Error(
        data.message || 'Could not obtain security token.'
      );
    }

    csrfToken = data.csrfToken;

    return csrfToken;
  }

  async function api(url, options = {}) {
    const method = String(options.method || 'GET').toUpperCase();

    const mutating = [
      'POST',
      'PUT',
      'PATCH',
      'DELETE'
    ].includes(method);

    const send = async () => {
      const headers = {
        ...(options.headers || {})
      };

      if (options.body) {
        headers['Content-Type'] = 'application/json';
      }

      if (mutating) {
        headers['X-CSRF-Token'] = await getCsrfToken();
      }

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
        result.data.message ||
        `Request failed (${result.response.status}).`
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

  async function loadCourses() {
    const data = await api('/api/admin/courses');

    courseList.replaceChildren();

    setOptions(
      lessonCourse,
      data.courses || [],
      'Choose a global course',
      course => course.title
    );

    if (!data.courses?.length) {
      const empty = document.createElement('p');
      empty.textContent = 'No global courses have been created yet.';

      courseList.append(empty);
      return;
    }

    data.courses.forEach(course => {
      const card = document.createElement('article');
      card.className = 'feature-card';

      const title = document.createElement('h3');
      title.textContent = course.title;

      const description = document.createElement('p');
      description.textContent = course.description;

      const metadata = document.createElement('p');
      metadata.textContent =
        `Difficulty: ${course.difficulty} · Lessons: ${course.lesson_count}`;

      card.append(title, description, metadata);
      courseList.append(card);
    });
  }

  async function loadLessons() {
    const data = await api('/api/admin/lessons');
    const lessons = data.lessons || [];

    setOptions(
      questionLesson,
      lessons,
      lessons.length ? 'Choose a global lesson' : 'Create a lesson first',
      lesson => `${lesson.course_title} — ${lesson.title}`
    );
  }

  async function loadUsers() {
    const [userData, teacherData] = await Promise.all([
      api('/api/admin/users'),
      api('/api/admin/teachers')
    ]);

    const host = $('user-list');
    host.replaceChildren();

    const students = (userData.users || [])
      .filter(user => user.role === 'student');

    if (!students.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'There are no student accounts yet.';

      host.append(empty);
      return;
    }

    students.forEach(student => {
      const card = document.createElement('article');
      card.className = 'feature-card';

      const title = document.createElement('h3');
      title.textContent = student.name;

      const email = document.createElement('p');
      email.textContent = student.email;

      const label = document.createElement('label');
      label.textContent = 'Assigned teacher';

      const select = document.createElement('select');

      const none = document.createElement('option');
      none.value = '';
      none.textContent = 'No teacher assigned';

      select.append(none);

      (teacherData.teachers || []).forEach(teacher => {
        const option = document.createElement('option');

        option.value = teacher.id;
        option.textContent =
          `${teacher.name} (${teacher.email})`;

        if (
          Number(student.assigned_teacher_id) ===
          Number(teacher.id)
        ) {
          option.selected = true;
        }

        select.append(option);
      });

      label.append(select);

      const save = document.createElement('button');

      save.type = 'button';
      save.className = 'button primary';
      save.textContent = 'Save assignment';

      save.addEventListener('click', async () => {
        save.disabled = true;

        try {
          await api(
            `/api/admin/users/${student.id}/teacher`,
            {
              method: 'PATCH',
              body: JSON.stringify({
                assignedTeacherId: select.value || null
              })
            }
          );

          showMessage(
            `Teacher assignment updated for ${student.name}.`
          );

          await loadUsers();

        } catch (error) {
          showMessage(error.message, true);

        } finally {
          save.disabled = false;
        }
      });

      const current = document.createElement('p');
      current.className = 'muted';

      current.textContent = student.assigned_teacher_name
        ? `Currently assigned to ${student.assigned_teacher_name}.`
        : 'Currently unassigned.';

      card.append(title, email, current, label, save);
      host.append(card);
    });
  }

  // Build inbox messages using textContent, never innerHTML.
  function createContactMessageCard(item) {
    const card = document.createElement('article');
    card.className = 'feature-card';

    const title = document.createElement('h3');
    title.textContent = item.subject;

    const sender = document.createElement('p');
    sender.textContent =
      `${item.sender_name} · ${item.sender_email}`;

    const date = document.createElement('p');
    date.className = 'muted';

    date.textContent =
      `Received: ${new Date(item.created_at).toLocaleString()} · Status: ${item.status}`;

    const body = document.createElement('p');
    body.textContent = item.message;
    body.style.whiteSpace = 'pre-wrap';
    body.style.overflowWrap = 'anywhere';

    const label = document.createElement('label');
    label.textContent = 'Message status';

    const select = document.createElement('select');

    [
      ['new', 'New'],
      ['read', 'Read'],
      ['resolved', 'Resolved']
    ].forEach(([value, text]) => {
      const option = document.createElement('option');

      option.value = value;
      option.textContent = text;
      option.selected = item.status === value;

      select.append(option);
    });

    label.append(select);

    const save = document.createElement('button');

    save.type = 'button';
    save.className = 'button primary';
    save.textContent = 'Update status';

    save.addEventListener('click', async () => {
      save.disabled = true;

      try {
        await api(
          `/api/admin/contact-messages/${item.id}/status`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              status: select.value
            })
          }
        );

        showMessage('Contact message status updated.');

        await loadContactMessages();

      } catch (error) {
        showMessage(error.message, true);

      } finally {
        save.disabled = false;
      }
    });

    card.append(title, sender, date, body, label, save);

    return card;
  }

  async function loadContactMessages() {
    try {
      const data = await api('/api/admin/contact-messages');

      contactMessageList.replaceChildren();

      if (!data.messages?.length) {
        const empty = document.createElement('p');

        empty.className = 'muted';
        empty.textContent = 'The inbox is empty.';

        contactMessageList.append(empty);
        return;
      }

      data.messages.forEach(item => {
        contactMessageList.append(
          createContactMessageCard(item)
        );
      });

    } catch (error) {
      contactMessageList.replaceChildren();

      const failed = document.createElement('p');

      failed.className = 'error-text';
      failed.textContent =
        `Could not load the contact inbox: ${error.message}`;

      contactMessageList.append(failed);
    }
  }

  courseForm.addEventListener('submit', async event => {
    event.preventDefault();

    const form = event.currentTarget;

    try {
      await api('/api/admin/courses', {
        method: 'POST',
        body: JSON.stringify(
          Object.fromEntries(new FormData(form))
        )
      });

      form.reset();

      showMessage('Global course created.');

      await Promise.all([
        loadCourses(),
        loadLessons()
      ]);

    } catch (error) {
      showMessage(error.message, true);
    }
  });

  lessonForm.addEventListener('submit', async event => {
    event.preventDefault();

    const form = event.currentTarget;

    try {
      await api('/api/admin/lessons', {
        method: 'POST',
        body: JSON.stringify(
          Object.fromEntries(new FormData(form))
        )
      });

      form.reset();

      showMessage('Global lesson created.');

      await Promise.all([
        loadCourses(),
        loadLessons()
      ]);

    } catch (error) {
      showMessage(error.message, true);
    }
  });

  questionForm.addEventListener('submit', async event => {
    event.preventDefault();

    const form = event.currentTarget;

    const payload = Object.fromEntries(
      new FormData(form)
    );

    payload.maxMarks = Number(payload.maxMarks);

    payload.options = String(payload.optionsText || '')
      .split(/\r?\n/)
      .map(value => value.trim())
      .filter(Boolean);

    delete payload.optionsText;

    try {
      await api('/api/admin/questions', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      form.reset();

      showMessage('Question added successfully.');

      await loadLessons();

    } catch (error) {
      showMessage(error.message, true);
    }
  });

  async function start() {
    try {
      const session = await api('/api/auth/me');

      if (
        !session.user ||
        session.user.role !== 'admin' ||
        Number(session.user.id) !== 8
      ) {
        showMessage(
          'Access denied. Designated administrator login required.',
          true
        );

        for (const form of [
          courseForm,
          lessonForm,
          questionForm
        ]) {
          form.hidden = true;
        }

        $('user-list').textContent = '';
        contactMessageList.textContent =
          'Administrator access required.';

        return;
      }

      await Promise.all([
        loadCourses(),
        loadLessons(),
        loadUsers()
      ]);

      await loadContactMessages();

    } catch (error) {
      showMessage(error.message, true);

      for (const form of [
        courseForm,
        lessonForm,
        questionForm
      ]) {
        form.hidden = true;
      }

      contactMessageList.textContent =
        'Administrator access required.';
    }
  }

  start();
})();