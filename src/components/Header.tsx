import React, { useEffect, useState } from 'react';
import { PROFILE } from '../data/projects';
import type { I18nStrings } from '../data/i18n';
import { soundEngine } from '../utils/audio';

export type NavSection = 'top' | 'work' | 'about' | 'contact';

interface HeaderProps {
  t: I18nStrings;
  viewMode: 'featured' | 'full';
  activeSection?: NavSection;
  hidden?: boolean;
  compact?: boolean;
  onSetViewMode: (mode: 'featured' | 'full') => void;
  onScrollTo: (id: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  t,
  viewMode,
  activeSection = 'top',
  hidden = false,
  compact = false,
  onSetViewMode,
  onScrollTo,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (hidden) setMobileMenuOpen(false);
  }, [hidden]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleNavClick = (id: NavSection) => {
    setMobileMenuOpen(false);
    onScrollTo(id);
  };

  return (
    <header className={`bar${hidden ? ' is-hidden' : ''}${compact ? ' is-compact' : ''}`}>
      <a
        href="#top"
        className="brand"
        tabIndex={hidden ? -1 : 0}
        onClick={(e) => {
          e.preventDefault();
          handleNavClick('top');
        }}
      >
        <span className="brand__first">{PROFILE.firstName}</span>
        <span className="brand__last">{PROFILE.lastName}</span>
        <span className="pt--stop" aria-hidden="true" />
      </a>

      <nav className="bar__nav" aria-label="Primary navigation">
        <a
          href="#work"
          className={activeSection === 'work' ? 'is-active' : undefined}
          aria-current={activeSection === 'work' ? 'location' : undefined}
          tabIndex={hidden ? -1 : 0}
          onMouseEnter={() => soundEngine.playTick(640)}
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('work');
          }}
        >
          {t.navWork}
        </a>
        <a
          href="#about"
          className={activeSection === 'about' ? 'is-active' : undefined}
          aria-current={activeSection === 'about' ? 'location' : undefined}
          tabIndex={hidden ? -1 : 0}
          onMouseEnter={() => soundEngine.playTick(640)}
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('about');
          }}
        >
          {t.navAbout}
        </a>
        <a
          href="#contact"
          className={activeSection === 'contact' ? 'is-active' : undefined}
          aria-current={activeSection === 'contact' ? 'location' : undefined}
          tabIndex={hidden ? -1 : 0}
          onMouseEnter={() => soundEngine.playTick(640)}
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('contact');
          }}
        >
          {t.navContact}
        </a>
      </nav>

      <div className="bar__right">
        <div className="view" role="group" aria-label="Portfolio view mode">
          <button
            type="button"
            className={`view__btn${viewMode === 'featured' ? ' is-active' : ''}`}
            tabIndex={hidden ? -1 : 0}
            onClick={() => {
              setMobileMenuOpen(false);
              onSetViewMode('featured');
            }}
          >
            <span>{t.modeFeatured}</span>
            <span className="view__dot" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`view__btn${viewMode === 'full' ? ' is-active' : ''}`}
            tabIndex={hidden ? -1 : 0}
            onClick={() => {
              setMobileMenuOpen(false);
              onSetViewMode('full');
            }}
          >
            <span>{t.modeFull}</span>
            <span className="view__dot" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          className={`bar__menu-btn${mobileMenuOpen ? ' is-open' : ''}`}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-drawer"
          tabIndex={hidden ? -1 : 0}
          onClick={() => setMobileMenuOpen((v) => !v)}
        >
          <span />
          <span />
        </button>
      </div>

      {mobileMenuOpen && !hidden && (
        <nav id="mobile-nav-drawer" className="bar__mobile-nav" aria-label="Mobile navigation">
          {(['work', 'about', 'contact'] as const).map((sec) => {
            const label = sec === 'work' ? t.navWork : sec === 'about' ? t.navAbout : t.navContact;
            return (
              <button
                key={sec}
                type="button"
                className={`bar__mobile-link${activeSection === sec ? ' is-active' : ''}`}
                aria-current={activeSection === sec ? 'location' : undefined}
                onClick={() => handleNavClick(sec)}
              >
                <span>{label}</span>
                {activeSection === sec && <span className="view__dot is-on" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
};
