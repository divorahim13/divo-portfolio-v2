import React from 'react';
import { PROFILE } from '../data/projects';
import type { I18nStrings } from '../data/i18n';

interface HeaderProps {
  t: I18nStrings;
  viewMode: 'featured' | 'full';
  hidden?: boolean;
  compact?: boolean;
  onSetViewMode: (mode: 'featured' | 'full') => void;
  onScrollTo: (id: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  t,
  viewMode,
  hidden = false,
  compact = false,
  onSetViewMode,
  onScrollTo,
}) => {
  return (
    <header className={`bar${hidden ? ' is-hidden' : ''}${compact ? ' is-compact' : ''}`}>
      <a
        href="#top"
        className="brand"
        tabIndex={hidden || compact ? -1 : 0}
        onClick={(e) => {
          e.preventDefault();
          onScrollTo('top');
        }}
      >
        <span className="brand__first">{PROFILE.firstName}</span>
        <span className="brand__last">{PROFILE.lastName}</span>
        <span className="pt--stop" aria-hidden="true" />
      </a>

      <nav className="bar__nav" aria-label="Primary navigation">
        <a
          href="#work"
          tabIndex={hidden || compact ? -1 : 0}
          onClick={(e) => {
            e.preventDefault();
            onScrollTo('work');
          }}
        >
          {t.navWork}
        </a>
        <a
          href="#about"
          tabIndex={hidden || compact ? -1 : 0}
          onClick={(e) => {
            e.preventDefault();
            onScrollTo('about');
          }}
        >
          {t.navAbout}
        </a>
        <a
          href="#contact"
          tabIndex={hidden || compact ? -1 : 0}
          onClick={(e) => {
            e.preventDefault();
            onScrollTo('contact');
          }}
        >
          {t.navContact}
        </a>
      </nav>

      <div className="view" role="group" aria-label="Portfolio view mode">
        <button
          type="button"
          className={`view__btn${viewMode === 'featured' ? ' is-active' : ''}`}
          onClick={() => onSetViewMode('featured')}
        >
          <span>{t.modeFeatured}</span>
          <span className="view__dot" aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`view__btn${viewMode === 'full' ? ' is-active' : ''}`}
          onClick={() => onSetViewMode('full')}
        >
          <span>{t.modeFull}</span>
          <span className="view__dot" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
};
