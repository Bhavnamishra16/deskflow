import React, { useState } from 'react';
import {
  humanDuration,
  labelForStatus,
  priorityVar,
  statusVar,
  getAllowedMoves,
  ticketRef,
} from '../utils/helpers';
import './FlowCard.css';

/**
 * FlowCard — a single ticket card in the kanban board.
 * Renamed from TicketCard.
 *
 * Custom touches:
 *   - Short ticket reference ID shown in monospace (e.g. #A1B2C3)
 *   - Urgent tickets have an animated left border pulse
 *   - Age colour shifts from neutral → amber → red as time passes
 *   - Draggable for cross-column DnD
 */
export default function FlowCard({ ticket, onMove, onRemove, isDragging }) {
  const [busy, setBusy]         = useState(false);
  const [removing, setRemoving] = useState(false);
  const [cardError, setCardError] = useState('');

  const allowedMoves = getAllowedMoves(ticket.status);

  /* Compute age colour: > 80% of SLA → amber, breached → red */
  function ageColorClass() {
    if (ticket.slaBreached)  return 'flow__age--red';
    if (ticket.ageMinutes > 0 && ticket.priority === 'urgent' && ticket.ageMinutes > 30) return 'flow__age--amber';
    return '';
  }

  async function handleMove(nextStatus) {
    if (busy) return;
    setBusy(true);
    setCardError('');
    try {
      await onMove(ticket._id, { status: nextStatus });
    } catch (err) {
      setCardError(err.message || 'Could not update ticket');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    if (!window.confirm(`Remove ticket ${ticketRef(ticket._id)}?`)) return;
    setRemoving(true);
    try {
      await onRemove(ticket._id);
    } catch (err) {
      setCardError(err.message || 'Could not delete ticket');
      setRemoving(false);
    }
  }

  return (
    <article
      className={[
        'flow',
        ticket.__optimistic   ? 'flow--saving'   : '',
        ticket.slaBreached    ? 'flow--breached'  : '',
        ticket.priority === 'urgent' ? 'flow--urgent' : '',
        isDragging            ? 'flow--dragging'  : '',
      ].filter(Boolean).join(' ')}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('ticketId', ticket._id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      aria-label={`Ticket ${ticketRef(ticket._id)}: ${ticket.subject}`}
    >
      {/* SLA breach banner */}
      {ticket.slaBreached && (
        <div className="flow__breach" role="alert">
          🔥 SLA breached
        </div>
      )}

      {/* Header row: ref + age */}
      <div className="flow__head">
        <span className="flow__ref">{ticketRef(ticket._id)}</span>
        <span className={`flow__age ${ageColorClass()}`}>
          ⏱ {humanDuration(ticket.ageMinutes ?? 0)}
        </span>
      </div>

      {/* Priority badge */}
      <div
        className="flow__priority"
        style={{ '--p-color': priorityVar(ticket.priority) }}
      >
        <span className="flow__priority-dot" aria-hidden="true" />
        {ticket.priority.toUpperCase()}
      </div>

      {/* Subject */}
      <h3 className="flow__subject">{ticket.subject}</h3>

      {/* Email */}
      <p className="flow__email" title={ticket.customerEmail}>
        {ticket.customerEmail}
      </p>

      {/* Status chip */}
      <div
        className="flow__status"
        style={{ '--s-color': statusVar(ticket.status) }}
      >
        {labelForStatus(ticket.status)}
      </div>

      {/* Inline error */}
      {cardError && (
        <p className="flow__error" role="alert">{cardError}</p>
      )}

      {/* Transition buttons */}
      {allowedMoves.length > 0 && (
        <div className="flow__moves">
          {allowedMoves.map((next) => (
            <button
              key={next}
              className="flow__move-btn"
              onClick={() => handleMove(next)}
              disabled={busy || removing || ticket.__optimistic}
              id={`move-${ticket._id}-${next}`}
            >
              {busy
                ? <span className="spin" aria-hidden="true" />
                : `→ ${labelForStatus(next)}`
              }
            </button>
          ))}
        </div>
      )}

      {/* Delete */}
      <button
        className="flow__remove"
        onClick={handleRemove}
        disabled={removing || ticket.__optimistic}
        id={`remove-${ticket._id}`}
        aria-label={`Delete ticket ${ticketRef(ticket._id)}`}
      >
        {removing ? <span className="spin" aria-hidden="true" /> : '✕'}
      </button>
    </article>
  );
}
