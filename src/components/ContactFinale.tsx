import React, { useEffect, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import { PROFILE } from '../data/projects';

interface ContactFinaleProps {
  t: I18nStrings;
  motionEnabled: boolean;
  onOpenContact: () => void;
  onReplayIntro: () => void;
  onToggleMotion: () => void;
}

export const ContactFinale: React.FC<ContactFinaleProps> = ({
  t,
  motionEnabled,
  onOpenContact,
  onReplayIntro,
  onToggleMotion,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wordmarkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -999, y: -999 });
  const scheduleBgDrawRef = useRef<() => void>(() => {});
  const [copied, setCopied] = useState(false);

  // Draw ambient chevron grid on mount, resize, and pointer move (zero idle 60fps burn)
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const draw = () => {
      raf = 0;
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const gapX = 28;
      const gapY = 22;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      for (let y = gapY; y < h; y += gapY) {
        for (let x = gapX; x < w; x += gapX) {
          const dist = Math.hypot(x - px, y - py);
          const near = motionEnabled ? Math.max(0, 1 - dist / 140) : 0;
          ctx.strokeStyle = near > 0.08 ? `rgba(251, 94, 40, ${0.12 + near * 0.65})` : 'rgba(242, 242, 239, 0.055)';
          ctx.lineWidth = near > 0.25 ? 1.5 : 1;
          const s = 3.2 + near * 1.4;
          ctx.beginPath();
          ctx.moveTo(x - s, y - s * 0.55);
          ctx.lineTo(x, y + s * 0.55);
          ctx.lineTo(x + s, y - s * 0.55);
          ctx.stroke();
        }
      }
    };

    const scheduleDraw = () => {
      if (raf) return;
      raf = requestAnimationFrame(draw);
    };

    scheduleBgDrawRef.current = scheduleDraw;
    scheduleDraw();
    window.addEventListener('resize', scheduleDraw);
    return () => {
      window.removeEventListener('resize', scheduleDraw);
      if (raf) cancelAnimationFrame(raf);
      scheduleBgDrawRef.current = () => {};
    };
  }, [motionEnabled]);

  // Monumental chevron-rasterized display wordmark: "Divo Tarjono."
  useEffect(() => {
    const canvas = wordmarkCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const off = document.createElement('canvas');
    const octx = off.getContext('2d');

    const drawWordmark = () => {
      const w = canvas.clientWidth || 1000;
      const h = canvas.clientHeight || 200;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!octx) return;

      const cols = Math.min(132, Math.max(64, Math.floor(w / 8.5)));
      const rows = Math.max(14, Math.floor(h / 10));
      off.width = cols;
      off.height = rows;

      octx.clearRect(0, 0, cols, rows);
      octx.textBaseline = 'middle';
      octx.textAlign = 'center';
      let fontSize = Math.floor(rows * 0.78);

      // Measure & auto-fit "Divo Tarjono" cleanly across desktop & 390px mobile
      octx.font = `500 ${fontSize}px "Space Grotesk", sans-serif`;
      let wFirst = octx.measureText(PROFILE.firstName + ' ').width;
      octx.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;
      let wLast = octx.measureText(PROFILE.lastName).width;
      let totalTextW = wFirst + wLast;
      const maxColsW = cols * 0.84;
      if (totalTextW > maxColsW && totalTextW > 0) {
        fontSize = Math.max(8, Math.floor(fontSize * (maxColsW / totalTextW)));
        octx.font = `500 ${fontSize}px "Space Grotesk", sans-serif`;
        wFirst = octx.measureText(PROFILE.firstName + ' ').width;
        octx.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;
        wLast = octx.measureText(PROFILE.lastName).width;
        totalTextW = wFirst + wLast;
      }
      const startX = (cols - totalTextW) * 0.5;

      octx.textAlign = 'left';
      octx.font = `500 ${fontSize}px "Space Grotesk", sans-serif`;
      octx.fillStyle = '#6f7582';
      octx.fillText(PROFILE.firstName, startX, rows * 0.52);

      octx.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;
      octx.fillStyle = '#ffffff';
      octx.fillText(PROFILE.lastName, startX + wFirst, rows * 0.52);

      const data = octx.getImageData(0, 0, cols, rows).data;
      const cw = w / cols;
      const ch = h / rows;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = (r * cols + c) * 4;
          const a = data[i + 3];
          if (a < 65) continue;
          const rCol = data[i];
          const isBright = rCol > 180;
          const px = (c + 0.5) * cw;
          const py = (r + 0.5) * ch;
          const sz = Math.min(cw, ch) * 0.38;
          ctx.strokeStyle = isBright ? 'rgba(242, 242, 239, 0.94)' : 'rgba(242, 242, 239, 0.42)';
          ctx.lineWidth = isBright ? 1.55 : 1.15;
          ctx.beginPath();
          ctx.moveTo(px - sz, py - sz * 0.58);
          ctx.lineTo(px, py + sz * 0.58);
          ctx.lineTo(px + sz, py - sz * 0.58);
          ctx.stroke();
        }
      }

      // Signature vermilion-orange period circle beside Tarjono
      const dotX = Math.min(w - 22, ((startX + totalTextW + 2.4) / cols) * w);
      const dotY = h * 0.68;
      const g = ctx.createRadialGradient(dotX, dotY, 2, dotX, dotY, 20);
      g.addColorStop(0, '#fb5e28');
      g.addColorStop(0.45, 'rgba(251, 94, 40, 0.35)');
      g.addColorStop(1, 'rgba(251, 94, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(dotX, dotY, Math.max(5, w * 0.008), 0, Math.PI * 2);
      ctx.fillStyle = '#fb5e28';
      ctx.fill();
    };

    drawWordmark();
    window.addEventListener('resize', drawWordmark);
    return () => window.removeEventListener('resize', drawWordmark);
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      onOpenContact();
    }
  };

  return (
    <footer
      id="contact"
      className="finale"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        scheduleBgDrawRef.current();
      }}
    >
      <canvas ref={bgCanvasRef} className="finale__bg-canvas" aria-hidden="true" />

      <div className="finale__wordmark-wrap" aria-label={PROFILE.fullName}>
        <canvas ref={wordmarkCanvasRef} className="finale__wordmark-canvas" />
      </div>

      <div className="finale__content">
        <p className="finale__bio">{t.contactBio}</p>

        <div className="finale__meta">
          <div className="finale__meta-item">
            <span>{t.metaBasedLabel}</span>
            <strong>{PROFILE.location}</strong>
          </div>
          <div className="finale__meta-item">
            <span>{t.metaLangLabel}</span>
            <strong>{t.metaLangValue}</strong>
          </div>
          <div className="finale__meta-item">
            <span>{t.metaWorksLabel}</span>
            <strong>{t.metaWorksValue}</strong>
          </div>
        </div>

        <div className="finale__actions">
          <button type="button" className="btn-orange" onClick={onOpenContact} data-cursor="Open">
            <span className="btn-orange__dot" aria-hidden="true" />
            <span className="roll">
              <span className="roll__inner">
                <span>{t.writeCta}</span>
                <span>{t.writeRoll}</span>
              </span>
            </span>
          </button>

          <button type="button" className="finale__link" onClick={copyEmail} data-cursor="Copy">
            {copied ? t.contactCopied : PROFILE.email}
          </button>

          <a href={PROFILE.githubUrl} target="_blank" rel="noopener noreferrer" className="finale__link">
            GitHub
          </a>

          <a href={PROFILE.deutschPintarUrl} target="_blank" rel="noopener noreferrer" className="finale__link">
            DeutschPintar
          </a>
        </div>
      </div>

      <div className="finale__bottom-bar">
        <span>{t.footerMotto}</span>
        <button type="button" className="finale__util-btn" onClick={onReplayIntro}>
          <span>&#8634; {t.replayGate}</span>
        </button>
        <button type="button" className="finale__util-btn" onClick={onToggleMotion}>
          <span style={{ color: 'var(--accent)' }}>&#9679;</span>
          <span>{motionEnabled ? t.motionOn : t.motionOff}</span>
        </button>
      </div>
    </footer>
  );
};
