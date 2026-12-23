
const DEFAULT_MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

module.exports = function validateRegistration(req, res, next) {
  const { name, email, password, role } = req.body || {};

  const configuredMinimum = Number.parseInt(
    process.env.PASSWORD_MIN_LENGTH || String(DEFAULT_MIN_PASSWORD_LENGTH),
    10
  );

  const minPasswordLength =
    Number.isInteger(configuredMinimum) && configuredMinimum >= 8
      ? configuredMinimum
      : DEFAULT_MIN_PASSWORD_LENGTH;

  const validName =
    typeof name === 'string' &&
    name.trim().length >= 2 &&
    name.trim().length <= 100;

  const normalizedEmail =
    typeof email === 'string' ? email.trim() : '';

  const validEmail =
    normalizedEmail.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

  const validPassword =
    typeof password === 'string' &&
    password.length >= minPasswordLength &&
    password.length <= MAX_PASSWORD_LENGTH;

  // Public registration allows students and teachers, but never administrators.
  const validRole =
    role === undefined ||
    role === 'student' ||
    role === 'teacher';

  if (!validName || !validEmail || !validPassword || !validRole) {
    return res.status(400).json({
      success: false,
      message: 'Enter a valid name, email, and password of at least 8 characters. Public registration is for students or teachers only.',
      minimumPasswordLength: minPasswordLength
    });
  }

  req.body.name = name.trim();
  req.body.email = normalizedEmail.toLowerCase();
  req.body.role = role === 'teacher' ? 'teacher' : 'student';

  return next();
};
