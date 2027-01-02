
(() => {
  'use strict';

  const form = document.getElementById('contact-form');
  const status = document.getElementById('contact-status');
  const submit = document.getElementById('contact-submit');

  if (!form || !status || !submit) {
    console.error('Contact form initialization failed: required elements are missing.');
    return;
  }

  let csrfToken = null;

  async function getCsrfToken() {
    if (csrfToken) return csrfToken;

    const response = await fetch('/api/auth/csrf', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store'
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.csrfToken) {
      throw new Error(
        data.message ||
        'Could not start the secure form. Refresh the page and try again.'
      );
    }

    csrfToken = data.csrfToken;
    return csrfToken;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    submit.disabled = true;
    status.textContent = 'Sending…';
    status.classList.remove('error-text');

    try {
      const token = await getCsrfToken();

      const payload = Object.fromEntries(
        new FormData(form).entries()
      );

      const response = await fetch('/api/contact', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': token
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (
          response.status === 403 &&
          data.message === 'Invalid or missing security token.'
        ) {
          csrfToken = null;
        }

        throw new Error(
          data.message ||
          `Message could not be sent (${response.status}).`
        );
      }

      form.reset();

      status.textContent =
        data.message || 'Your message has been received.';

    } catch (error) {
      console.error('Contact form submission failed:', error);

      status.textContent =
        error.message || 'Something went wrong. Please try again.';

      status.classList.add('error-text');

    } finally {
      submit.disabled = false;
    }
  });
})();
