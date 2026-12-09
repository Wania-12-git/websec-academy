
BEGIN;

-- --------------------------------------------------
-- 1. COURSES
-- Keep the existing Web Development Foundations course.
-- --------------------------------------------------

INSERT INTO courses
    (title, slug, description, difficulty, is_published)
SELECT
    v.title, v.slug, v.description, v.difficulty, TRUE
FROM (
    VALUES
    (
        'Programming with JavaScript',
        'programming-with-javascript',
        'Learn programming fundamentals and modern JavaScript.',
        'beginner'
    ),
    (
        'Backend Development',
        'backend-development',
        'Build server-side applications, APIs, and authentication systems.',
        'intermediate'
    ),
    (
        'Web Application Security',
        'web-application-security',
        'Understand common web vulnerabilities and defensive security practices.',
        'advanced'
    ),
    (
        'Databases and SQL',
        'databases-and-sql',
        'Learn relational database design, SQL, PostgreSQL, and database security.',
        'intermediate'
    )
) AS v(title, slug, description, difficulty)
WHERE NOT EXISTS (
    SELECT 1 FROM courses c WHERE c.slug = v.slug
);

-- --------------------------------------------------
-- 2. MODULES
-- --------------------------------------------------

INSERT INTO course_modules
    (course_id, title, description, sort_order)
SELECT c.id, v.title, v.description, v.sort_order
FROM (
    VALUES
    ('web-development-foundations','HTML and the Structure of the Web',
     'Learn how websites are structured and how browsers interpret HTML.',1),
    ('web-development-foundations','CSS and Interactive Websites',
     'Style websites, build responsive layouts, and introduce browser interaction.',2),

    ('programming-with-javascript','Programming Fundamentals',
     'Learn variables, values, conditions, loops, and functions.',1),
    ('programming-with-javascript','Modern JavaScript',
     'Work with arrays, objects, the DOM, asynchronous code, and debugging.',2),

    ('backend-development','Servers and APIs',
     'Understand Node.js, Express, HTTP, and REST API design.',1),
    ('backend-development','Databases and Authentication',
     'Connect applications to databases and implement secure authentication.',2),

    ('web-application-security','Web Security Fundamentals',
     'Understand threats, security principles, and common web vulnerabilities.',1),
    ('web-application-security','Defensive Web Security',
     'Learn secure coding, testing, access control, and security monitoring.',2),

    ('databases-and-sql','Relational Database Fundamentals',
     'Learn tables, relationships, SQL queries, and data integrity.',1),
    ('databases-and-sql','Advanced SQL and Database Security',
     'Explore joins, indexes, transactions, and secure database access.',2)
) AS v(course_slug, title, description, sort_order)
JOIN courses c ON c.slug = v.course_slug
WHERE NOT EXISTS (
    SELECT 1
    FROM course_modules m
    WHERE m.course_id = c.id
      AND m.title = v.title
);

-- --------------------------------------------------
-- 3. LESSONS
-- --------------------------------------------------

