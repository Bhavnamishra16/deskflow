'use strict';

/**
 * FILE: src/utils/sla.js
 *
 * Contains:
 *  - SLA_MS          → SLA breach thresholds in milliseconds per priority
 *  - TRANSITIONS      → map of allowed status transitions (forward + one step back)
 *  - computeDerivedFields() → calculates ageMinutes + slaBreached
 *  - validateTransition()   → returns null (ok) or an error string
 */

// ─── SLA breach targets ────────────────────────────────────────────────────────
const SLA_MS = {
  urgent: 1  * 60 * 60 * 1000,   //  1 hour   in ms
  high:   4  * 60 * 60 * 1000,   //  4 hours  in ms
  medium: 24 * 60 * 60 * 1000,   // 24 hours  in ms
  low:    72 * 60 * 60 * 1000,   // 72 hours  in ms
};

// ─── Transition rules ──────────────────────────────────────────────────────────
// Each key lists the statuses it can legally move to.
// Rule: forward one step, OR backward one step allowed.
// Skipping steps is NOT allowed.
const TRANSITIONS = {
  open:        ['in_progress'],             // forward only
  in_progress: ['open', 'resolved'],        // back to open, or forward to resolved
  resolved:    ['in_progress', 'closed'],   // back to in_progress, or forward to closed
  closed:      ['resolved'],                // back one step only
};

/**
 * Compute derived ticket fields.
 *
 * @param {Date|string} createdAt  - Ticket creation timestamp
 * @param {string}      priority   - 'low' | 'medium' | 'high' | 'urgent'
 * @param {string}      status     - current ticket status
 * @param {Date|null}   resolvedAt - timestamp when ticket was resolved (null if not)
 *
 * @returns {{ ageMinutes: number, slaBreached: boolean }}
 */
function computeDerivedFields(createdAt, priority, status, resolvedAt) {
  const now        = Date.now();
  const created    = new Date(createdAt).getTime();
  const ageMs      = now - created;
  const ageMinutes = Math.floor(ageMs / 60_000);

  // For SLA breach: measure elapsed time from creation.
  // For closed/resolved tickets, use resolvedAt as the end point (so a ticket
  // resolved within SLA doesn't get wrongly marked as breached later).
  const elapsedEndpoint = resolvedAt ? new Date(resolvedAt).getTime() : now;
  const elapsed         = elapsedEndpoint - created;
  const slaLimit        = SLA_MS[priority] ?? SLA_MS.medium;
  const slaBreached     = elapsed > slaLimit;

  return { ageMinutes, slaBreached };
}

/**
 * Validate a status transition.
 *
 * @param {string} currentStatus - the ticket's current status
 * @param {string} nextStatus    - the requested new status
 *
 * @returns {string|null} - null if valid; error message string if invalid
 */
function validateTransition(currentStatus, nextStatus) {
  const allowed = TRANSITIONS[currentStatus] ?? [];

  if (!allowed.includes(nextStatus)) {
    return (
      `Invalid status transition: "${currentStatus}" → "${nextStatus}". ` +
      `Allowed next statuses: [${allowed.join(', ') || 'none'}].`
    );
  }

  return null; // valid
}

module.exports = { SLA_MS, TRANSITIONS, computeDerivedFields, validateTransition };
