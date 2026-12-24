
const express = require('express');
const path = require('path');

const sessionMiddleware = require('./config/session');
const securityHeaders = require('./middleware/securityHeaders');
const sameOrigin = require('./middleware/sameOrigin');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.disable('x-powered-by');

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(securityHeaders);

app.use(express.json({
  limit: '20kb'
}));

app.use(express.urlencoded({
  extended: false,
  limit: '20kb'
}));

app.use(sameOrigin);
app.use(sessionMiddleware);

app.use(require('./middleware/csrf').requireToken);

// API routes
app.use('/api/health', require('./routes/healthRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/courses', require('./routes/courseRoutes'));
app.use('/api/questions', require('./routes/answerRoutes'));
app.use('/api/progress', require('./routes/progressRoutes'));
app.use('/api/student', require('./routes/studentRoutes'));

// Teacher routes — REQUIRED
app.use('/api/teacher', require('./routes/teacherRoutes'));

app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/contact', require('./routes/contactRoutes'));

// Static frontend
app.use(express.static(path.join(__dirname, '../public')));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
