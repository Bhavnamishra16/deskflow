import React, { useState } from 'react';
import { TICKET_STATUSES, TICKET_PRIORITIES, labelForStatus, labelForPriority } from '../utils/helpers';
import './CommandBar.css';

/**
 * CommandBar — filter controls + "New Ticket" trigger.
 * Renamed from FilterBar; layout now groups filters left, action right.
 * Keyboard shortcut: pressing N from App.jsx opens the sheet directly.
 */
export default function CommandBar({ activeFilters, onApplyFilters, onNewTicket }) {
  const [draft, setDraft] = useState(activeFilters);

  function handleFieldChange(e) {
    const { name, type, checked, value } = e.target;
    const nextVal = type === 'checkbox' ? checked : value;
    setDraft((prev) => ({ ...prev, [name]: nextVal }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onApplyFilters(draft);
  }

  function handleClear() {
    const cleared = { status: '', priority: '', breached: false };
    setDraft(cleared);
    onApplyFilters(cleared);
  }

  const isDirty =
    draft.status !== '' ||
    draft.priority !== '' ||
    draft.breached !== false;

  return (
    <div className="cmdbar">
      <form
        id="cmdbar-form"
        className="cmdbar__filters"
        onSubmit={handleSubmit}
        aria-label="Filter tickets"
      >
        {/* Status filter */}
        <div className="cmdbar__field">
          <label htmlFor="cmd-status" className="cmdbar__field-label">Status</label>
          <select
            id="cmd-status"
            name="status"
            value={draft.status}
            onChange={handleFieldChange}
            className="cmdbar__select"
          >
            <option value="">All</option>
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>{labelForStatus(s)}</option>
            ))}
          </select>
        </div>

        {/* Priority filter */}
        <div className="cmdbar__field">
          <label htmlFor="cmd-priority" className="cmdbar__field-label">Priority</label>
          <select
            id="cmd-priority"
            name="priority"
            value={draft.priority}
            onChange={handleFieldChange}
            className="cmdbar__select"
          >
            <option value="">All</option>
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>{labelForPriority(p)}</option>
            ))}
          </select>
        </div>

        {/* SLA breach toggle */}
        <label className="cmdbar__toggle" htmlFor="cmd-breached">
          <input
            type="checkbox"
            id="cmd-breached"
            name="breached"
            checked={draft.breached}
            onChange={handleFieldChange}
          />
          <span className="cmdbar__toggle-track" aria-hidden="true" />
          <span className="cmdbar__toggle-label">SLA breached</span>
        </label>

        <div className="cmdbar__actions">
          <button
            type="submit"
            id="cmdbar-apply"
            className="cmdbar__btn cmdbar__btn--apply"
          >
            Filter
          </button>
          {isDirty && (
            <button
              type="button"
              id="cmdbar-clear"
              className="cmdbar__btn cmdbar__btn--clear"
              onClick={handleClear}
            >
              Clear
            </button>
          )}
        </div>
      </form>

      <button
        type="button"
        id="cmdbar-new"
        className="cmdbar__new"
        onClick={onNewTicket}
        aria-label="Create new ticket (keyboard shortcut: N)"
      >
        <span className="cmdbar__new-plus" aria-hidden="true">+</span>
        <span>New Ticket</span>
        <kbd className="cmdbar__new-kbd" aria-hidden="true">N</kbd>
      </button>
    </div>
  );
}
