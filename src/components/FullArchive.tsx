import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import type { ProjectItem } from '../data/projects';
import { scrambleText } from '../utils/scramble';

interface FullArchiveProps {
  t: I18nStrings;
  items: ProjectItem[];
  leaving?: boolean;
  onOpenProject: (item: ProjectItem) => void;
  onTick?: (idx?: number) => void;
}

export const FullArchive: React.FC<FullArchiveProps> = ({
  t,
  items,
  leaving = false,
  onOpenProject,
  onTick,
}) => {
  const rightItems = useMemo(() => items.filter((i) => i.arcSide === 'right'), [items]);
  const leftItems = useMemo(() => items.filter((i) => i.arcSide === 'left'), [items]);
  const [hovered, setHovered] = useState<ProjectItem | null>(null);
  const [previewItem, setPreviewItem] = useState<ProjectItem | null>(null);
  const [hoverAngle, setHoverAngle] = useState<number>(0);
  const [decodeClock, setDecodeClock] = useState(0);
  const [stageDim, setStageDim] = useState({ w: 1120, h: 600 });
  const stageRef = useRef<HTMLDivElement | null>(null);
  const ringCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoveredRef = useRef<ProjectItem | null>(null);
  const hoverAngleRef = useRef<number>(0);
  const mountStartRef = useRef<number>(performance.now());

  hoveredRef.current = hovered;
  hoverAngleRef.current = hoverAngle;

  // Sync hovered/preview item translation when lang updates
  useEffect(() => {
    if (hovered) {
      const updated = items.find((i) => i.id === hovered.id);
      if (updated && updated !== hovered) setHovered(updated);
    }
    if (previewItem) {
      const updatedPrev = items.find((i) => i.id === previewItem.id);
      if (updatedPrev && updatedPrev !== previewItem) setPreviewItem(updatedPrev);
    }
  }, [items, hovered, previewItem]);

  // Equator-to-poles staggered label decode clock (0..1 over 920ms)
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    mountStartRef.current = start;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 920);
      setDecodeClock(p);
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

  // Batched 144 radial ticks drawing outward from horizontal equator (3 & 9 o'clock) + hover vermilion needle
  useEffect(() => {
    const canvas = ringCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let curAngle = hoverAngleRef.current;
    let needleAlpha = hoveredRef.current ? 1 : 0;

    const draw = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = ringSize;
      if (canvas.width !== Math.floor(size * dpr) || canvas.height !== Math.floor(size * dpr)) {
        canvas.width = Math.floor(size * dpr);
        canvas.height = Math.floor(size * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size * 0.5;
      const cy = size * 0.5;
      const rOuter = size * 0.468;
      const rInner = size * 0.436;

      // Equator-to-poles progressive tick draw on entry (0..560ms)
      const ringElapsed = Math.max(0, now - mountStartRef.current - 40);
      const ringProgress = Math.min(1, ringElapsed / 560);
      const ringEased = 1 - Math.pow(1 - ringProgress, 3);

      const targetAngle = hoverAngleRef.current;
      let diff = targetAngle - curAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      curAngle += diff * 0.18;

      const targetNeedleAlpha = hoveredRef.current ? 1 : 0;
      needleAlpha += (targetNeedleAlpha - needleAlpha) * 0.16;

      const count = 144;
      ctx.lineWidth = 1;

      // Batch minor ticks
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.16)';
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        if (i % 6 === 0) continue;
        const a = (i / count) * Math.PI * 2;
        const eqDist = Math.abs(Math.sin(a)); // 0 at 3/9 o'clock, 1 at 12/6 o'clock
        if (eqDist > ringEased * 1.04) continue;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        ctx.moveTo(cx + cosA * rInner, cy + sinA * rInner);
        ctx.lineTo(cx + cosA * (rInner + 4.5), cy + sinA * (rInner + 4.5));
      }
      ctx.stroke();

      // Batch major ticks
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.34)';
      ctx.beginPath();
      for (let i = 0; i < count; i += 6) {
        const a = (i / count) * Math.PI * 2;
        const eqDist = Math.abs(Math.sin(a));
        if (eqDist > ringEased * 1.04) continue;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        ctx.moveTo(cx + cosA * rInner, cy + sinA * rInner);
        ctx.lineTo(cx + cosA * (rInner + 9), cy + sinA * (rInner + 9));
      }
      ctx.stroke();

      // Subtle guide circle fades in with ring
      ctx.strokeStyle = `rgba(242, 242, 239, ${(0.075 * ringEased).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.stroke();

      // Single crisp vermilion radial needle indicator ONLY when an item is hovered
      if (needleAlpha > 0.015) {
        ctx.strokeStyle = `rgba(251, 94, 40, ${needleAlpha.toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(curAngle) * (rInner - 14), cy + Math.sin(curAngle) * (rInner - 14));
        ctx.lineTo(cx + Math.cos(curAngle) * (rOuter + 10), cy + Math.sin(curAngle) * (rOuter + 10));
        ctx.stroke();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [ringSize]);

  const getItemAngle = (side: 'left' | 'right', idx: number, total: number) => {
    const frac = total > 1 ? idx / (total - 1) : 0.5;
    const maxSin = 0.88;
    const u = -maxSin + frac * (maxSin * 2);
    return side === 'right' ? Math.asin(u) : Math.PI - Math.asin(u);
  };

  const getItemReveal = (idx: number, total: number) => {
    const half = Math.max(1, (total - 1) / 2);
    const equatorDist = Math.abs(idx - half) / half; // 0 at center equator, 1 at top/bottom poles
    const delay = equatorDist * 0.42;
    return Math.max(0, Math.min(1, (decodeClock - delay) / 0.56));
  };

  const handleHover = (item: ProjectItem, side: 'left' | 'right', idx: number, total: number) => {
    setHovered(item);
    setPreviewItem(item);
    setHoverAngle(getItemAngle(side, idx, total));
    onTick?.(idx);
  };

  const handleClearHover = () => {
    setHovered(null);
  };

  return (
    <section id="top" className={`archive${leaving ? ' is-leaving' : ''}`} aria-label="Full archive">
      <div className="archive__ArcHeaders">
        <div className="archive__group-label">
          {t.fullLeftTitle} ({leftItems.length})
        </div>
        <div className="archive__group-label">
          {t.fullRightTitle} ({rightItems.length})
        </div>
      </div>

      <div ref={stageRef} className="archive__stage" onMouseLeave={handleClearHover}>
        <canvas
          ref={ringCanvasRef}
          className="archive__ring-canvas"
          style={{ width: ringSize, height: ringSize }}
          aria-hidden="true"
        />

        {/* Clean idle vermilion center dot matching skhiladze.com */}
        <span
          className={`archive__center-dot${hovered ? ' is-hidden' : ''}`}
          aria-hidden="true"
        />

        {leftItems.map((item, idx) => {
          const ang = getItemAngle('left', idx, leftItems.length);
          const ox = Math.cos(ang) * labelRadius;
          const oy = Math.sin(ang) * labelRadius;
          const reveal = getItemReveal(idx, leftItems.length);
          return (
            <button
              key={item.id}
              type="button"
              className={`archive__item archive__item--radial archive__item--left${hovered?.id === item.id ? ' is-hovered' : ''}`}
              style={{
                left: `calc(50% + ${ox.toFixed(1)}px)`,
                top: `calc(50% + ${oy.toFixed(1)}px)`,
                opacity: reveal,
              }}
              aria-label={`${item.title} — ${item.category}`}
              onMouseEnter={() => handleHover(item, 'left', idx, leftItems.length)}
              onFocus={() => handleHover(item, 'left', idx, leftItems.length)}
              onClick={() => onOpenProject(item)}
              data-cursor="Inspect"
            >
              <span className="archive__item-meta">{item.status}</span>
              <span className="archive__item-title">{scrambleText(item.title, reveal)}</span>
            </button>
          );
        })}

        <div
          className={`archive__preview${hovered ? ' is-visible' : ''}`}
          style={{ width: Math.min(370, ringSize * 0.72) }}
          role="button"
          tabIndex={hovered ? 0 : -1}
          aria-hidden={!hovered}
          onClick={() => hovered && onOpenProject(hovered)}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && hovered) {
              e.preventDefault();
              onOpenProject(hovered);
            }
          }}
          data-cursor="Inspect"
        >
          {previewItem && <img src={previewItem.image} alt={previewItem.title} />}
        </div>

        {rightItems.map((item, idx) => {
          const ang = getItemAngle('right', idx, rightItems.length);
          const ox = Math.cos(ang) * labelRadius;
          const oy = Math.sin(ang) * labelRadius;
          const reveal = getItemReveal(idx, rightItems.length);
          return (
            <button
              key={item.id}
              type="button"
              className={`archive__item archive__item--radial archive__item--right${hovered?.id === item.id ? ' is-hovered' : ''}`}
              style={{
                left: `calc(50% + ${ox.toFixed(1)}px)`,
                top: `calc(50% + ${oy.toFixed(1)}px)`,
                opacity: reveal,
              }}
              aria-label={`${item.title} — ${item.category}`}
              onMouseEnter={() => handleHover(item, 'right', idx, rightItems.length)}
              onFocus={() => handleHover(item, 'right', idx, rightItems.length)}
              onClick={() => onOpenProject(item)}
              data-cursor="Inspect"
            >
              <span className="archive__item-title">{scrambleText(item.title, reveal)}</span>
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
        <div className="archive__caption-main">
          {hovered ? `${hovered.title} — ${hovered.category}` : '\u00A0'}
        </div>
        <div className="archive__caption-sub">{t.fullIntroSub}</div>
        <div className="archive__caption-note">{t.fullFootNote}</div>
      </div>
    </section>
  );
};
