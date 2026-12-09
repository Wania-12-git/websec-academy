
-- =========================================
-- WEBSEC ACADEMY DATABASE SCHEMA
-- =========================================

-- USERS
CREATE TABLE IF NOT EXISTS users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'student'
        CHECK (role IN ('student', 'instructor', 'admin')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique
ON users (LOWER(email));


-- LESSONS
CREATE TABLE IF NOT EXISTS lessons (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(200) NOT NULL UNIQUE,
    description TEXT,
    content TEXT NOT NULL,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- EXTERNAL LEARNING RESOURCES
CREATE TABLE IF NOT EXISTS learning_resources (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- A resource can belong to a lesson or stand alone.
    lesson_id BIGINT REFERENCES lessons(id) ON DELETE SET NULL,

    title VARCHAR(200) NOT NULL,
    description TEXT,

    -- Only HTTPS links are accepted.
    url TEXT NOT NULL
        CHECK (url ~ '^https://'),

    provider VARCHAR(100) NOT NULL,

    topic VARCHAR(100) NOT NULL,

    resource_type VARCHAR(30) NOT NULL
        CHECK (
            resource_type IN (
                'article',
                'documentation',
                'tutorial',
                'video',
                'course',
                'lab'
            )
        ),

    is_published BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (length(trim(title)) > 0),
    CHECK (length(trim(provider)) > 0),
    CHECK (length(trim(topic)) > 0)
);


-- INDEXES FOR COMMON LIBRARY QUERIES
CREATE INDEX IF NOT EXISTS learning_resources_published_idx
ON learning_resources (is_published);

CREATE INDEX IF NOT EXISTS learning_resources_topic_idx
ON learning_resources (topic);

CREATE INDEX IF NOT EXISTS learning_resources_lesson_id_idx
ON learning_resources (lesson_id);

CREATE INDEX IF NOT EXISTS lessons_published_idx
ON lessons (is_published);
