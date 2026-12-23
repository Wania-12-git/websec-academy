const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const db = require('./database');

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is missing. Add it to your local .env file.');
}
console.log('SESSION DIAGNOSTICS:', {
  secretLoaded: Boolean(process.env.SESSION_SECRET),
  nodeEnv: process.env.NODE_ENV,
  saveUninitialized: false
});
module.exports = session({
  name: 'websec.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: new PgSession({
    pool: db,
    tableName: 'session',
    createTableIfMissing: true
  }),
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 8
  }
});
