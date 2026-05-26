import React, { useState } from 'react';
import { PRIORITIES, STATUSES } from '../utils/helpers';
import './FilterBar.css';

export default function FilterBar({ filters, onApply, onOpenCreate }) {
  const [local, setLocal] = useState(filters);

  function handleChange(e) {
    const { name, type, checked, value } = e.target;
    setLocal((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onApply(local);
  }

  function handleReset() {
    const empty = { status: '', priority: '', breached: false };
    setLocal(empty);
    onApply(empty);
  }

  return (
    <div className="filterbar" role="search" aria-label="Ticket filters">
      <form className="filterbar__form" onSubmit={handleSubmit} id="filter-form">
        <select
          name="status"
          id="filter-status"
          value={local.status}
          onChange={handleChange}
          className="filterbar__select"
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
            </option>
          ))}
        </select>

        <select
          name="priority"
          id="filter-priority"
          value={local.priority}
          onChange={handleChange}
          className="filterbar__select"
          aria-label="Filter by priority"
        >
          <option value="">All Priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>

        <label className="filterbar__check" htmlFor="filter-breached">
          <input
            type="checkbox"
            id="filter-breached"
            name="breached"
            checked={local.breached}
            onChange={handleChange}
          />
          <span>SLA Breached only</span>
        </label>

        <button type="submit" className="filterbar__btn filterbar__btn--apply" id="apply-filters-btn">
          Apply
        </button>
        <button type="button" className="filterbar__btn filterbar__btn--reset" onClick={handleReset} id="reset-filters-btn">
          Reset
        </button>
      </form>

      <button
        type="button"
        className="filterbar__btn filterbar__btn--create"
        onClick={onOpenCreate}
        id="create-ticket-btn"
      >
        + New Ticket
      </button>
    </div>
  );
}
