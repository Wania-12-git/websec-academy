-- WebSec Academy platform redesign
-- Run only after confirming the database backup is complete.
-- This migration preserves users, courses, lessons, questions, answers and class_enrollments.
-- It does NOT assign students to teachers and does NOT create an administrator account.

BEGIN;

-- Prevent concurrent writes while ownership and lesson ordering are changed.
LOCK TABLE users, courses, lessons, questions, answers IN SHARE ROW EXCLUSIVE MODE;

-- A student has zero or one assigned teacher. Existing students remain unassigned.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS assigned_teacher_id BIGINT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'users'::regclass
      AND conname = 'users_assigned_teacher_id_fkey'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT users_assigned_teacher_id_fkey
      FOREIGN KEY (assigned_teacher_id) REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS users_assigned_teacher_id_idx
  ON users(assigned_teacher_id);

-- Extend the existing role constraint to include administrators.
DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'users'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE users DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE users
  ADD CONSTRAINT users_role_allowed_check
  CHECK (role IN ('student', 'teacher', 'admin'));

-- Keep question data flexible without restricting teachers to one question format.
ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS question_type TEXT NOT NULL DEFAULT 'short_answer';

ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS settings JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Normalize lesson order before removing modules. The previous display order was
-- module.sort_order, then lesson.sort_order, then lesson.id.
WITH ordered_lessons AS (
  SELECT l.id,
         ROW_NUMBER() OVER (
           PARTITION BY l.course_id
           ORDER BY m.sort_order NULLS LAST, l.sort_order, l.id
         )::INTEGER AS new_sort_order
  FROM lessons l
  LEFT JOIN modules m ON m.id = l.module_id
)
UPDATE lessons l
SET sort_order = o.new_sort_order
FROM ordered_lessons o
WHERE o.id = l.id;

-- Remove only the obsolete module relationship and module table.
DO $$
DECLARE c RECORD;
BEGIN
  IF to_regclass('public.lessons') IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'lessons'
         AND column_name = 'module_id'
     ) THEN
    FOR c IN
      SELECT conname
      FROM pg_constraint
      WHERE conrelid = 'lessons'::regclass
        AND contype = 'f'
        AND pg_get_constraintdef(oid) ILIKE '%module_id%'
    LOOP
      EXECUTE format('ALTER TABLE lessons DROP CONSTRAINT %I', c.conname);
    END LOOP;
    ALTER TABLE lessons DROP COLUMN module_id;
  END IF;
END $$;

DROP TABLE IF EXISTS modules;

-- Class codes are no longer used. Keep class_enrollments as legacy historical data;
-- no current access-control logic should depend on it after the application update.
DROP INDEX IF EXISTS courses_class_code_unique;
ALTER TABLE courses DROP COLUMN IF EXISTS class_code;

-- Preserve users.course_id for rollback/audit in this migration. New code must use
-- assigned_teacher_id for teacher assignment and course.teacher_id for course ownership.

-- Ensure pending answers have a valid numeric mark if an older schema permitted NULL.
UPDATE answers
SET marks_awarded = 0
WHERE marks_awarded IS NULL;

COMMIT;

-- Post-migration verification (run separately):
-- SELECT role, COUNT(*) FROM users GROUP BY role ORDER BY role;
-- SELECT COUNT(*) AS lessons, COUNT(*) FILTER (WHERE course_id IS NULL) AS orphaned
-- FROM lessons;
-- SELECT answer_status, COUNT(*) FROM answers GROUP BY answer_status ORDER BY answer_status;
-- SELECT COUNT(*) AS unassigned_students FROM users
-- WHERE role = 'student' AND assigned_teacher_id IS NULL;
