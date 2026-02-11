/**
 * Centralized error handling middleware
 * Must be registered AFTER all other routes and middleware
 */
function errorHandler(err, req, res, next) {
  // Log error details
  console.error('Error occurred:', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    path: req.path,
    method: req.method,
  });

  // Determine status code
  const statusCode = err.statusCode || err.status || 500;

  // Determine if we should expose error details
  const isProduction = process.env.NODE_ENV === 'production';

  // Build error response
  const errorResponse = {
    error: err.message || 'Internal server error',
    status: statusCode,
  };

  // Add stack trace in development
  if (!isProduction && err.stack) {
    errorResponse.stack = err.stack;
  }

  // Add validation errors if present (from validation libraries)
  if (err.errors) {
    errorResponse.details = err.errors;
  }

  // Send error response
  res.status(statusCode).json(errorResponse);
}

/**
 * Helper to create custom errors with status codes
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = errorHandler;
module.exports.AppError = AppError;
