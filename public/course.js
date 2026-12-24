
(async () => {
  const slug = new URLSearchParams(location.search).get('slug');
  const host = document.getElementById('lessons');
  const msg = document.getElementById('message');

  if (!slug) {
    msg.textContent = 'Choose a course first.';
    return;
  }

  try {
    const response = await fetch(
      '/api/courses/' + encodeURIComponent(slug)
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Could not load course.');
    }

    const course = data.course;

    document.title = course.title + ' | WebSec Academy';
    document.getElementById('course-title').textContent = course.title;
    document.getElementById('course-description').textContent =
      course.description;
    document.getElementById('difficulty').textContent =
      course.difficulty;
    document.getElementById('course-stats').textContent =
      course.lessons.length + ' lessons';

    host.replaceChildren();

    course.lessons.forEach((lesson, index) => {
      const section = document.createElement('section');
      section.className = 'lesson-card';

      const link = document.createElement('a');
      link.href =
        '/lesson.html?course=' +
        encodeURIComponent(course.slug) +
        '&lesson=' +
        encodeURIComponent(lesson.slug);

      link.textContent = `Lesson ${index + 1}: ${lesson.title}`;

      const description = document.createElement('p');
      description.textContent = lesson.description;

      section.append(link, description);
      host.append(section);
    });

    if (!course.lessons.length) {
      msg.textContent = 'This course has no lessons yet.';
    }
  } catch (error) {
    msg.textContent = error.message;
    console.error('Course loading error:', error);
  }
})();
