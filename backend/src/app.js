'use strict';

/**
 * FILE: src/app.js
 *
 * Creates and configures the Express application.
 * Does NOT start the server — that's server.js's job.
 * Keeping these separate makes the app testable without binding a port.
 *
 * Middleware order:
 *   1. CORS
 *   2. JSON body parser
 *   3. HTTP request logger (morgan)
 *   4. Routes
 *   5. 404 handler
 *   6. Global error handler
 */

const express  = require('express');
const cors     = require('cors');
const morgan   = require('morgan');

const ticketRoutes              = require('./routes/ticket.routes');
const { notFound, errorHandler } = require('./middleware/error.middleware');

const app = express();

// ─── 1. CORS ──────────────────────────────────────────────────────────────────
// Read allowed origins from env (comma-separated for multi-origin support)
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (Postman, curl, server-to-server)
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      callback(new Error(`CORS: Origin "${origin}" is not allowed`));
    },
    methods:        ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Bypass-Tunnel-Reminder'],
    credentials:    false,
  })
);

// ─── 2. Body parser ───────────────────────────────────────────────────────────
// Limit body size to prevent abuse; anything larger → 413
app.use(express.json({ limit: '10kb' }));

// ─── 3. HTTP request logger ───────────────────────────────────────────────────
// 'combined' in production (Apache format), 'dev' in development (colourised)
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ─── 4a. Health check ─────────────────────────────────────────────────────────
// Used by Render to confirm the service is alive (no auth required)
app.get('/health', (_req, res) => {
  res.status(200).json({
    status:    'ok',
    timestamp: new Date().toISOString(),
    uptime:    process.uptime(),
  });
});

// ─── 4b. API routes ───────────────────────────────────────────────────────────
app.use('/api/tickets', ticketRoutes);

// ─── 5. 404 handler ───────────────────────────────────────────────────────────
app.use(notFound);

// ─── 6. Global error handler ─────────────────────────────────────────────────
// MUST be the last middleware registered and MUST have exactly 4 parameters
app.use(errorHandler);

module.exports = app;
