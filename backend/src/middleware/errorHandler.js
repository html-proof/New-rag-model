import logger from '../utils/logger.js';

// Express error handling middleware (requires 4 parameters)
export default function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  logger.error(`${req.method} ${req.originalUrl} - Error: ${message}`, {
    statusCode,
    stack: err.stack,
    ip: req.ip,
    userId: req.user?.id,
  });

  const response = {
    success: false,
    message: statusCode === 500 && process.env.NODE_ENV === 'production' 
      ? 'An unexpected error occurred.' 
      : message,
  };

  // Add stack trace in development mode
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}