WITH lesson_seed (
    course_slug, module_title, title, slug,
    description, minutes
) AS (
    VALUES
    -- WEB DEVELOPMENT: 10
    ('web-development-foundations','HTML and the Structure of the Web',
     'How the Web Works','how-the-web-works',
     'Understand browsers, servers, URLs, and how websites are delivered.',15),
    ('web-development-foundations','HTML and the Structure of the Web',
     'Understanding HTML','understanding-html',
     'Learn elements, tags, attributes, and document structure.',20),
    ('web-development-foundations','HTML and the Structure of the Web',
     'Semantic HTML','semantic-html',
     'Use meaningful HTML elements to organize content.',20),
    ('web-development-foundations','HTML and the Structure of the Web',
     'Links, Images, and Media','html-links-images-media',
     'Add links, images, and accessible media to a page.',20),
    ('web-development-foundations','HTML and the Structure of the Web',
     'Building Accessible Forms','building-accessible-forms',
     'Create forms with labels, inputs, and validation.',25),
    ('web-development-foundations','CSS and Interactive Websites',
     'Introduction to CSS','introduction-to-css',
     'Understand selectors, declarations, and styling rules.',20),
    ('web-development-foundations','CSS and Interactive Websites',
     'The CSS Box Model','css-box-model',
     'Understand content, padding, borders, and margins.',20),
    ('web-development-foundations','CSS and Interactive Websites',
     'Flexbox Layout','css-flexbox-layout',
     'Build flexible page layouts with Flexbox.',25),
    ('web-development-foundations','CSS and Interactive Websites',
     'Responsive Web Design','responsive-web-design',
     'Make layouts adapt to different screen sizes.',25),
    ('web-development-foundations','CSS and Interactive Websites',
     'Introduction to the DOM','introduction-to-dom',
     'Understand how JavaScript interacts with page elements.',25),

    -- JAVASCRIPT: 10
    ('programming-with-javascript','Programming Fundamentals',
     'What Is JavaScript?','what-is-javascript',
     'Understand JavaScript and where it runs.',15),
    ('programming-with-javascript','Programming Fundamentals',
     'Variables and Constants','javascript-variables-constants',
     'Store values using let and const.',20),
    ('programming-with-javascript','Programming Fundamentals',
     'Data Types','javascript-data-types',
     'Explore strings, numbers, booleans, null, and undefined.',20),
    ('programming-with-javascript','Programming Fundamentals',
     'Operators and Expressions','javascript-operators',
     'Use arithmetic, comparison, and logical operators.',20),
    ('programming-with-javascript','Programming Fundamentals',
     'Conditions and Decisions','javascript-conditionals',
     'Control program flow using if, else, and switch.',20),
    ('programming-with-javascript','Modern JavaScript',
     'Loops','javascript-loops',
     'Repeat tasks using for and while loops.',20),
    ('programming-with-javascript','Modern JavaScript',
     'Functions','javascript-functions',
     'Create reusable functions and understand parameters and returns.',25),
    ('programming-with-javascript','Modern JavaScript',
     'Arrays and Objects','javascript-arrays-objects',
     'Organize related information using arrays and objects.',25),
    ('programming-with-javascript','Modern JavaScript',
     'Events and the DOM','javascript-events-dom',
     'Respond to user interactions in a browser.',25),
    ('programming-with-javascript','Modern JavaScript',
     'Asynchronous JavaScript','asynchronous-javascript',
     'Understand promises, async, await, and asynchronous operations.',30),

    -- BACKEND: 10
    ('backend-development','Servers and APIs',
     'What Is Backend Development?','what-is-backend-development',
     'Understand server-side applications and their responsibilities.',15),
    ('backend-development','Servers and APIs',
     'Introduction to Node.js','introduction-to-nodejs',
     'Run JavaScript outside the browser.',20),
    ('backend-development','Servers and APIs',
     'Introduction to Express','introduction-to-express',
     'Create a web server using Express.',25),
    ('backend-development','Servers and APIs',
     'HTTP Methods and Status Codes','http-methods-status-codes',
     'Understand GET, POST, PUT, PATCH, DELETE, and HTTP responses.',25),
    ('backend-development','Servers and APIs',
     'Building REST APIs','building-rest-apis',
     'Design structured endpoints and JSON responses.',30),
    ('backend-development','Databases and Authentication',
     'Connecting PostgreSQL','connecting-postgresql',
     'Connect a Node.js application to PostgreSQL.',25),
    ('backend-development','Databases and Authentication',
     'Database Queries from Node.js','database-queries-nodejs',
     'Execute parameterized queries safely.',25),
    ('backend-development','Databases and Authentication',
     'User Authentication','backend-user-authentication',
     'Understand registration, login, and password hashing.',30),
    ('backend-development','Databases and Authentication',
     'Sessions and Cookies','sessions-and-cookies',
     'Understand session-based authentication and cookies.',25),
    ('backend-development','Databases and Authentication',
     'API Validation and Error Handling','api-validation-errors',
     'Validate requests and handle errors safely.',25),

    -- WEB SECURITY: 12
    ('web-application-security','Web Security Fundamentals',
     'Introduction to Web Security','introduction-to-web-security',
     'Understand application security and common threat categories.',20),
    ('web-application-security','Web Security Fundamentals',
     'The OWASP Top 10','owasp-top-ten',
     'Explore major categories of web application security risk.',25),
    ('web-application-security','Web Security Fundamentals',
     'Cross-Site Scripting Explained','cross-site-scripting-explained',
     'Understand XSS and how output encoding helps prevent it.',30),
    ('web-application-security','Web Security Fundamentals',
     'SQL Injection Explained','sql-injection-explained',
     'Understand unsafe SQL construction and parameterized queries.',30),
    ('web-application-security','Web Security Fundamentals',
     'Cross-Site Request Forgery','cross-site-request-forgery',
     'Understand CSRF and how tokens and Origin checks help.',25),
    ('web-application-security','Web Security Fundamentals',
     'Authentication Security','authentication-security',
     'Explore password storage, login protections, and session security.',30),
    ('web-application-security','Defensive Web Security',
     'Authorization and RBAC','authorization-and-rbac',
     'Apply role-based access control and ownership checks.',25),
    ('web-application-security','Defensive Web Security',
     'Security Headers and CSP','security-headers-csp',
     'Understand Helmet, Content Security Policy, and browser protections.',25),
    ('web-application-security','Defensive Web Security',
     'Input Validation and Output Encoding','input-validation-output-encoding',
     'Validate untrusted input and safely display data.',25),
    ('web-application-security','Defensive Web Security',
     'Rate Limiting and Abuse Prevention','rate-limiting-abuse-prevention',
     'Protect endpoints from excessive requests and automated abuse.',20),
    ('web-application-security','Defensive Web Security',
     'Security Testing Fundamentals','security-testing-fundamentals',
     'Plan safe tests for your own applications and development environment.',30),
    ('web-application-security','Defensive Web Security',
     'WAFs and Defense in Depth','wafs-and-defense-in-depth',
     'Understand edge WAFs and layered application defenses.',25),

    -- DATABASES: 10
    ('databases-and-sql','Relational Database Fundamentals',
     'What Is a Database?','what-is-a-database',
     'Understand databases and how applications store information.',15),
    ('databases-and-sql','Relational Database Fundamentals',
     'Tables, Rows, and Columns','tables-rows-columns',
     'Understand relational tables and their structure.',20),
    ('databases-and-sql','Relational Database Fundamentals',
     'Primary and Foreign Keys','primary-and-foreign-keys',
     'Connect records using database keys.',20),
    ('databases-and-sql','Relational Database Fundamentals',
     'Writing SELECT Queries','writing-select-queries',
     'Retrieve data using SELECT and WHERE.',20),
    ('databases-and-sql','Relational Database Fundamentals',
     'Inserting, Updating, and Deleting','sql-insert-update-delete',
     'Modify records using SQL safely.',25),
    ('databases-and-sql','Advanced SQL and Database Security',
     'SQL Joins','sql-joins',
     'Combine related data using joins.',25),
    ('databases-and-sql','Advanced SQL and Database Security',
     'Constraints and Data Integrity','database-constraints',
     'Use constraints to keep data consistent.',25),
    ('databases-and-sql','Advanced SQL and Database Security',
     'Indexes and Query Performance','database-indexes',
     'Understand indexes and how they affect query performance.',25),
    ('databases-and-sql','Advanced SQL and Database Security',
     'Transactions','database-transactions',
     'Understand atomic operations and transaction boundaries.',25),
    ('databases-and-sql','Advanced SQL and Database Security',
     'Database Security','database-security',
     'Explore least privilege, safe queries, and database protection.',30)
),
matched AS (
    SELECT
        c.id AS course_id,
        m.id AS module_id,
        s.title,
        s.slug,
        s.description,
        s.minutes,
        ROW_NUMBER() OVER (
            PARTITION BY c.id, m.id ORDER BY s.slug
        ) AS ordering
    FROM lesson_seed s
    JOIN courses c ON c.slug = s.course_slug
    JOIN course_modules m
      ON m.course_id = c.id
     AND m.title = s.module_title
)
INSERT INTO lessons (
    title,
    slug,
    description,
    content,
    is_published,
    course_id,
    module_id,
    sort_order,
    estimated_minutes,
    lesson_type
)
SELECT
    x.title,
    x.slug,
    x.description,
    format(
        E'# %s\n\n%s\n\n## Learning objectives\n\nBy the end of this lesson, you should be able to explain the main concepts, recognize common use cases, and apply the ideas in a small project.\n\n## Core concepts\n\n%s\n\n## Practical activity\n\nCreate a small example related to this topic. Test it, observe the result, and explain why it works.\n\n## Knowledge check\n\n1. What is the main purpose of this concept?\n2. Where would you use it in a real application?\n3. What common mistake should you avoid?\n\n## Summary\n\nReview the concepts, complete the practical activity, and test your understanding before moving on.',
        x.title,
        x.description,
        x.description
    ),
    TRUE,
    x.course_id,
    x.module_id,
    x.ordering,
    x.minutes,
    'lesson'
FROM matched x
WHERE NOT EXISTS (
    SELECT 1 FROM lessons l WHERE l.slug = x.slug
);

COMMIT;
