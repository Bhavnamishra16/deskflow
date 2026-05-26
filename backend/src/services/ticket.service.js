'use strict';

/**
 * FILE: src/services/ticket.service.js
 *
 * Business logic layer. Controllers call these functions.
 * All DB access lives here — controllers never touch Mongoose directly.
 *
 * Exports:
 *   createTicket(data)                    → enriched ticket
 *   listTickets({ status, priority, breached }) → enriched ticket array
 *   updateTicket(id, updates)             → enriched ticket
 *   deleteTicket(id)                      → { message, id }
 *   getStats()                            → stats object
 */

const { Ticket } = require('../models/ticket.model');
const { computeDerivedFields, validateTransition } = require('../utils/sla');

// ─── Internal helper ──────────────────────────────────────────────────────────
/**
 * Takes a raw Mongoose document (or plain object from .lean()) and appends
 * the two derived fields: ageMinutes and slaBreached.
 *
 * @param {object} ticket - raw ticket (plain JS object or Mongoose doc)
 * @returns {object}      - same object with ageMinutes + slaBreached added
 */
function enrichTicket(ticket) {
  // .toObject() converts a Mongoose document to a plain object (no-op if already plain)
  const plain = ticket.toObject ? ticket.toObject() : { ...ticket };

  const { ageMinutes, slaBreached } = computeDerivedFields(
    plain.createdAt,
    plain.priority,
    plain.status,
    plain.resolvedAt
  );

  return { ...plain, ageMinutes, slaBreached };
}

// ─── CREATE ───────────────────────────────────────────────────────────────────
/**
 * Creates a new ticket.
 * Mongoose schema validation runs automatically on .create().
 * If validation fails, Mongoose throws a ValidationError which the
 * centralized error handler maps to HTTP 400.
 *
 * @param {{ subject, description, customerEmail, priority }} data
 * @returns {Promise<object>} enriched ticket
 */
async function createTicket(data) {
  const ticket = await Ticket.create(data);
  return enrichTicket(ticket);
}

// ─── LIST ─────────────────────────────────────────────────────────────────────
/**
 * Returns all tickets matching optional filters, sorted newest first.
 * SLA breach filter is applied AFTER enrichment because slaBreached is derived.
 *
 * @param {{ status?: string, priority?: string, breached?: string|boolean }} filters
 * @returns {Promise<object[]>} array of enriched tickets
 */
async function listTickets({ status, priority, breached } = {}) {
  // Build MongoDB filter from only the non-empty params
  const dbFilter = {};
  if (status)   dbFilter.status   = status;
  if (priority) dbFilter.priority = priority;

  // .lean() returns plain JS objects (faster than full Mongoose docs)
  const tickets = await Ticket.find(dbFilter).sort({ createdAt: -1 }).lean();

  // Enrich all tickets with derived fields
  const enriched = tickets.map((t) =>
    enrichTicket(t)
  );

  // Apply breached filter after enrichment
  if (breached === 'true' || breached === true) {
    return enriched.filter((t) => t.slaBreached === true);
  }

  return enriched;
}

// ─── UPDATE ───────────────────────────────────────────────────────────────────
/**
 * Updates a ticket by ID.
 * If the update includes a status change, the transition is validated
 * against the allowed TRANSITIONS map before saving.
 *
 * Uses ticket.save() (not findByIdAndUpdate) so the pre('save') hook
 * fires correctly and resolvedAt is auto-managed.
 *
 * @param {string} id      - MongoDB ObjectId string
 * @param {object} updates - fields to update (status, priority, subject, etc.)
 * @returns {Promise<object>} enriched updated ticket
 * @throws {Error} 404 if ticket not found, 422 if invalid transition
 */
async function updateTicket(id, updates) {
  // Load the full Mongoose document (not lean) so pre('save') fires
  const ticket = await Ticket.findById(id);

  if (!ticket) {
    const err = new Error('Ticket not found');
    err.statusCode = 404;
    throw err;
  }

  // ── Transition validation ─────────────────────────────────────────────────
  if (updates.status !== undefined && updates.status !== ticket.status) {
    const transitionError = validateTransition(ticket.status, updates.status);
    if (transitionError) {
      const err = new Error(transitionError);
      err.statusCode = 422;
      throw err;
    }
  }

  // ── Apply updates ─────────────────────────────────────────────────────────
  // Assign each field individually so Mongoose change-tracking (isModified)
  // works correctly for the pre('save') hook.
  const ALLOWED_UPDATES = ['status', 'subject', 'description', 'priority', 'customerEmail'];
  ALLOWED_UPDATES.forEach((field) => {
    if (updates[field] !== undefined) {
      ticket[field] = updates[field];
    }
  });

  // .save() triggers the pre('save') hook which auto-manages resolvedAt
  await ticket.save();

  return enrichTicket(ticket);
}

// ─── DELETE ───────────────────────────────────────────────────────────────────
/**
 * Permanently deletes a ticket by ID.
 *
 * @param {string} id - MongoDB ObjectId string
 * @returns {Promise<{ message: string, id: string }>}
 * @throws {Error} 404 if ticket not found
 */
async function deleteTicket(id) {
  const ticket = await Ticket.findByIdAndDelete(id).lean();

  if (!ticket) {
    const err = new Error('Ticket not found');
    err.statusCode = 404;
    throw err;
  }

  return { message: 'Ticket deleted successfully', id };
}

// ─── STATS ────────────────────────────────────────────────────────────────────
/**
 * Returns aggregated statistics:
 *  - total            → total number of tickets
 *  - breachedCount    → tickets whose SLA has been breached
 *  - byStatus         → { open: N, in_progress: N, resolved: N, closed: N }
 *  - byPriority       → { low: N, medium: N, high: N, urgent: N }
 *
 * All three queries run in parallel via Promise.all.
 *
 * @returns {Promise<object>} stats object
 */
async function getStats() {
  const [byStatusAgg, byPriorityAgg, allTickets] = await Promise.all([
    // Aggregation: group tickets by status and count each group
    Ticket.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),

    // Aggregation: group tickets by priority and count each group
    Ticket.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),

    // Fetch all tickets as lean objects to compute SLA breach count
    Ticket.find({}).lean(),
  ]);

  // Count breached tickets (derived field — can't do this in Mongo aggregation
  // without storing it, so we compute in-process)
  let breachedCount = 0;
  for (const t of allTickets) {
    const { slaBreached } = computeDerivedFields(
      t.createdAt,
      t.priority,
      t.status,
      t.resolvedAt
    );
    if (slaBreached) breachedCount++;
  }

  // Convert aggregation arrays → plain objects
  const byStatus = {};
  byStatusAgg.forEach(({ _id, count }) => {
    if (_id) byStatus[_id] = count;
  });

  const byPriority = {};
  byPriorityAgg.forEach(({ _id, count }) => {
    if (_id) byPriority[_id] = count;
  });

  return {
    total:         allTickets.length,
    breachedCount,
    byStatus,
    byPriority,
  };
}

module.exports = {
  createTicket,
  listTickets,
  updateTicket,
  deleteTicket,
  getStats,
};
