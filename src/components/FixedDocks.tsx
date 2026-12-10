import React, { useEffect, useRef } from 'react';
import type { I18nStrings, Lang } from '../data/i18n';
import { soundEngine } from '../utils/audio';

interface FixedDocksProps {
  t: I18nStrings;
  lang: Lang;
  soundOn: boolean;
  soundBlocked?: boolean;
  hideDock?: boolean;
  hideFab?: boolean;
  hideSideTab?: boolean;
  atContact?: boolean;
  onSetLang: (lang: Lang) => void;
  onToggleSound: () => void;
  onOpenContact: () => void;
  onScrollToContact: () => void;
  onScrollToTop?: () => void;
}

export const FixedDocks: React.FC<FixedDocksProps> = ({
  t,
  lang,
  soundOn,
  soundBlocked = false,
  hideDock = false,
  hideFab = false,
  hideSideTab = false,
  atContact = false,
  onSetLang,
  onToggleSound,
  onOpenContact,
  onScrollToContact,
  onScrollToTop,
}) => {
  const eqCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = eqCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const draw = () => {
      const w = 48;
      const h = 32;
      if (canvas.width !== w) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      const levels = soundEngine.getWaveLevels(6);
      const barW = 3;
      const gap = 4.5;
      levels.forEach((lv, i) => {
        const bh = Math.max(4, lv * 22);
        const x = 4 + i * (barW + gap);
        const y = (h - bh) * 0.5;
        ctx.fillStyle = soundOn ? '#fb5e28' : '#6c727e';
        ctx.fillRect(x, y, barW, bh);
      });
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [soundOn]);

  return (
    <>
      <aside className={`dock${hideDock ? ' is-hidden' : ''}`} aria-label="Language and audio controls">
        <div className="dock__langs" role="group" aria-label="Language">
          {(['en', 'id', 'de'] as Lang[]).map((code) => (
            <button
              key={code}
              type="button"
              className={`dock__lang${lang === code ? ' is-active' : ''}`}
              onClick={() => onSetLang(code)}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>

        <span className="dock__sep" aria-hidden="true" />

        <button
          type="button"
          className={`dock__sound${soundBlocked ? ' is-blocked' : ''}`}
          onClick={onToggleSound}
          aria-pressed={soundOn && !soundBlocked}
          aria-label={soundBlocked ? t.gateAudioHint : soundOn ? t.soundOn : t.soundOff}
        >
          <canvas ref={eqCanvasRef} className="dock__eq" aria-hidden="true" />
          <span className="dock__sound-label">{soundOn ? t.soundOn : t.soundOff}</span>
        </button>
      </aside>

      <aside className={`fab-cta${hideFab ? ' is-hidden' : ''}`}>
        <button
          type="button"
          className="btn-orange"
          tabIndex={hideFab ? -1 : 0}
          onClick={onOpenContact}
          data-cursor="Open"
        >
          <span className="btn-orange__dot" aria-hidden="true" />
          <span className="roll">
            <span className="roll__inner">
              <span>{t.writeCta}</span>
              <span>{t.writeRoll}</span>
            </span>
          </span>
        </button>
      </aside>

      <button
        type="button"
        className={`side-tab${hideSideTab ? ' is-hidden' : ''}`}
        tabIndex={hideSideTab ? -1 : 0}
        aria-hidden={hideSideTab}
        onClick={atContact && onScrollToTop ? onScrollToTop : onScrollToContact}
        aria-label={atContact ? 'Back to top' : 'Jump to contact section'}
        data-cursor="Open"
      >
        <span className="side-tab__mark">
          D<span>.</span>
        </span>
        <span className="side-tab__vert">{atContact ? '↑ TOP' : '2026 · Folio'}</span>
      </button>
    </>
  );
};
