'use strict';

/**
 * FILE: src/middleware/validate.middleware.js
 *
 * Express middleware for input validation.
 * Returns HTTP 400 with a structured errors array on failure.
 * Does NOT throw — calls res.status(400).json() directly.
 *
 * Exports:
 *   validateObjectId  → checks req.params.id is a valid MongoDB ObjectId
 *   validateCreate    → validates POST /tickets body
 *   validateUpdate    → validates PATCH /tickets/:id body
 */

const mongoose = require('mongoose');
const { PRIORITIES, STATUSES } = require('../models/ticket.model');

// Simple email regex (Mongoose also validates via `validator` package,
// but we validate here first to give a cleaner error message at the HTTP layer)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ─── validateObjectId ─────────────────────────────────────────────────────────
/**
 * Validates that req.params.id is a syntactically valid MongoDB ObjectId.
 * Returns 400 immediately if not — prevents Mongoose CastError downstream.
 */
function validateObjectId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors:  [`"${req.params.id}" is not a valid ticket ID`],
    });
  }
  next();
}

// ─── validateCreate ───────────────────────────────────────────────────────────
/**
 * Validates the body for POST /tickets.
 * Required: subject, description, customerEmail
 * Optional: priority (defaults to 'medium' in the model)
 */
function validateCreate(req, res, next) {
  const errors = [];
  const { subject, description, customerEmail, priority } = req.body;

  // subject
  if (subject === undefined || subject === null || String(subject).trim() === '') {
    errors.push('subject is required');
  } else if (String(subject).trim().length < 3) {
    errors.push('subject must be at least 3 characters');
  } else if (String(subject).trim().length > 200) {
    errors.push('subject cannot exceed 200 characters');
  }

  // description
  if (description === undefined || description === null || String(description).trim() === '') {
    errors.push('description is required');
  } else if (String(description).trim().length < 10) {
    errors.push('description must be at least 10 characters');
  } else if (String(description).trim().length > 5000) {
    errors.push('description cannot exceed 5000 characters');
  }

  // customerEmail
  if (customerEmail === undefined || customerEmail === null || String(customerEmail).trim() === '') {
    errors.push('customerEmail is required');
  } else if (!EMAIL_RE.test(String(customerEmail).trim())) {
    errors.push(`"${customerEmail}" is not a valid email address`);
  }

  // priority (optional — only validate if provided)
  if (priority !== undefined && !PRIORITIES.includes(priority)) {
    errors.push(`priority must be one of: ${PRIORITIES.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  next();
}

// ─── validateUpdate ───────────────────────────────────────────────────────────
/**
 * Validates the body for PATCH /tickets/:id.
 * All fields are optional, but at least one must be present.
 * Only whitelisted fields are checked; unknown fields are ignored by the controller.
 */
function validateUpdate(req, res, next) {
  const errors = [];
  const { status, priority, subject, description, customerEmail } = req.body;

  // Ensure at least one recognised field is present
  const knownFields = ['status', 'priority', 'subject', 'description', 'customerEmail'];
  const presentKnown = knownFields.filter((f) => req.body[f] !== undefined);
  if (presentKnown.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors:  [`Request body must include at least one of: ${knownFields.join(', ')}`],
    });
  }

  // status
  if (status !== undefined && !STATUSES.includes(status)) {
    errors.push(`status must be one of: ${STATUSES.join(', ')}`);
  }

  // priority
  if (priority !== undefined && !PRIORITIES.includes(priority)) {
    errors.push(`priority must be one of: ${PRIORITIES.join(', ')}`);
  }

  // subject
  if (subject !== undefined) {
    const s = String(subject).trim();
    if (s.length < 3)   errors.push('subject must be at least 3 characters');
    if (s.length > 200) errors.push('subject cannot exceed 200 characters');
  }

  // description
  if (description !== undefined) {
    const d = String(description).trim();
    if (d.length < 10)   errors.push('description must be at least 10 characters');
    if (d.length > 5000) errors.push('description cannot exceed 5000 characters');
  }

  // customerEmail
  if (customerEmail !== undefined) {
    if (!EMAIL_RE.test(String(customerEmail).trim())) {
      errors.push(`"${customerEmail}" is not a valid email address`);
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  next();
}

module.exports = { validateObjectId, validateCreate, validateUpdate };
