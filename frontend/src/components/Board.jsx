import React from 'react';
import TicketCard from './TicketCard';
import { formatStatus, statusColor } from '../utils/helpers';
import './Board.css';

const COLUMNS = ['open', 'in_progress', 'resolved', 'closed'];

export default function Board({ tickets, loading, error, onUpdate, onDelete }) {
  if (loading) {
    return (
      <div className="board__loading" aria-live="polite">
        <span className="spinner spinner--lg" aria-label="Loading tickets" />
        <p>Loading tickets…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="board__error" role="alert">
        <span aria-hidden="true">⚠️</span>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="board" role="main">
      {COLUMNS.map((colStatus) => {
        const colTickets = tickets.filter((t) => t.status === colStatus);
        return (
          <section
            key={colStatus}
            className="board__column"
            aria-label={`${formatStatus(colStatus)} column`}
          >
            <div
              className="board__col-header"
              style={{ borderBottomColor: statusColor(colStatus) }}
            >
              <h2
                className="board__col-title"
                style={{ color: statusColor(colStatus) }}
              >
                {formatStatus(colStatus)}
              </h2>
              <span className="board__col-count">{colTickets.length}</span>
            </div>

            <div className="board__col-body">
              {colTickets.length === 0 ? (
                <div className="board__empty">
                  <span aria-hidden="true">📭</span>
                  <p>No tickets</p>
                </div>
              ) : (
                colTickets.map((ticket) => (
                  <TicketCard
                    key={ticket._id}
                    ticket={ticket}
                    onUpdate={onUpdate}
                    onDelete={onDelete}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
