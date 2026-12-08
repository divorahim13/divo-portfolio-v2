import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import type { ProjectItem } from '../data/projects';
import { scrambleText } from '../utils/scramble';

interface FullArchiveProps {
  t: I18nStrings;
  items: ProjectItem[];
  onOpenProject: (item: ProjectItem) => void;
  onTick?: () => void;
}

export const FullArchive: React.FC<FullArchiveProps> = ({ t, items, onOpenProject, onTick }) => {
  const rightItems = useMemo(() => items.filter((i) => i.arcSide === 'right'), [items]);
  const leftItems = useMemo(() => items.filter((i) => i.arcSide === 'left'), [items]);
  const [hovered, setHovered] = useState<ProjectItem | null>(rightItems[0] ?? items[0] ?? null);
  const [hoverAngle, setHoverAngle] = useState<number>(0);
  const [decodeProgress, setDecodeProgress] = useState(0);
  const ringCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      setDecodeProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const canvas = ringCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let curAngle = hoverAngle;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = canvas.clientWidth || 560;
      if (canvas.width !== Math.floor(size * dpr)) {
        canvas.width = Math.floor(size * dpr);
        canvas.height = Math.floor(size * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size * 0.5;
      const cy = size * 0.5;
      const rOuter = size * 0.47;
      const rInner = size * 0.44;

      let diff = hoverAngle - curAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      curAngle += diff * 0.16;

      const count = 144;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const dist = Math.abs(Math.atan2(Math.sin(a - curAngle), Math.cos(a - curAngle)));
        const active = dist < 0.06;
        const len = active ? 16 : i % 6 === 0 ? 10 : 5;
        ctx.strokeStyle = active ? '#fb5e28' : 'rgba(242, 242, 239, 0.22)';
        ctx.lineWidth = active ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
        ctx.lineTo(cx + Math.cos(a) * (rInner + len), cy + Math.sin(a) * (rInner + len));
        ctx.stroke();
      }

      // Outer faint guide circle
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [hoverAngle]);

  const handleHover = (item: ProjectItem, side: 'left' | 'right', idx: number, total: number) => {
    setHovered(item);
    const frac = (idx + 0.5) / Math.max(1, total);
    const span = Math.PI * 0.72;
    const ang = side === 'right' ? -span * 0.5 + frac * span : Math.PI + span * 0.5 - frac * span;
    setHoverAngle(ang);
    onTick?.();
  };

  return (
    <section id="top" className="archive" aria-label="Full archive">
      <div className="archive__stage">
        <canvas ref={ringCanvasRef} className="archive__ring-canvas" aria-hidden="true" />

        <div className="archive__list-left">
          <div className="archive__group-label">{t.fullLeftTitle}</div>
          {leftItems.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`archive__item${hovered?.id === item.id ? ' is-hovered' : ''}`}
              onMouseEnter={() => handleHover(item, 'left', idx, leftItems.length)}
              onClick={() => onOpenProject(item)}
              data-cursor="Inspect"
            >
              <span className="archive__item-meta">
                {item.status} · {item.year}
              </span>
              <span className="archive__item-title">{scrambleText(item.title, decodeProgress)}</span>
            </button>
          ))}
        </div>

        <div
          className="archive__preview"
          role="button"
          tabIndex={0}
          onClick={() => hovered && onOpenProject(hovered)}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && hovered) {
              e.preventDefault();
              onOpenProject(hovered);
            }
          }}
          data-cursor="Inspect"
        >
          {hovered && <img src={hovered.image} alt={hovered.title} />}
        </div>

        <div className="archive__list-right">
          <div className="archive__group-label">{t.fullRightTitle}</div>
          {rightItems.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`archive__item${hovered?.id === item.id ? ' is-hovered' : ''}`}
              onMouseEnter={() => handleHover(item, 'right', idx, rightItems.length)}
              onClick={() => onOpenProject(item)}
              data-cursor="Inspect"
            >
              <span className="archive__item-title">{scrambleText(item.title, decodeProgress)}</span>
              <span className="archive__item-meta">
                {item.status} · {item.year}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Clean List */}
      <div className="archive__mobile">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="archive__mobile-card"
            onClick={() => onOpenProject(item)}
          >
            <img src={item.image} alt={item.title} />
            <div>
              <div className="archive__item-title">{item.title}</div>
              <div className="archive__item-meta">
                {item.status} · {item.category} · {item.year}
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="archive__caption">
        <div className="archive__caption-main">{hovered ? `${hovered.title} — ${hovered.category}` : ''}</div>
        <div className="archive__caption-sub">{t.fullIntroSub}</div>
        <div className="archive__caption-note">{t.fullFootNote}</div>
      </div>
    </section>
  );
};
