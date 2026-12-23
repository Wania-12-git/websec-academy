
const bcrypt = require('bcrypt');
const db = require('../config/database');

function startUserSession(req, user, res, statusCode = 200) {
  req.session.regenerate(error => {
    if (error) {
      return res.status(500).json({
        message: 'Could not start your session.'
      });
    }

    req.session.user = user;

    req.session.save(saveError => {
      if (saveError) {
        return res.status(500).json({
          message: 'Could not save your session.'
        });
      }

      res.status(statusCode).json({ user });
    });
  });
}

function formatUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    course_id: row.course_id || null,
    assigned_teacher_id: row.assigned_teacher_id || null
  };
}

exports.register = async (req, res) => {
  const { name, email, password, role } = req.body || {};
  const registrationRole = role === 'teacher' ? 'teacher' : 'student';

  if (
    typeof name !== 'string' ||
    name.trim().length < 2 ||
    name.trim().length > 100 ||
    typeof email !== 'string' ||
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof password !== 'string' ||
    password.length < 8 ||
    password.length > 128 ||
    (role !== undefined && role !== 'student' && role !== 'teacher')
  ) {
    return res.status(400).json({
      message: 'Enter a valid name, email, password of at least 8 characters, and register as a student or teacher.'
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const result = await db.query(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, LOWER($2), $3, $4)
      RETURNING
        id, name, email, role, course_id, assigned_teacher_id
    `, [
      name.trim(),
      email.trim(),
      passwordHash,
      registrationRole
    ]);

    startUserSession(
      req,
      formatUser(result.rows[0]),
      res,
      201
    );
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'An account with that email already exists.'
      });
    }

    throw error;
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      message: 'Enter your email and password.'
    });
  }

  const result = await db.query(`
    SELECT
      id,
      name,
      email,
      password_hash,
      role,
      course_id,
      assigned_teacher_id
    FROM users
    WHERE email = LOWER($1)
  `, [email.trim()]);

  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({
      message: 'Email or password is incorrect.'
    });
  }

  startUserSession(req, formatUser(user), res);
};

exports.getCurrentUser = async (req, res) => {
  if (!req.session.user) {
    return res.json({ user: null });
  }

  const result = await db.query(`
    SELECT
      id,
      name,
      email,
      role,
      course_id,
      assigned_teacher_id
    FROM users
    WHERE id = $1
  `, [req.session.user.id]);

  if (!result.rowCount) {
    req.session.destroy(() => {});
    return res.json({ user: null });
  }

  req.session.user = formatUser(result.rows[0]);

  res.json({
    user: req.session.user
  });
};

exports.logout = (req, res) => {
  req.session.destroy(error => {
    if (error) {
      return res.status(500).json({
        message: 'Could not log out.'
      });
    }

    res.clearCookie('websec.sid', {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });

    res.json({
      message: 'Logged out.'
    });
  });
};
