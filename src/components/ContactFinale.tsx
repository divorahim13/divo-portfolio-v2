import React, { useEffect, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import { PROFILE } from '../data/projects';

interface ContactFinaleProps {
  t: I18nStrings;
  motionEnabled: boolean;
  onOpenContact: () => void;
  onOpenContactChannel?: (channelScope: string) => void;
  onReplayIntro: () => void;
  onToggleMotion: () => void;
}

export const ContactFinale: React.FC<ContactFinaleProps> = ({
  t,
  motionEnabled,
  onOpenContact,
  onOpenContactChannel,
  onReplayIntro,
  onToggleMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -999, y: -999 });
  const scheduleDrawRef = useRef<() => void>(() => {});
  const [copied, setCopied] = useState(false);

  // Unified high-density chevron lattice + carved monumental "Divo Tarjono." wordmark (batched & idle-safe)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maskOff = document.createElement('canvas');
    const mctx = maskOff.getContext('2d');

    let cols = 0;
    let rows = 0;
    let cachedW = 0;
    let cachedH = 0;
    let glyphMask = new Uint8Array(0);
    let dotPos = { x: 0, y: 0, r: 9 };
    const step = 10;

    const rebuildMask = (w: number, h: number) => {
      cachedW = w;
      cachedH = h;
      cols = Math.max(36, Math.floor(w / step));
      rows = Math.max(36, Math.floor(h / step));
      maskOff.width = cols;
      maskOff.height = rows;
      glyphMask = new Uint8Array(cols * rows);
      if (!mctx) return;

      mctx.clearRect(0, 0, cols, rows);
      mctx.textBaseline = 'middle';
      mctx.textAlign = 'left';

      const targetRowsH = Math.max(10, Math.floor(rows * 0.25));
      let fontSize = Math.floor(targetRowsH * 0.88);
      mctx.font = `500 ${fontSize}px "Space Grotesk", sans-serif`;
      let wFirst = mctx.measureText(`${PROFILE.firstName} `).width;
      mctx.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;
      let wLast = mctx.measureText(PROFILE.lastName).width;
      let totalW = wFirst + wLast;
      const maxColsW = cols * 0.8;
      if (totalW > maxColsW && totalW > 0) {
        fontSize = Math.max(6, Math.floor(fontSize * (maxColsW / totalW)));
        mctx.font = `500 ${fontSize}px "Space Grotesk", sans-serif`;
        wFirst = mctx.measureText(`${PROFILE.firstName} `).width;
        mctx.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;
        wLast = mctx.measureText(PROFILE.lastName).width;
        totalW = wFirst + wLast;
      }

      const startX = (cols - totalW) * 0.5;
      const centerRowY = rows * 0.23;

      mctx.font = `500 ${fontSize}px "Space Grotesk", sans-serif`;
      mctx.fillStyle = '#707784';
      mctx.fillText(`${PROFILE.firstName} `, startX, centerRowY);

      mctx.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;
      mctx.fillStyle = '#ffffff';
      mctx.fillText(PROFILE.lastName, startX + wFirst, centerRowY);

      const data = mctx.getImageData(0, 0, cols, rows).data;
      for (let i = 0; i < cols * rows; i++) {
        const a = data[i * 4 + 3];
        if (a < 85) {
          glyphMask[i] = 0;
        } else {
          glyphMask[i] = data[i * 4] > 180 ? 2 : 1;
        }
      }

      dotPos = {
        x: Math.min(w - 28, (startX + totalW + 1.4) * step),
        y: (centerRowY + fontSize * 0.27) * step,
        r: Math.max(6, Math.min(11, w * 0.0065)),
      };
    };

    const addChevron = (x: number, y: number, sz: number) => {
      ctx.moveTo(x - sz, y - sz * 0.56);
      ctx.lineTo(x, y + sz * 0.56);
      ctx.lineTo(x + sz, y - sz * 0.56);
    };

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
      if (w !== cachedW || h !== cachedH) {
        rebuildMask(w, h);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      const cw = w / Math.max(1, cols);
      const ch = h / Math.max(1, rows);

      const hotChevrons: Array<{ x: number; y: number; sz: number; kind: number; near: number }> = [];

      // Pass 1: single batched path for static ambient background lattice (kind 0)
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const kind = glyphMask[r * cols + c] ?? 0;
          if (kind !== 0) continue;
          const x = (c + 0.5) * cw;
          const y = (r + 0.5) * ch;
          const dist = Math.hypot(x - px, y - py);
          const near = motionEnabled ? Math.max(0, 1 - dist / 145) : 0;
          if (near > 0.08) {
            hotChevrons.push({ x, y, sz: 2.3 + near * 1.3, kind, near });
          } else {
            addChevron(x, y, 2.2);
          }
        }
      }
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.048)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Pass 2: single batched path for muted first-name chevrons (kind 1)
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const kind = glyphMask[r * cols + c] ?? 0;
          if (kind !== 1) continue;
          const x = (c + 0.5) * cw;
          const y = (r + 0.5) * ch;
          const dist = Math.hypot(x - px, y - py);
          const near = motionEnabled ? Math.max(0, 1 - dist / 145) : 0;
          if (near > 0.2) {
            hotChevrons.push({ x, y, sz: 3.1 + near * 1.2, kind, near });
          } else {
            addChevron(x, y, 3.0);
          }
        }
      }
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.45)';
      ctx.lineWidth = 1.15;
      ctx.stroke();

      // Pass 3: single batched path for crisp last-name chevrons (kind 2)
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const kind = glyphMask[r * cols + c] ?? 0;
          if (kind !== 2) continue;
          const x = (c + 0.5) * cw;
          const y = (r + 0.5) * ch;
          const dist = Math.hypot(x - px, y - py);
          const near = motionEnabled ? Math.max(0, 1 - dist / 145) : 0;
          if (near > 0.2) {
            hotChevrons.push({ x, y, sz: 3.2 + near * 1.3, kind, near });
          } else {
            addChevron(x, y, 3.1);
          }
        }
      }
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.94)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Pass 4: individual cursor ripple highlight chevrons (~dozens at most)
      for (let i = 0; i < hotChevrons.length; i++) {
        const hItem = hotChevrons[i];
        ctx.strokeStyle =
          hItem.kind > 0
            ? `rgba(251, 94, 40, ${0.65 + hItem.near * 0.35})`
            : `rgba(251, 94, 40, ${0.14 + hItem.near * 0.62})`;
        ctx.lineWidth = hItem.kind === 2 || hItem.near > 0.35 ? 1.4 : 1.05;
        ctx.beginPath();
        addChevron(hItem.x, hItem.y, hItem.sz);
        ctx.stroke();
      }

      // Signature vermilion-orange period circle beside wordmark
      const g = ctx.createRadialGradient(dotPos.x, dotPos.y, 2, dotPos.x, dotPos.y, dotPos.r * 2.5);
      g.addColorStop(0, '#fb5e28');
      g.addColorStop(0.45, 'rgba(251, 94, 40, 0.32)');
      g.addColorStop(1, 'rgba(251, 94, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dotPos.x, dotPos.y, dotPos.r * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(dotPos.x, dotPos.y, dotPos.r, 0, Math.PI * 2);
      ctx.fillStyle = '#fb5e28';
      ctx.fill();
    };

    const scheduleDraw = () => {
      if (raf) return;
      raf = requestAnimationFrame(draw);
    };

    scheduleDrawRef.current = scheduleDraw;
    scheduleDraw();
    window.addEventListener('resize', scheduleDraw);
    return () => {
      window.removeEventListener('resize', scheduleDraw);
      if (raf) cancelAnimationFrame(raf);
      scheduleDrawRef.current = () => {};
    };
  }, [motionEnabled]);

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
        scheduleDrawRef.current();
      }}
    >
      <canvas ref={canvasRef} className="finale__bg-canvas" aria-hidden="true" />

      <div className="finale__spacer" aria-label={PROFILE.fullName} />

      <div className="finale__content">
        <div className="finale__avail">
          <span className="finale__avail-dot" aria-hidden="true" />
          <span>{t.availabilityBadge}</span>
        </div>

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

          <a href={PROFILE.divUrl} target="_blank" rel="noopener noreferrer" className="finale__link">
            DIV Lang
          </a>

          {[PROFILE.linkedinLabel, PROFILE.upworkLabel, `Telegram · ${PROFILE.telegramHandle}`, `WhatsApp · ${PROFILE.whatsappHandle}`].map((ch) => (
            <button
              key={ch}
              type="button"
              className="finale__link finale__link--demo"
              onClick={() => (onOpenContactChannel ? onOpenContactChannel(`Via ${ch}`) : onOpenContact())}
              data-cursor="Open"
            >
              {ch.split(' · ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="finale__bottom-wrap">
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
        <div className="finale__demo-note">{t.footerDemoNote}</div>
      </div>
    </footer>
  );
};
