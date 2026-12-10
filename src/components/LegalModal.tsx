import React, { useEffect } from 'react';
import type { Lang } from '../data/i18n';
import { LEGAL } from '../data/legal';

interface LegalModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
}

/** Overlay for Impressum + Datenschutz (DSGVO). ESC closes; backdrop click closes. */
export const LegalModal: React.FC<LegalModalProps> = ({ open, lang, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const content = LEGAL[lang];
  const blocks = [...content.impressum, ...content.datenschutz];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Impressum & Datenschutz"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(4, 6, 10, 0.82)',
        backdropFilter: 'blur(6px)',
        padding: '24px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(720px, 100%)',
          maxHeight: 'min(78vh, 900px)',
          overflowY: 'auto',
          background: 'rgba(10, 13, 19, 0.96)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: '10px',
          padding: '28px 30px',
          color: 'rgba(235, 240, 248, 0.92)',
          lineHeight: 1.65,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <span style={{ fontSize: 11, letterSpacing: '0.18em', opacity: 0.6 }}>LEGAL · DACH</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'none',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: '6px',
              color: 'inherit',
              padding: '4px 12px',
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            ESC ✕
          </button>
        </div>
        {blocks.map((block, bi) => (
          <section key={bi} style={{ marginBottom: 26 }}>
            <h2 style={{ fontSize: 15, letterSpacing: '0.08em', margin: '0 0 10px', color: '#ffb454' }}>
              {block.heading}
            </h2>
            {block.paragraphs.map((p, pi) => (
              <p key={pi} style={{ fontSize: 13, margin: '0 0 10px', opacity: 0.88 }}>
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
};