import React from 'react';
import './StatsStrip.css';

const STAT_ITEMS = [
  { key: 'total',        label: 'Total',       icon: '📋' },
  { key: 'open',         label: 'Open',        icon: '🔵', statusKey: true },
  { key: 'in_progress',  label: 'In Progress', icon: '🟣', statusKey: true },
  { key: 'resolved',     label: 'Resolved',    icon: '🟢', statusKey: true },
  { key: 'closed',       label: 'Closed',      icon: '⚫', statusKey: true },
  { key: 'breachedCount',label: 'SLA Breached',icon: '🚨' },
];

export default function StatsStrip({ stats, loading }) {
  function getValue(item) {
    if (!stats) return '—';
    if (item.key === 'total') return stats.total ?? 0;
    if (item.key === 'breachedCount') return stats.breachedCount ?? 0;
    if (item.statusKey) return stats.byStatus?.[item.key] ?? 0;
    return '—';
  }

  return (
    <div className="stats-strip" role="region" aria-label="Ticket statistics">
      {STAT_ITEMS.map((item) => (
        <div
          key={item.key}
          className={`stats-strip__item${item.key === 'breachedCount' ? ' stats-strip__item--danger' : ''}`}
        >
          <span className="stats-strip__icon" aria-hidden="true">{item.icon}</span>
          <div className="stats-strip__body">
            <span className="stats-strip__value">
              {loading ? <span className="spinner" aria-label="Loading" /> : getValue(item)}
            </span>
            <span className="stats-strip__label">{item.label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
