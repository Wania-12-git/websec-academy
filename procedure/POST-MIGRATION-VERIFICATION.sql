-- Run ONLY after the coordinated redesign migration has been approved and applied.

-- Role counts (must include only the roles used by the application).
SELECT role, COUNT(*) AS users
FROM users
GROUP BY role
ORDER BY role;

-- Every lesson must still belong to a course.
SELECT COUNT(*) AS total_lessons,
       COUNT(*) FILTER (WHERE course_id IS NULL) AS lessons_without_course
FROM lessons;

-- Confirm answer/grade history remains present and status distribution is sensible.
SELECT answer_status, COUNT(*) AS answer_count
FROM answers
GROUP BY answer_status
ORDER BY answer_status;

-- Existing students are not automatically assigned to teachers by migration.
SELECT COUNT(*) AS students_without_assigned_teacher
FROM users
WHERE role = 'student' AND assigned_teacher_id IS NULL;

-- Confirm each assigned teacher is actually a teacher.
SELECT s.id AS student_id, s.assigned_teacher_id, t.role AS assigned_user_role
FROM users s
LEFT JOIN users t ON t.id = s.assigned_teacher_id
WHERE s.assigned_teacher_id IS NOT NULL
  AND (s.role <> 'student' OR t.role <> 'teacher');
