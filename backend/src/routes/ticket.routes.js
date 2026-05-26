'use strict';

/**
 * FILE: src/routes/ticket.routes.js
 *
 * Express router for the /api/tickets resource.
 *
 * IMPORTANT: GET /stats MUST be registered before GET /:id
 * because Express matches routes in registration order.
 * If /:id comes first, "stats" would be treated as an ID.
 *
 * Route table:
 *   GET    /api/tickets/stats   → getStats
 *   POST   /api/tickets         → validateCreate → createTicket
 *   GET    /api/tickets         → getTickets
 *   PATCH  /api/tickets/:id     → validateObjectId → validateUpdate → updateTicket
 *   DELETE /api/tickets/:id     → validateObjectId → deleteTicket
 */

const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/ticket.controller');
const {
  validateObjectId,
  validateCreate,
  validateUpdate,
} = require('../middleware/validate.middleware');

// ── /stats before /:id to prevent route shadowing ────────────────────────────
router.get('/stats', controller.getStats);

// ── Collection routes ─────────────────────────────────────────────────────────
router.post('/',   validateCreate, controller.createTicket);
router.get('/',    controller.getTickets);

// ── Document routes ───────────────────────────────────────────────────────────
router.patch( '/:id', validateObjectId, validateUpdate, controller.updateTicket);
router.delete('/:id', validateObjectId,                 controller.deleteTicket);

module.exports = router;
