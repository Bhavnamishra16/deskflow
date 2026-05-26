import React from 'react';
import './Header.css';

export default function Header() {
  return (
    <header className="header" role="banner">
      <div className="header__inner">
        <div className="header__brand">
          <span className="header__logo" aria-hidden="true">🎫</span>
          <span className="header__name">DeskFlow</span>
          <span className="header__tagline">Helpdesk</span>
        </div>
        <div className="header__meta">
          <span className="header__dot" aria-hidden="true" />
          <span className="header__live">Live</span>
        </div>
      </div>
    </header>
  );
}
