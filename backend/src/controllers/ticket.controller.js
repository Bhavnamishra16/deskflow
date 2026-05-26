'use strict';

/**
 * FILE: src/controllers/ticket.controller.js
 *
 * HTTP layer only — reads req, calls the service, writes res.
 * No business logic lives here.
 * All async errors are caught and forwarded to next(err) → errorHandler.
 *
 * Exports:
 *   createTicket  → POST   /api/tickets
 *   getTickets    → GET    /api/tickets
 *   updateTicket  → PATCH  /api/tickets/:id
 *   deleteTicket  → DELETE /api/tickets/:id
 *   getStats      → GET    /api/tickets/stats
 */

const ticketService = require('../services/ticket.service');
const { PRIORITIES, STATUSES } = require('../models/ticket.model');

// ─── POST /api/tickets ────────────────────────────────────────────────────────
async function createTicket(req, res, next) {
  try {
    // Only pick allowed fields — never blindly pass req.body to the DB
    const { subject, description, customerEmail, priority } = req.body;

    const ticket = await ticketService.createTicket({
      subject:       subject.trim(),
      description:   description.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      // priority is optional; if omitted the model defaults to 'medium'
      ...(priority && { priority }),
    });

    return res.status(201).json({
      success: true,
      data:    ticket,
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/tickets ─────────────────────────────────────────────────────────
async function getTickets(req, res, next) {
  try {
    const { status, priority, breached } = req.query;

    // Validate query params — give helpful 400 errors rather than silently ignoring
    if (status && !STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors:  [`Invalid status filter "${status}". Must be one of: ${STATUSES.join(', ')}`],
      });
    }

    if (priority && !PRIORITIES.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors:  [`Invalid priority filter "${priority}". Must be one of: ${PRIORITIES.join(', ')}`],
      });
    }

    if (breached !== undefined && breached !== 'true' && breached !== 'false') {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors:  [`Invalid breached filter "${breached}". Must be "true" or "false"`],
      });
    }

    const tickets = await ticketService.listTickets({ status, priority, breached });

    return res.status(200).json({
      success: true,
      count:   tickets.length,
      data:    tickets,
    });
  } catch (err) {
    next(err);
  }
}

// ─── PATCH /api/tickets/:id ───────────────────────────────────────────────────
async function updateTicket(req, res, next) {
  try {
    const { id } = req.params;

    // Whitelist the updatable fields
    const ALLOWED = ['status', 'subject', 'description', 'priority', 'customerEmail'];
    const updates = {};
    ALLOWED.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // validateUpdate middleware already ensures at least one field is present,
    // but double-check here for safety
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors:  ['No updatable fields provided'],
      });
    }

    const ticket = await ticketService.updateTicket(id, updates);

    return res.status(200).json({
      success: true,
      data:    ticket,
    });
  } catch (err) {
    next(err);
  }
}

// ─── DELETE /api/tickets/:id ──────────────────────────────────────────────────
async function deleteTicket(req, res, next) {
  try {
    const result = await ticketService.deleteTicket(req.params.id);

    return res.status(200).json({
      success: true,
      data:    result,
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/tickets/stats ───────────────────────────────────────────────────
async function getStats(req, res, next) {
  try {
    const stats = await ticketService.getStats();

    return res.status(200).json({
      success: true,
      data:    stats,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createTicket,
  getTickets,
  updateTicket,
  deleteTicket,
  getStats,
};
