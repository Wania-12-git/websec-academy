
-- WebSec Academy
-- Migration 003: Interactive learning platform
-- Safe to run more than once.

BEGIN;

-- --------------------------------------------------
-- 1. COURSES
-- --------------------------------------------------

CREATE TABLE IF NOT EXISTS courses (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    slug VARCHAR(180) NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    difficulty VARCHAR(20) NOT NULL DEFAULT 'beginner'
        CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 2. COURSE MODULES
-- --------------------------------------------------

CREATE TABLE IF NOT EXISTS course_modules (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id BIGINT NOT NULL
        REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (course_id, sort_order)
);

-- Connect existing lessons to courses and modules.

ALTER TABLE lessons
    ADD COLUMN IF NOT EXISTS course_id BIGINT
        REFERENCES courses(id) ON DELETE SET NULL;

ALTER TABLE lessons
    ADD COLUMN IF NOT EXISTS module_id BIGINT
        REFERENCES course_modules(id) ON DELETE SET NULL;

ALTER TABLE lessons
    ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

ALTER TABLE lessons
    ADD COLUMN IF NOT EXISTS estimated_minutes INTEGER NOT NULL DEFAULT 5
        CHECK (estimated_minutes BETWEEN 1 AND 240);

ALTER TABLE lessons
    ADD COLUMN IF NOT EXISTS lesson_type VARCHAR(20) NOT NULL DEFAULT 'reading'
        CHECK (lesson_type IN ('reading', 'coding', 'project'));

ALTER TABLE lessons
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE lessons
    ADD COLUMN IF NOT EXISTS created_by BIGINT
        REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS lessons_course_idx
    ON lessons(course_id);

CREATE INDEX IF NOT EXISTS lessons_module_idx
    ON lessons(module_id);

CREATE INDEX IF NOT EXISTS lessons_published_idx
    ON lessons(is_published);

-- --------------------------------------------------
-- 3. QUIZZES AND QUESTIONS
-- --------------------------------------------------

CREATE TABLE IF NOT EXISTS quizzes (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    lesson_id BIGINT NOT NULL UNIQUE
        REFERENCES lessons(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    passing_score INTEGER NOT NULL DEFAULT 70
        CHECK (passing_score BETWEEN 0 AND 100),
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_questions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    quiz_id BIGINT NOT NULL
        REFERENCES quizzes(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    explanation TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    points INTEGER NOT NULL DEFAULT 1 CHECK (points > 0),
    UNIQUE (quiz_id, sort_order)
);

CREATE TABLE IF NOT EXISTS quiz_options (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    question_id BIGINT NOT NULL
        REFERENCES quiz_questions(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE (question_id, sort_order)
);

-- --------------------------------------------------
-- 4. QUIZ ATTEMPTS AND ANSWERS
-- --------------------------------------------------

CREATE TABLE IF NOT EXISTS quiz_attempts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    quiz_id BIGINT NOT NULL
        REFERENCES quizzes(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    score INTEGER NOT NULL DEFAULT 0
        CHECK (score BETWEEN 0 AND 100),
    passed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_attempt_answers (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    attempt_id BIGINT NOT NULL
        REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    question_id BIGINT NOT NULL
        REFERENCES quiz_questions(id) ON DELETE CASCADE,
    selected_option_id BIGINT
        REFERENCES quiz_options(id) ON DELETE SET NULL,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (attempt_id, question_id)
);

-- --------------------------------------------------
-- 5. COURSE ENROLMENT AND LESSON PROGRESS
-- --------------------------------------------------

CREATE TABLE IF NOT EXISTS course_enrollments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    course_id BIGINT NOT NULL
        REFERENCES courses(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS lesson_progress (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    lesson_id BIGINT NOT NULL
        REFERENCES lessons(id) ON DELETE CASCADE,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, lesson_id)
);

-- --------------------------------------------------
-- 6. INSTRUCTOR APPLICATIONS
-- Users cannot grant themselves instructor privileges.
-- An administrator must review each application.
-- --------------------------------------------------

CREATE TABLE IF NOT EXISTS instructor_applications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS one_pending_instructor_application
    ON instructor_applications(user_id)
    WHERE status = 'pending';

-- --------------------------------------------------
-- 7. XP AND BADGES
-- --------------------------------------------------

CREATE TABLE IF NOT EXISTS user_xp (
    user_id BIGINT PRIMARY KEY
        REFERENCES users(id) ON DELETE CASCADE,
    total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
    current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
    longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS badges (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    icon VARCHAR(30) NOT NULL DEFAULT '🏅'
);

CREATE TABLE IF NOT EXISTS user_badges (
    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    badge_id BIGINT NOT NULL
        REFERENCES badges(id) ON DELETE CASCADE,
    earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, badge_id)
);

-- --------------------------------------------------
-- 8. INDEXES
-- --------------------------------------------------

CREATE INDEX IF NOT EXISTS course_modules_course_idx
    ON course_modules(course_id);

CREATE INDEX IF NOT EXISTS quiz_questions_quiz_idx
    ON quiz_questions(quiz_id);

CREATE INDEX IF NOT EXISTS quiz_options_question_idx
    ON quiz_options(question_id);

CREATE INDEX IF NOT EXISTS quiz_attempts_user_idx
    ON quiz_attempts(user_id);

CREATE INDEX IF NOT EXISTS lesson_progress_user_idx
    ON lesson_progress(user_id);

CREATE INDEX IF NOT EXISTS enrollments_user_idx
    ON course_enrollments(user_id);

COMMIT;
