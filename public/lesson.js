(async function () {
  const params = new URLSearchParams(location.search);

  const course = params.get('course');
  const lesson = params.get('lesson');

  const title = document.getElementById('lesson-title');
  const description = document.getElementById('lesson-description');
  const content = document.getElementById('lesson-content');
  const message = document.getElementById('message');
  const panel = document.getElementById('quiz-panel');
  const questionsHost = document.getElementById('quiz-questions');
  const backLink = document.getElementById('back-link');

  if (!course || !lesson) {
    message.textContent = 'The course or lesson could not be found.';
    return;
  }

  backLink.href =
    '/course.html?slug=' + encodeURIComponent(course);

  let csrfToken = null;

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

  async function request(url, options = {}) {
    const method = String(options.method || 'GET').toUpperCase();
    const changesState = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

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
      throw new Error(result.data.message || 'Something went wrong.');
    }

    return result.data;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);

    if (className) {
      node.className = className;
    }

    if (text !== undefined && text !== null) {
      node.textContent = text;
    }

    return node;
  }

  function formatMarks(value) {
    if (value === null || value === undefined) {
      return 'Not graded';
    }

    return Number(value).toLocaleString(undefined, {
      maximumFractionDigits: 2
    });
  }

  function renderSavedStatus(question, feedback) {
    feedback.replaceChildren();

    if (!question.submitted_answer) {
      return;
    }

    const status = question.answer_status || 'pending';

    if (status === 'pending') {
      feedback.appendChild(
        element(
          'p',
          'pending-feedback',
          'Your answer has been saved. Awaiting teacher review.'
        )
      );

      return;
    }

    const score = element(
      'h4',
      'answer-score',
      `Teacher's mark: ${formatMarks(question.marks_awarded)}/${formatMarks(question.max_marks)}`
    );

    const statusText = {
      correct: 'Correct',
      partial: 'Partially correct',
      incorrect: 'Incorrect'
    };

    const statusElement = element(
      'p',
      `answer-status ${status}`,
      `Status: ${statusText[status] || status}`
    );

    const feedbackText = element(
      'p',
      'answer-feedback-text',
      question.feedback || 'Your teacher has not added feedback.'
    );

    feedback.append(score, statusElement, feedbackText);
  }

  function renderQuestion(question, index) {
    const card = element('section', 'written-question');

    const heading = element(
      'h3',
      'question-heading',
      `Question ${index + 1}`
    );

    const questionText = element(
      'p',
      'question-text',
      question.question_text
    );

    const marks = element(
      'p',
      'question-marks',
      `Maximum marks: ${formatMarks(question.max_marks)}`
    );

    const label = element(
      'label',
      'answer-label',
      'Your written answer'
    );

    const textarea = document.createElement('textarea');

    textarea.className = 'written-answer';
    textarea.rows = 7;
    textarea.maxLength = 5000;
    textarea.required = true;
    textarea.placeholder = 'Explain your answer here…';
    textarea.value = question.submitted_answer || '';

    label.appendChild(textarea);

    const submit = element(
      'button',
      'button primary answer-submit',
      question.submitted_answer
        ? 'Submit a new answer'
        : 'Submit answer'
    );

    submit.type = 'button';

    const feedback = element('div', 'answer-feedback');

    renderSavedStatus(question, feedback);

    submit.addEventListener('click', async () => {
      const answer = textarea.value.trim();

      if (!answer) {
        feedback.textContent = 'Please write an answer first.';
        return;
      }

      if (answer.length > 5000) {
        feedback.textContent = 'Your answer is too long.';
        return;
      }

      submit.disabled = true;
      submit.textContent = 'Submitting…';

      try {
        const data = await request(
          `/api/questions/${question.id}/answer`,
          {
            method: 'POST',
            body: JSON.stringify({ answer })
          }
        );

        question.submitted_answer = data.submission.submitted_answer;
        question.answer_status = 'pending';
        question.marks_awarded = null;
        question.feedback = '';

        renderSavedStatus(question, feedback);

        submit.textContent = 'Submit a new answer';

      } catch (error) {
        feedback.textContent = error.message;
        submit.textContent = 'Try again';

      } finally {
        submit.disabled = false;
      }
    });

    card.append(
      heading,
      questionText,
      marks,
      label,
      submit,
      feedback
    );

    return card;
  }

  try {
    const lessonData = await request(
      `/api/courses/${encodeURIComponent(course)}/lessons/${encodeURIComponent(lesson)}`
    );

    const currentLesson = lessonData.lesson;

    document.title = currentLesson.title + ' | WebSec Academy';

    title.textContent = currentLesson.title;
    description.textContent = currentLesson.description;

    document.getElementById('lesson-meta').textContent =
      currentLesson.course_title;

    if (
      window.markdownRenderer &&
      typeof window.markdownRenderer.render === 'function'
    ) {
      content.innerHTML =
        window.markdownRenderer.render(currentLesson.content);
    } else {
      content.textContent = currentLesson.content;
    }

    const questionData = await request(
      `/api/courses/${encodeURIComponent(course)}/lessons/${encodeURIComponent(lesson)}/questions`
    );

    questionsHost.replaceChildren();

    questionData.questions.forEach((question, index) => {
      questionsHost.appendChild(
        renderQuestion(question, index)
      );
    });

    if (questionData.questions.length > 0) {
      panel.hidden = false;
    } else {
      message.textContent =
        'There are no questions for this lesson yet.';
    }

  } catch (error) {
    message.textContent = error.message;
  }
})();