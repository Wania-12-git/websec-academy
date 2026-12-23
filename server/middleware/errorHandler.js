module.exports = function errorHandler(error, req, res, next) {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).json({ message: 'Something went wrong. Check the server terminal.' });
};
