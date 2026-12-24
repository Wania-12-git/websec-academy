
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
        method,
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

    if (className) node.className = className;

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

    if (
      question.submitted_answer === null ||
      question.submitted_answer === undefined
    ) {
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
      `Your mark: ${formatMarks(question.marks_awarded)}/${formatMarks(question.max_marks)}`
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
      question.feedback || 'No additional feedback was provided.'
    );

    feedback.append(score, statusElement, feedbackText);
  }

  function renderAnswerInput(question, index) {
    const type = question.question_type;

    if (type === 'multiple_choice' || type === 'true_false') {
      const group = element('div', 'answer-options');
      const choices = type === 'true_false'
        ? ['True', 'False']
        : (Array.isArray(question.options) ? question.options : []);

      choices.forEach((choice, choiceIndex) => {
        const label = element('label', 'answer-option');
        const radio = document.createElement('input');

        radio.type = 'radio';
        radio.name = `question-${question.id}`;
        radio.value = String(choice);
        radio.required = true;
        radio.checked =
          question.submitted_answer !== null &&
          question.submitted_answer !== undefined &&
          String(question.submitted_answer) === String(choice);

        const text = element('span', '', String(choice));

        label.append(radio, text);
        group.append(label);
      });

      return {
        host: group,
        getValue: () => {
          const selected = document.querySelector(
            `input[name="question-${question.id}"]:checked`
          );

          return selected ? selected.value : '';
        }
      };
    }

    const label = element(
      'label',
      'answer-label',
      type === 'code_response'
        ? 'Your code response'
        : 'Your written answer'
    );

    const textarea = document.createElement('textarea');

    textarea.className = 'written-answer';
    textarea.rows = type === 'code_response' ? 12 : 7;
    textarea.maxLength = 5000;
    textarea.required = true;
    textarea.placeholder = type === 'code_response'
      ? 'Write your code here…'
      : 'Explain your answer here…';
    textarea.value = question.submitted_answer || '';

    label.appendChild(textarea);

    return {
      host: label,
      getValue: () => textarea.value
    };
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

    const answerInput = renderAnswerInput(question, index);

    const submit = element(
      'button',
      'button primary answer-submit',
      question.submitted_answer !== null &&
      question.submitted_answer !== undefined
        ? 'Submit a new answer'
        : 'Submit answer'
    );

    submit.type = 'button';

    const feedback = element('div', 'answer-feedback');

    renderSavedStatus(question, feedback);

    submit.addEventListener('click', async () => {
      const answer = String(answerInput.getValue()).trim();

      if (!answer) {
        feedback.textContent = 'Please provide an answer first.';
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

        const submission = data.submission;

        question.submitted_answer = submission.submitted_answer;
        question.answer_status = submission.answer_status;
        question.marks_awarded = submission.marks_awarded;
        question.feedback = submission.feedback;
        question.graded_at = submission.graded_at;
        question.submitted_at = submission.submitted_at;

        renderSavedStatus(question, feedback);

        submit.textContent = 'Submit a new answer';
        message.textContent = data.message || 'Your answer was saved.';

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
      answerInput.host,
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

    (questionData.questions || []).forEach((question, index) => {
      questionsHost.appendChild(
        renderQuestion(question, index)
      );
    });

    if (questionData.questions?.length > 0) {
      panel.hidden = false;
    } else {
      panel.hidden = true;
      message.textContent = 'There are no questions for this lesson yet.';
    }

  } catch (error) {
    message.textContent = error.message;
  }
})();
