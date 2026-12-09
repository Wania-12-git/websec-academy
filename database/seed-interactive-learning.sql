
-- WebSec Academy
-- Corrected interactive learning seed
-- Safe to run more than once.

BEGIN;

-- 1. Create the course
INSERT INTO courses (
    title,
    slug,
    description,
    difficulty,
    is_published
)
VALUES (
    'Web Development Foundations',
    'web-development-foundations',
    'Learn how websites work, HTML, and HTTP communication.',
    'beginner',
    TRUE
)
ON CONFLICT (slug) DO NOTHING;

-- 2. Create the module
INSERT INTO course_modules (
    course_id,
    title,
    description,
    sort_order
)
SELECT
    id,
    'How the Web Works',
    'Understand the foundations of web development.',
    1
FROM courses
WHERE slug = 'web-development-foundations'
ON CONFLICT (course_id, sort_order) DO NOTHING;

-- 3. Create the lessons
INSERT INTO lessons (
    title, slug, description, content,
    is_published, course_id, module_id,
    sort_order, estimated_minutes, lesson_type
)
SELECT
    v.title,
    v.slug,
    v.description,
    v.content,
    TRUE,
    c.id,
    m.id,
    v.position,
    v.minutes,
    v.lesson_type
FROM courses c
JOIN course_modules m ON m.course_id = c.id
CROSS JOIN (
    VALUES
    (
        1,
        'What Happens When You Visit a Website?',
        'web-what-happens',
        'Discover what happens behind the scenes when you visit a website.',
        $content$
# What Happens When You Visit a Website?

When you enter a website address into your browser, several things happen.

## 1. The browser reads the URL

A URL identifies the resource you want to access.

Example: `https://example.com/lessons`

## 2. DNS finds the server

DNS stands for Domain Name System.

It helps translate a domain name into an IP address so your browser can locate the correct server.

## 3. The browser sends a request

The browser communicates with the server using HTTP or HTTPS.

HTTPS protects communication using TLS encryption.

## 4. The server responds

The server processes the request and sends a response. This may contain HTML, CSS, JavaScript, images, or other data.

## 5. The browser displays the page

The browser processes the returned resources and renders the webpage.

### Remember

- DNS helps locate servers.
- HTTP defines request and response communication.
- HTTPS adds encrypted communication.
- Browsers display the resources returned by servers.
$content$,
        7,
        'reading'
    ),
    (
        2,
        'Understanding HTML',
        'web-understanding-html',
        'Learn how HTML structures the content of a webpage.',
        $content$
# Understanding HTML

HTML stands for HyperText Markup Language.

It describes the structure and meaning of content on a webpage.

## HTML elements

An HTML element commonly consists of an opening tag, content, and a closing tag.

Example:

`<p>Hello, web!</p>`

- `<p>` is the opening tag.
- `Hello, web!` is the content.
- `</p>` is the closing tag.

## A basic HTML document

\`\`\`html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>My First Page</title>
</head>
<body>
    <h1>Hello!</h1>
    <p>I am learning HTML.</p>
</body>
</html>
\`\`\`

## Common elements

- `<h1>` creates a main heading.
- `<p>` creates a paragraph.
- `<a>` creates a link.
- `<img>` displays an image.
- `<ul>` creates an unordered list.
- `<li>` creates a list item.

### Remember

HTML provides structure. CSS controls presentation, and JavaScript adds behaviour.
$content$,
        8,
        'coding'
    ),
    (
        3,
        'Understanding HTTP Requests and Responses',
        'web-http-requests',
        'Learn how browsers and servers exchange information.',
        $content$
# HTTP Requests and Responses

HTTP stands for HyperText Transfer Protocol.

It defines how a client, such as a browser, communicates with a server.

## Requests

A request is a message sent by a client to a server.

For example:

`GET /lessons`

This asks the server to retrieve a resource.

## Common HTTP methods

- GET: retrieve information.
- POST: submit information or create a resource.
- PUT: replace a resource.
- PATCH: partially update a resource.
- DELETE: request deletion of a resource.

## Responses

The server sends a response containing a status code and possibly some data.

Common status codes:

- 200: request succeeded.
- 201: resource created.
- 400: invalid request.
- 401: authentication required or failed.
- 403: access forbidden.
- 404: resource not found.
- 500: unexpected server error.

### Remember

Requests travel from the client to the server. Responses travel back to the client.
$content$,
        8,
        'reading'
    )
) AS v(position, title, slug, description, content, minutes, lesson_type)
WHERE c.slug = 'web-development-foundations'
  AND m.sort_order = 1
ON CONFLICT (slug) DO NOTHING;

-- 4. Create quizzes
INSERT INTO quizzes (lesson_id, title, passing_score, is_published)
SELECT id, 'Website Journey Quiz', 70, TRUE
FROM lessons
WHERE slug = 'web-what-happens'
ON CONFLICT (lesson_id) DO NOTHING;

INSERT INTO quizzes (lesson_id, title, passing_score, is_published)
SELECT id, 'HTML Basics Quiz', 70, TRUE
FROM lessons
WHERE slug = 'web-understanding-html'
ON CONFLICT (lesson_id) DO NOTHING;

INSERT INTO quizzes (lesson_id, title, passing_score, is_published)
SELECT id, 'HTTP Knowledge Quiz', 70, TRUE
FROM lessons
WHERE slug = 'web-http-requests'
ON CONFLICT (lesson_id) DO NOTHING;

-- 5. Create questions
INSERT INTO quiz_questions (
    quiz_id, question_text, explanation, sort_order
)
SELECT q.id, v.question, v.explanation, v.position
FROM quizzes q
JOIN lessons l ON l.id = q.lesson_id
CROSS JOIN (
    VALUES
    (1, 'What does DNS help a browser find?',
        'DNS helps translate domain names into IP addresses.'),
    (2, 'What does HTTPS add to HTTP?',
        'HTTPS protects communication through TLS encryption.'),
    (3, 'Which part of the process displays the webpage?',
        'The browser processes resources and displays the page.')
) AS v(position, question, explanation)
WHERE l.slug = 'web-what-happens'
ON CONFLICT (quiz_id, sort_order) DO NOTHING;

INSERT INTO quiz_questions (
    quiz_id, question_text, explanation, sort_order
)
SELECT q.id, v.question, v.explanation, v.position
FROM quizzes q
JOIN lessons l ON l.id = q.lesson_id
CROSS JOIN (
    VALUES
    (1, 'What does HTML stand for?',
        'HTML stands for HyperText Markup Language.'),
    (2, 'Which HTML element creates a paragraph?',
        'The p element represents a paragraph.'),
    (3, 'Which technology is mainly responsible for styling a webpage?',
        'CSS controls the presentation of webpages.')
) AS v(position, question, explanation)
WHERE l.slug = 'web-understanding-html'
ON CONFLICT (quiz_id, sort_order) DO NOTHING;

INSERT INTO quiz_questions (
    quiz_id, question_text, explanation, sort_order
)
SELECT q.id, v.question, v.explanation, v.position
FROM quizzes q
JOIN lessons l ON l.id = q.lesson_id
CROSS JOIN (
    VALUES
    (1, 'Which HTTP method is commonly used to retrieve information?',
        'GET is commonly used to retrieve resources.'),
    (2, 'What does status code 404 mean?',
        '404 means the requested resource was not found.'),
    (3, 'Which HTTP method is commonly used to create a resource?',
        'POST is commonly used to submit data and create resources.')
) AS v(position, question, explanation)
WHERE l.slug = 'web-http-requests'
ON CONFLICT (quiz_id, sort_order) DO NOTHING;

-- 6. Create answer options
INSERT INTO quiz_options (
    question_id, option_text, is_correct, sort_order
)
SELECT qq.id, v.option_text, v.correct, v.position
FROM quiz_questions qq
JOIN quizzes q ON q.id = qq.quiz_id
JOIN lessons l ON l.id = q.lesson_id
CROSS JOIN (
    VALUES
    ('web-what-happens', 1, 1, 'A domain name into an IP address', TRUE),
    ('web-what-happens', 1, 2, 'HTML into CSS', FALSE),
    ('web-what-happens', 1, 3, 'A password into a username', FALSE),
    ('web-what-happens', 1, 4, 'An image into a video', FALSE),

    ('web-what-happens', 2, 1, 'Encryption through TLS', TRUE),
    ('web-what-happens', 2, 2, 'A new programming language', FALSE),
    ('web-what-happens', 2, 3, 'A faster keyboard', FALSE),
    ('web-what-happens', 2, 4, 'A database table', FALSE),

    ('web-what-happens', 3, 1, 'The browser', TRUE),
    ('web-what-happens', 3, 2, 'DNS alone', FALSE),
    ('web-what-happens', 3, 3, 'The keyboard', FALSE),
    ('web-what-happens', 3, 4, 'The URL', FALSE),

    ('web-understanding-html', 1, 1, 'HyperText Markup Language', TRUE),
    ('web-understanding-html', 1, 2, 'High Transfer Machine Language', FALSE),
    ('web-understanding-html', 1, 3, 'Hyperlink Text Management Logic', FALSE),
    ('web-understanding-html', 1, 4, 'Home Tool Markup Language', FALSE),

    ('web-understanding-html', 2, 1, '<p>', TRUE),
    ('web-understanding-html', 2, 2, '<h1>', FALSE),
    ('web-understanding-html', 2, 3, '<img>', FALSE),
    ('web-understanding-html', 2, 4, '<a>', FALSE),

    ('web-understanding-html', 3, 1, 'CSS', TRUE),
    ('web-understanding-html', 3, 2, 'DNS', FALSE),
    ('web-understanding-html', 3, 3, 'HTTP', FALSE),
    ('web-understanding-html', 3, 4, 'SQL', FALSE),

    ('web-http-requests', 1, 1, 'GET', TRUE),
    ('web-http-requests', 1, 2, 'DELETE', FALSE),
    ('web-http-requests', 1, 3, 'PATCH', FALSE),
    ('web-http-requests', 1, 4, 'POST', FALSE),

    ('web-http-requests', 2, 1, 'The resource was not found', TRUE),
    ('web-http-requests', 2, 2, 'The request succeeded', FALSE),
    ('web-http-requests', 2, 3, 'The user is an administrator', FALSE),
    ('web-http-requests', 2, 4, 'The server is starting', FALSE),

    ('web-http-requests', 3, 1, 'POST', TRUE),
    ('web-http-requests', 3, 2, 'GET', FALSE),
    ('web-http-requests', 3, 3, 'HEAD', FALSE),
    ('web-http-requests', 3, 4, 'OPTIONS', FALSE)
) AS v(lesson_slug, question_position, position, option_text, correct)
WHERE l.slug = v.lesson_slug
  AND qq.sort_order = v.question_position
ON CONFLICT (question_id, sort_order) DO NOTHING;

-- 7. Starter badges
INSERT INTO badges (name, description, icon)
VALUES
    ('First Steps', 'Complete your first lesson.', '🌱'),
    ('Quiz Starter', 'Pass your first lesson quiz.', '🧠'),
    ('Web Explorer', 'Complete all lessons in Web Development Foundations.', '🌐')
ON CONFLICT (name) DO NOTHING;

COMMIT;
