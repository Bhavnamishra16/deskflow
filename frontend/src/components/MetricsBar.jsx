import React from 'react';
import './MetricsBar.css';

/**
 * MetricsBar — a horizontal strip of 6 stat tiles.
 * Replaces the old StatsStrip with warmer styling + amber highlight on breach.
 */

const TILES = [
  { id: 'total',        label: 'All Tickets',  emoji: '📋', kind: 'neutral' },
  { id: 'open',         label: 'Open',         emoji: '○',  kind: 'open',  isStatus: true },
  { id: 'in_progress',  label: 'In Progress',  emoji: '◐',  kind: 'prog',  isStatus: true },
  { id: 'resolved',     label: 'Resolved',     emoji: '●',  kind: 'done',  isStatus: true },
  { id: 'closed',       label: 'Closed',       emoji: '×',  kind: 'shut',  isStatus: true },
  { id: 'breachedCount',label: 'SLA Breached', emoji: '🔥', kind: 'fire'  },
];

function tileValue(tile, stats) {
  if (!stats) return null;
  if (tile.id === 'total')         return stats.total        ?? 0;
  if (tile.id === 'breachedCount') return stats.breachedCount ?? 0;
  if (tile.isStatus)               return stats.byStatus?.[tile.id] ?? 0;
  return 0;
}

export default function MetricsBar({ stats, isLoading }) {
  return (
    <section className="metrics" role="region" aria-label="Ticket metrics">
      {TILES.map((tile) => {
        const val = tileValue(tile, stats);
        return (
          <div key={tile.id} className={`metrics__tile metrics__tile--${tile.kind}`}>
            <span className="metrics__emoji" aria-hidden="true">{tile.emoji}</span>
            <div className="metrics__body">
              <span className="metrics__count" aria-live="polite">
                {isLoading
                  ? <span className="spin" aria-label="Loading" />
                  : val ?? '—'
                }
              </span>
              <span className="metrics__label">{tile.label}</span>
            </div>
          </div>
        );
      })}
    </section>
  );
}
