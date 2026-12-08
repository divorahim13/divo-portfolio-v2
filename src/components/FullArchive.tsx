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
  const [hoverAngle, setHoverAngle] = useState<number>(Math.asin(-0.88));
  const [decodeProgress, setDecodeProgress] = useState(0);
  const [stageDim, setStageDim] = useState({ w: 1120, h: 600 });
  const stageRef = useRef<HTMLDivElement | null>(null);
  const ringCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync hovered item translation when lang updates
  useEffect(() => {
    if (!hovered) return;
    const updated = items.find((i) => i.id === hovered.id);
    if (updated) setHovered(updated);
  }, [items, hovered]);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 850);
      setDecodeProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const updateDim = () => {
      const el = stageRef.current;
      if (!el) return;
      setStageDim({ w: el.clientWidth || 1120, h: el.clientHeight || 600 });
    };
    updateDim();
    window.addEventListener('resize', updateDim);
    return () => window.removeEventListener('resize', updateDim);
  }, []);

  const ringSize = Math.min(500, Math.max(320, Math.min(stageDim.w * 0.44, stageDim.h * 0.86)));
  const labelRadius = ringSize * 0.5 + 24;

  // Draw 144 radial ticks + 1 sharp orange needle pointing to active hovered item
  useEffect(() => {
    const canvas = ringCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let curAngle = hoverAngle;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = ringSize;
      if (canvas.width !== Math.floor(size * dpr)) {
        canvas.width = Math.floor(size * dpr);
        canvas.height = Math.floor(size * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size * 0.5;
      const cy = size * 0.5;
      const rOuter = size * 0.468;
      const rInner = size * 0.436;

      let diff = hoverAngle - curAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      curAngle += diff * 0.18;

      const count = 144;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const major = i % 6 === 0;
        const len = major ? 9 : 4.5;
        ctx.strokeStyle = major ? 'rgba(242, 242, 239, 0.32)' : 'rgba(242, 242, 239, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
        ctx.lineTo(cx + Math.cos(a) * (rInner + len), cy + Math.sin(a) * (rInner + len));
        ctx.stroke();
      }

      // Single crisp vermilion radial needle indicator aligned to hovered angle
      ctx.strokeStyle = '#fb5e28';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(curAngle) * (rInner - 14), cy + Math.sin(curAngle) * (rInner - 14));
      ctx.lineTo(cx + Math.cos(curAngle) * (rOuter + 10), cy + Math.sin(curAngle) * (rOuter + 10));
      ctx.stroke();

      // Subtle guide circle
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [hoverAngle, ringSize]);

  const getItemAngle = (side: 'left' | 'right', idx: number, total: number) => {
    const frac = total > 1 ? idx / (total - 1) : 0.5;
    const maxSin = 0.88;
    const u = -maxSin + frac * (maxSin * 2);
    return side === 'right' ? Math.asin(u) : Math.PI - Math.asin(u);
  };

  const handleHover = (item: ProjectItem, side: 'left' | 'right', idx: number, total: number) => {
    setHovered(item);
    setHoverAngle(getItemAngle(side, idx, total));
    onTick?.();
  };

  return (
    <section id="top" className="archive" aria-label="Full archive">
      <div className="archive__ArcHeaders">
        <div className="archive__group-label">
          {t.fullLeftTitle} ({leftItems.length})
        </div>
        <div className="archive__group-label">
          {t.fullRightTitle} ({rightItems.length})
        </div>
      </div>

      <div ref={stageRef} className="archive__stage">
        <canvas
          ref={ringCanvasRef}
          className="archive__ring-canvas"
          style={{ width: ringSize, height: ringSize }}
          aria-hidden="true"
        />

        {leftItems.map((item, idx) => {
          const ang = getItemAngle('left', idx, leftItems.length);
          const ox = Math.cos(ang) * labelRadius;
          const oy = Math.sin(ang) * labelRadius;
          return (
            <button
              key={item.id}
              type="button"
              className={`archive__item archive__item--radial archive__item--left${hovered?.id === item.id ? ' is-hovered' : ''}`}
              style={{
                left: `calc(50% + ${ox.toFixed(1)}px)`,
                top: `calc(50% + ${oy.toFixed(1)}px)`,
              }}
              onMouseEnter={() => handleHover(item, 'left', idx, leftItems.length)}
              onClick={() => onOpenProject(item)}
              data-cursor="Inspect"
            >
              <span className="archive__item-meta">{item.status}</span>
              <span className="archive__item-title">{scrambleText(item.title, decodeProgress)}</span>
            </button>
          );
        })}

        <div
          className="archive__preview"
          style={{ width: Math.min(370, ringSize * 0.72) }}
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

        {rightItems.map((item, idx) => {
          const ang = getItemAngle('right', idx, rightItems.length);
          const ox = Math.cos(ang) * labelRadius;
          const oy = Math.sin(ang) * labelRadius;
          return (
            <button
              key={item.id}
              type="button"
              className={`archive__item archive__item--radial archive__item--right${hovered?.id === item.id ? ' is-hovered' : ''}`}
              style={{
                left: `calc(50% + ${ox.toFixed(1)}px)`,
                top: `calc(50% + ${oy.toFixed(1)}px)`,
              }}
              onMouseEnter={() => handleHover(item, 'right', idx, rightItems.length)}
              onClick={() => onOpenProject(item)}
              data-cursor="Inspect"
            >
              <span className="archive__item-title">{scrambleText(item.title, decodeProgress)}</span>
              <span className="archive__item-meta">{item.year}</span>
            </button>
          );
        })}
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
