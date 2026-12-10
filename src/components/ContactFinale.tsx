import React, { useEffect, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import { PROFILE } from '../data/projects';

interface ContactFinaleProps {
  t: I18nStrings;
  motionEnabled: boolean;
  onOpenContact: () => void;
  onOpenContactChannel?: (channelName: string) => void;
  onCopyEmail?: () => void;
  onReplayIntro: () => void;
  onToggleMotion: () => void;
  onOpenLegal?: () => void;
}

const formatJakartaClock = (): string => {
  try {
    return `${new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date())} WIB (${PROFILE.timezone})`;
  } catch {
    return PROFILE.timezone;
  }
};

const formatBerlinClock = (): string => {
  try {
    return `${new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Berlin',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date())} MEZ`;
  } catch {
    return 'MEZ';
  }
};

export const ContactFinale: React.FC<ContactFinaleProps> = ({
  t,
  motionEnabled,
  onOpenContact,
  onOpenContactChannel,
  onCopyEmail,
  onReplayIntro,
  onToggleMotion,
  onOpenLegal,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -999, y: -999 });
  const scheduleDrawRef = useRef<() => void>(() => {});
  const [copied, setCopied] = useState(false);
  const [inView, setInView] = useState(false);
  const [localTime, setLocalTime] = useState<string>(() => formatJakartaClock());
  const [berlinTime, setBerlinTime] = useState<string>(() => formatBerlinClock());

  // Live dual clock updater (WIB + Berlin MEZ/CEST)
  useEffect(() => {
    const tick = () => {
      setLocalTime(formatJakartaClock());
      setBerlinTime(formatBerlinClock());
    };
    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, []);

  // Unified high-density chevron lattice + carved monumental "Divo Tarjono." wordmark with viewport sweep-in
  useEffect(() => {
    const canvas = canvasRef.current;
    const sec = sectionRef.current;
    if (!canvas || !sec) return;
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

    let enteredAtMs = 0;
    let hasEntered = false;
    let isVisible = false;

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
      const centerRowY = w < 760 ? Math.min(rows * 0.14, 13.2) : rows * 0.23;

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
    let disposed = false;

    const draw = (now: number) => {
      raf = 0;
      if (disposed) return;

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

      // Left-to-right carved reveal clock on first scroll entry (0..820ms)
      const revealElapsed = hasEntered ? now - enteredAtMs : 9999;
      const sweepFront = motionEnabled && hasEntered ? Math.min(1.25, revealElapsed / 780) : 1.25;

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
        const colMax = cols;
        for (let c = 0; c < colMax; c++) {
          const kind = glyphMask[r * cols + c] ?? 0;
          if (kind !== 1) continue;
          const u = c / Math.max(1, cols);
          if (u > sweepFront) continue;
          const x = (c + 0.5) * cw;
          const y = (r + 0.5) * ch;
          const dist = Math.hypot(x - px, y - py);
          const near = motionEnabled ? Math.max(0, 1 - dist / 145) : 0;
          const crest = motionEnabled && sweepFront < 1.15 ? Math.max(0, 1 - Math.abs(sweepFront - u) / 0.08) : 0;
          if (near > 0.2 || crest > 0.35) {
            hotChevrons.push({ x, y, sz: 3.1 + Math.max(near, crest * 0.7) * 1.2, kind, near: Math.max(near, crest) });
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
          const u = c / Math.max(1, cols);
          if (u > sweepFront) continue;
          const x = (c + 0.5) * cw;
          const y = (r + 0.5) * ch;
          const dist = Math.hypot(x - px, y - py);
          const near = motionEnabled ? Math.max(0, 1 - dist / 145) : 0;
          const crest = motionEnabled && sweepFront < 1.15 ? Math.max(0, 1 - Math.abs(sweepFront - u) / 0.08) : 0;
          if (near > 0.2 || crest > 0.35) {
            hotChevrons.push({ x, y, sz: 3.2 + Math.max(near, crest * 0.7) * 1.3, kind, near: Math.max(near, crest) });
          } else {
            addChevron(x, y, 3.1);
          }
        }
      }
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.94)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Pass 4: cursor ripple & sweep crest highlight chevrons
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
      const dotReveal = Math.min(1, Math.max(0, (sweepFront - 0.85) / 0.25));
      if (dotReveal > 0.01) {
        const dotR = dotPos.r * (0.7 + 0.3 * dotReveal);
        const g = ctx.createRadialGradient(dotPos.x, dotPos.y, 2, dotPos.x, dotPos.y, dotR * 2.6);
        g.addColorStop(0, `rgba(251, 94, 40, ${dotReveal.toFixed(3)})`);
        g.addColorStop(0.45, `rgba(251, 94, 40, ${(0.34 * dotReveal).toFixed(3)})`);
        g.addColorStop(1, 'rgba(251, 94, 40, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(dotPos.x, dotPos.y, dotR * 2.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(dotPos.x, dotPos.y, dotR, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 94, 40, ${dotReveal.toFixed(3)})`;
        ctx.fill();
      }

      if (motionEnabled && isVisible && hasEntered && sweepFront < 1.25) {
        raf = requestAnimationFrame(draw);
      }
    };

    const scheduleDraw = () => {
      if (raf || disposed) return;
      raf = requestAnimationFrame(draw);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) {
          setInView(true);
          if (!hasEntered) {
            hasEntered = true;
            enteredAtMs = performance.now();
          }
          scheduleDraw();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(sec);

    scheduleDrawRef.current = scheduleDraw;
    scheduleDraw();
    window.addEventListener('resize', scheduleDraw);
    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('resize', scheduleDraw);
      if (raf) cancelAnimationFrame(raf);
      scheduleDrawRef.current = () => {};
    };
  }, [motionEnabled]);

  const copyEmail = async () => {
    onCopyEmail?.();
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      onOpenContact();
    }
  };

  const channels = [
    { key: 'Upwork', label: PROFILE.upworkLabel },
    { key: 'Telegram', label: 'Telegram' },
    { key: 'WhatsApp', label: 'WhatsApp' },
  ];

  return (
    <footer
      ref={sectionRef}
      id="contact"
      className={`finale${inView || !motionEnabled ? ' is-in' : ''}`}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        scheduleDrawRef.current();
      }}
    >
      <canvas ref={canvasRef} className="finale__bg-canvas" aria-hidden="true" />

      <div className="finale__spacer" aria-label={PROFILE.fullName} />

      <div className="finale__content">
        <div className="finale__avail" style={{ '--fi': 0 } as React.CSSProperties}>
          <span className="finale__avail-dot" aria-hidden="true" />
          <span>{t.availabilityBadge}</span>
        </div>

        <p className="finale__bio" style={{ '--fi': 1 } as React.CSSProperties}>
          {t.contactBio}
        </p>

        <div className="finale__meta" style={{ '--fi': 2 } as React.CSSProperties}>
          <div className="finale__meta-item">
            <span>{t.metaBasedLabel}</span>
            <strong>{PROFILE.location}</strong>
          </div>
          <div className="finale__meta-item">
            <span>{t.metaTimeLabel}</span>
            <strong>{localTime}</strong>
            <strong style={{ opacity: 0.62, fontWeight: 500 }}>{berlinTime}</strong>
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

        <p className="finale__bio" style={{ '--fi': 2, fontSize: 12, opacity: 0.7 } as React.CSSProperties}>
          {t.clockOverlap} · {t.responsePromise}
        </p>

        <div className="finale__actions" style={{ '--fi': 3 } as React.CSSProperties}>
          <button type="button" className="btn-orange" onClick={onOpenContact} data-cursor="Open">
            <span className="btn-orange__dot" aria-hidden="true" />
            <span className="roll">
              <span className="roll__inner">
                <span>{t.writeCta}</span>
                <span>{t.writeRoll}</span>
              </span>
            </span>
          </button>

          <button
            type="button"
            className={`finale__link finale__link--copy${copied ? ' is-copied' : ''}`}
            onClick={copyEmail}
            data-cursor="Copy"
          >
            {copied ? `✓ ${t.contactCopied}` : PROFILE.email}
          </button>

          <a href={PROFILE.githubUrl} target="_blank" rel="noopener noreferrer" className="finale__link">
            GitHub &#8599;
          </a>

          <a href={PROFILE.linkedinUrl} target="_blank" rel="noopener noreferrer" className="finale__link">
            LinkedIn &#8599;
          </a>

          <a href={PROFILE.deutschPintarUrl} target="_blank" rel="noopener noreferrer" className="finale__link">
            DeutschPintar &#8599;
          </a>

          <a href={PROFILE.divUrl} target="_blank" rel="noopener noreferrer" className="finale__link">
            DIV Lang &#8599;
          </a>

          <a href="./cv/Lebenslauf_Divo_Tarjono_DE.pdf" download className="finale__link">
            &#8681; {t.cvDownload}
          </a>

          {channels.map((ch) => (
            <button
              key={ch.key}
              type="button"
              className="finale__channel-pill"
              onClick={() => (onOpenContactChannel ? onOpenContactChannel(ch.key) : onOpenContact())}
              data-cursor="Open"
            >
              {ch.label}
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
          {onOpenLegal && (
            <button type="button" className="finale__util-btn" onClick={onOpenLegal}>
              <span>&#167; {t.footerLegal}</span>
            </button>
          )}
        </div>
        <div className="finale__demo-note">{t.footerDemoNote}</div>
      </div>
    </footer>
  );
};
