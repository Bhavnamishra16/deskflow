'use strict';

/**
 * FILE: src/middleware/error.middleware.js
 *
 * Two Express middleware functions:
 *
 *   notFound(req, res, next)
 *     → Catches any request that didn't match a route.
 *     → Creates a 404 error and passes it to the error handler.
 *
 *   errorHandler(err, req, res, next)
 *     → Centralized error handler (must have 4 params for Express to recognise it).
 *     → Maps known error types (Mongoose, CORS, etc.) to clean HTTP responses.
 *     → NEVER crashes the server — always sends a JSON response.
 *     → Logs the full error in development mode.
 */

// ─── 404 handler ──────────────────────────────────────────────────────────────
function notFound(req, res, next) {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  next(err); // hand off to errorHandler
}

// ─── Centralized error handler ────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars  (4-param signature is required by Express)
function errorHandler(err, req, res, next) {
  // ── Developer logging ─────────────────────────────────────────────────────
  if (process.env.NODE_ENV !== 'production') {
    console.error('━━━ ERROR ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error(`${req.method} ${req.originalUrl}`);
    console.error(err.stack || err);
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  }

  let statusCode = err.statusCode || 500;
  let message    = err.message    || 'Internal Server Error';
  let errors     = null; // array of field-level error strings (optional)

  // ── Mongoose ValidationError ───────────────────────────────────────────────
  // Thrown by .save() / .create() when schema validators fail
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message    = 'Validation failed';
    errors     = Object.values(err.errors).map((e) => e.message);
  }

  // ── Mongoose CastError ─────────────────────────────────────────────────────
  // Thrown when a value can't be cast to the expected type (e.g. bad ObjectId)
  else if (err.name === 'CastError') {
    statusCode = 400;
    message    = `Invalid value for field "${err.path}": ${err.value}`;
  }

  // ── MongoDB duplicate key error ────────────────────────────────────────────
  // Error code 11000 = E11000 duplicate key error
  else if (err.code === 11000 && err.keyValue) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message    = `Duplicate value: a record with that ${field} already exists`;
  }

  // ── CORS rejection ─────────────────────────────────────────────────────────
  else if (typeof message === 'string' && message.startsWith('CORS:')) {
    statusCode = 403;
  }

  // ── Payload too large ──────────────────────────────────────────────────────
  else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message    = 'Request body is too large (max 10 KB)';
  }

  // ── Build response ────────────────────────────────────────────────────────
  const payload = { success: false, message };
  if (errors && errors.length > 0) payload.errors = errors;

  // Never leak stack traces in production
  if (process.env.NODE_ENV !== 'production' && statusCode === 500) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}

module.exports = { notFound, errorHandler };
