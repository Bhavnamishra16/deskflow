/**
 * src/utils/helpers.js
 *
 * Shared constants + pure utility functions.
 * No imports, no side-effects — easy to unit-test.
 */

export const TICKET_STATUSES   = ['open', 'in_progress', 'resolved', 'closed'];
export const TICKET_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

/**
 * Which statuses a ticket can legally transition to from a given current status.
 * Mirrors the backend TRANSITIONS map exactly so the UI never shows illegal buttons.
 */
const NEXT_STATUSES = {
  open:        ['in_progress'],
  in_progress: ['open', 'resolved'],
  resolved:    ['in_progress', 'closed'],
  closed:      ['resolved'],
};

export function getAllowedMoves(currentStatus) {
  return NEXT_STATUSES[currentStatus] ?? [];
}

/**
 * Converts raw minutes into a human-readable duration string.
 * e.g.  45 → "45m"   |  130 → "2h 10m"  |  1500 → "1d 1h"
 */
export function humanDuration(totalMinutes) {
  if (totalMinutes < 1)  return '< 1m';
  if (totalMinutes < 60) return `${totalMinutes}m`;

  const hours   = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours < 24) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }

  const days         = Math.floor(hours / 24);
  const remainHours  = hours % 24;
  return remainHours > 0 ? `${days}d ${remainHours}h` : `${days}d`;
}

/**
 * Title-cases a status slug.
 * e.g. "in_progress" → "In Progress"
 */
export function labelForStatus(slug) {
  return slug.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Title-cases a priority slug.
 * e.g. "urgent" → "Urgent"
 */
export function labelForPriority(slug) {
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

/** CSS variable reference for a given priority level */
export function priorityVar(p) {
  const map = {
    urgent: 'var(--dsk-p-urgent)',
    high:   'var(--dsk-p-high)',
    medium: 'var(--dsk-p-medium)',
    low:    'var(--dsk-p-low)',
  };
  return map[p] ?? 'var(--dsk-ink-3)';
}

/** CSS variable reference for a given status */
export function statusVar(s) {
  const map = {
    open:        'var(--dsk-s-open)',
    in_progress: 'var(--dsk-s-in-progress)',
    resolved:    'var(--dsk-s-resolved)',
    closed:      'var(--dsk-s-closed)',
  };
  return map[s] ?? 'var(--dsk-ink-3)';
}

/**
 * Generates a short human-readable ticket reference from a MongoDB ObjectId.
 * e.g. "6655a1b2c3d4e5f678901234" → "#678901"
 */
export function ticketRef(id) {
  if (!id || id.startsWith('temp_')) return '#------';
  return `#${String(id).slice(-6).toUpperCase()}`;
}
