import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';

/**
 * Global error handling middleware
 * Catches all errors and returns consistent JSON responses
 */
export function errorHandler(
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Default error values
  let statusCode = 500;
  let message = 'Internal server error';
  let code = 'INTERNAL_ERROR';
  let errors: Record<string, string> | undefined;

  // Handle known AppError types
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    code = err.code;

    // Handle validation errors with field-specific errors
    if ('errors' in err) {
      errors = (err as { errors: Record<string, string> }).errors;
    }
  } else if (err.name === 'SyntaxError' && 'body' in err) {
    // Handle JSON parse errors
    statusCode = 400;
    message = 'Invalid JSON payload';
    code = 'INVALID_JSON';
  } else if (err.name === 'UnauthorizedError') {
    // Handle unauthorized errors (e.g., from express-jwt)
    statusCode = 401;
    message = 'Unauthorized';
    code = 'UNAUTHORIZED';
  }

  // Log error in development
  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', {
      name: err.name,
      message: err.message,
      stack: err.stack,
      statusCode,
      code,
    });
  } else {
    // Production logging (don't expose internal details)
    console.error('Error:', err.message);
  }

  // Build response
  const response: {
    success: false;
    error: string;
    code: string;
    errors?: Record<string, string>;
    stack?: string;
  } = {
    success: false,
    error: message,
    code,
  };

  // Add validation errors if present
  if (errors) {
    response.errors = errors;
  }

  // Add stack trace in development
  if (process.env.NODE_ENV === 'development' && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

/**
 * 404 Not Found handler
 * Handles routes that don't exist
 */
export function notFoundHandler(
  _req: Request,
  res: Response
): void {
  res.status(404).json({
    success: false,
    error: 'Resource not found',
    code: 'NOT_FOUND',
  });
}

export default errorHandler;
