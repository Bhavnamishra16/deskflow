import React from 'react';
import './AppShell.css';

/** Top navigation bar — branding + keyboard hint */
export default function AppShell() {
  return (
    <header className="shell" role="banner">
      <div className="shell__inner">
        <div className="shell__brand">
          <div className="shell__logo-wrap" aria-hidden="true">
            <span className="shell__logo-mark">D</span>
          </div>
          <div className="shell__title-wrap">
            <span className="shell__title">DeskFlow</span>
            <span className="shell__sub">ticket board</span>
          </div>
        </div>

        <div className="shell__right">
          <kbd className="shell__hint" title="Press N to open a new ticket">N</kbd>
          <span className="shell__hint-label">new ticket</span>
          <div className="shell__pulse-wrap" aria-label="Connected">
            <span className="shell__pulse" aria-hidden="true" />
            <span className="shell__pulse-label">live</span>
          </div>
        </div>
      </div>
    </header>
  );
}
