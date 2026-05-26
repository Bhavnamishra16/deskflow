import React, { useState } from 'react';
import FlowCard from './FlowCard';
import { labelForStatus, statusVar, getAllowedMoves } from '../utils/helpers';
import './KanbanBoard.css';

/**
 * KanbanBoard — four-column board with HTML5 native drag-and-drop.
 * Renamed from Board. Drop targets highlight when a dragged card hovers over them.
 * On drop, validates the transition client-side (shows toast on invalid).
 */

const COLUMNS = ['open', 'in_progress', 'resolved', 'closed'];

export default function KanbanBoard({ tickets, isLoading, fetchError, onMove, onRemove, onDropError }) {
  const [dragOverCol, setDragOverCol] = useState(null);
  const [draggingId,  setDraggingId]  = useState(null);

  // ── Drag handlers ──────────────────────────────────────────────────────────
  function handleDragStart(ticketId) {
    setDraggingId(ticketId);
  }

  function handleDragOver(e, colStatus) {
    e.preventDefault(); // required to allow drop
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== colStatus) setDragOverCol(colStatus);
  }

  function handleDragLeave(e) {
    // Only clear if leaving the column itself (not entering a child)
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverCol(null);
    }
  }

  async function handleDrop(e, targetStatus) {
    e.preventDefault();
    setDragOverCol(null);
    setDraggingId(null);

    const ticketId = e.dataTransfer.getData('ticketId');
    if (!ticketId) return;

    const ticket = tickets.find((t) => t._id === ticketId);
    if (!ticket) return;
    if (ticket.status === targetStatus) return; // same column — no-op

    // Client-side transition guard (mirrors backend rules)
    const allowed = getAllowedMoves(ticket.status);
    if (!allowed.includes(targetStatus)) {
      onDropError(
        `Can't move from "${labelForStatus(ticket.status)}" → "${labelForStatus(targetStatus)}"`,
      );
      return;
    }

    try {
      await onMove(ticketId, { status: targetStatus });
    } catch (err) {
      onDropError(err.message || 'Move failed');
    }
  }

  // ── Loading / error states ─────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="kboard__state" aria-live="polite">
        <span className="spin spin--lg" aria-label="Loading tickets" />
        <p className="kboard__state-msg">Fetching tickets…</p>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="kboard__state kboard__state--error" role="alert">
        <span aria-hidden="true" className="kboard__state-icon">⚠</span>
        <p className="kboard__state-msg">{fetchError}</p>
      </div>
    );
  }

  // ── Main board ─────────────────────────────────────────────────────────────
  return (
    <div className="kboard" role="main" aria-label="Ticket board">
      {COLUMNS.map((colStatus) => {
        const colTickets = tickets.filter((t) => t.status === colStatus);
        const isActive   = dragOverCol === colStatus;

        return (
          <section
            key={colStatus}
            className={`kboard__col${isActive ? ' dsk-drop-active' : ''}`}
            onDragOver={(e) => handleDragOver(e, colStatus)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, colStatus)}
            aria-label={`${labelForStatus(colStatus)} column, ${colTickets.length} ticket${colTickets.length !== 1 ? 's' : ''}`}
          >
            {/* Column header */}
            <div
              className="kboard__col-head"
              style={{ '--col-color': statusVar(colStatus) }}
            >
              <div className="kboard__col-name-row">
                <span className="kboard__col-dot" aria-hidden="true" />
                <h2 className="kboard__col-name">{labelForStatus(colStatus)}</h2>
              </div>
              <span className="kboard__col-count" aria-label={`${colTickets.length} tickets`}>
                {colTickets.length}
              </span>
            </div>

            {/* Ticket cards */}
            <div className="kboard__col-body">
              {colTickets.length === 0 ? (
                <div className="kboard__empty" aria-label="No tickets in this column">
                  <span className="kboard__empty-icon" aria-hidden="true">·</span>
                  <span>empty</span>
                </div>
              ) : (
                colTickets.map((ticket) => (
                  <FlowCard
                    key={ticket._id}
                    ticket={ticket}
                    onMove={onMove}
                    onRemove={onRemove}
                    isDragging={draggingId === ticket._id}
                    onDragStart={() => handleDragStart(ticket._id)}
                  />
                ))
              )}

              {/* Drop zone hint — only shows when dragging over this column */}
              {isActive && (
                <div className="kboard__drop-hint" aria-hidden="true">
                  Drop here
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
