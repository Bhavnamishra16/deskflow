import React, { useState } from 'react';
import { formatAge, formatStatus, priorityColor, statusColor, getAllowedTransitions } from '../utils/helpers';
import './TicketCard.css';

export default function TicketCard({ ticket, onUpdate, onDelete }) {
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState('');

  const allowedTransitions = getAllowedTransitions(ticket.status);

  async function handleTransition(nextStatus) {
    setUpdating(true);
    setActionError('');
    try {
      await onUpdate(ticket._id, { status: nextStatus });
    } catch (err) {
      setActionError(err.message || 'Update failed');
    } finally {
      setUpdating(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete ticket "${ticket.subject}"?`)) return;
    setDeleting(true);
    try {
      await onDelete(ticket._id);
    } catch (err) {
      setActionError(err.message || 'Delete failed');
      setDeleting(false);
    }
  }

  return (
    <article
      className={`ticket-card fade-in${ticket.__optimistic ? ' ticket-card--optimistic' : ''}${ticket.slaBreached ? ' ticket-card--breached' : ''}`}
      aria-label={`Ticket: ${ticket.subject}`}
    >
      {/* SLA breach banner */}
      {ticket.slaBreached && (
        <div className="ticket-card__breach-banner" role="alert" aria-live="polite">
          🚨 SLA Breached
        </div>
      )}

      <div className="ticket-card__header">
        <span
          className="ticket-card__priority"
          style={{ color: priorityColor(ticket.priority), borderColor: priorityColor(ticket.priority) }}
          title={`Priority: ${ticket.priority}`}
        >
          {ticket.priority.toUpperCase()}
        </span>
        <span className="ticket-card__age" title="Time since creation">
          ⏱ {formatAge(ticket.ageMinutes ?? 0)}
        </span>
      </div>

      <h3 className="ticket-card__subject" title={ticket.subject}>{ticket.subject}</h3>

      <p className="ticket-card__email" title={ticket.customerEmail}>
        ✉ {ticket.customerEmail}
      </p>

      <div
        className="ticket-card__status"
        style={{ color: statusColor(ticket.status), borderColor: statusColor(ticket.status) }}
      >
        {formatStatus(ticket.status)}
      </div>

      {actionError && (
        <div className="ticket-card__error" role="alert">{actionError}</div>
      )}

      {/* Transition buttons */}
      {allowedTransitions.length > 0 && (
        <div className="ticket-card__actions">
          {allowedTransitions.map((next) => (
            <button
              key={next}
              className="ticket-card__action-btn"
              onClick={() => handleTransition(next)}
              disabled={updating || deleting || ticket.__optimistic}
              id={`transition-${ticket._id}-${next}`}
              title={`Move to ${formatStatus(next)}`}
            >
              {updating ? <span className="spinner" /> : `→ ${formatStatus(next)}`}
            </button>
          ))}
        </div>
      )}

      {/* Delete */}
      <button
        className="ticket-card__delete-btn"
        onClick={handleDelete}
        disabled={deleting || ticket.__optimistic}
        id={`delete-${ticket._id}`}
        aria-label={`Delete ticket: ${ticket.subject}`}
        title="Delete ticket"
      >
        {deleting ? <span className="spinner" /> : '🗑'}
      </button>
    </article>
  );
}
