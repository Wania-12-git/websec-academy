
(async () => {
  const slug = new URLSearchParams(location.search).get('slug');
  const host = document.getElementById('lessons');
  const message = document.getElementById('message');

  if (!slug) {
    message.textContent = 'Choose a course first.';
    return;
  }

  try {
    const response = await fetch(
      `/api/courses/${encodeURIComponent(slug)}`,
      { credentials: 'same-origin' }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || 'Could not load this course.');
    }

    const course = data.course;

    document.title = `${course.title} | WebSec Academy`;
    document.getElementById('course-title').textContent = course.title;
    document.getElementById('course-description').textContent = course.description;
    document.getElementById('difficulty').textContent = course.difficulty;

    document.getElementById('course-stats').textContent =
      `${course.lessons.length} ${course.lessons.length === 1 ? 'lesson' : 'lessons'}`;

    host.replaceChildren();

    const heading = document.createElement('h2');
    heading.textContent = 'Course lessons';
    host.append(heading);

    if (!course.lessons.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'Lessons for this course have not been published yet.';
      host.append(empty);
      return;
    }

    course.lessons.forEach((lesson, index) => {
      const row = document.createElement('article');
      row.className = 'feature-card';

      const title = document.createElement('h3');
      const link = document.createElement('a');

      link.href =
        `/lesson.html?course=${encodeURIComponent(course.slug)}&lesson=${encodeURIComponent(lesson.slug)}`;

      link.textContent = `${index + 1}. ${lesson.title}`;
      title.append(link);

      const description = document.createElement('p');
      description.textContent = lesson.description;

      row.append(title, description);
      host.append(row);
    });
  } catch (error) {
    message.textContent = error.message;
  }
})();
