import React from 'react';
import './ToastRack.css';

const ICONS = { ok: '✓', bad: '✕', warn: '⚠', info: 'ℹ' };

export default function ToastRack({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="rack" role="region" aria-label="Notifications" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`rack__toast rack__toast--${t.kind} anim-right`}>
          <span className="rack__icon" aria-hidden="true">{ICONS[t.kind]}</span>
          <span className="rack__msg">{t.message}</span>
          <button
            className="rack__close"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
