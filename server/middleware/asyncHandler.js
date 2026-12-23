// Keeps route/controller code readable by forwarding async errors to errorHandler.
module.exports = function asyncHandler(controller) {
  return (req, res, next) => Promise.resolve(controller(req, res, next)).catch(next);
};
