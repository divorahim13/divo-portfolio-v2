import React, { useEffect, useRef, useState } from 'react';
import { GATE_DISCIPLINES, PROFILE } from '../data/projects';
import { scrambleText } from '../utils/scramble';

interface IntroGateProps {
  tuneInLabel: string;
  hintLabel: string;
  renders: string[];
  motionEnabled: boolean;
  onEnter: () => void;
}

export const IntroGate: React.FC<IntroGateProps> = ({
  tuneInLabel,
  hintLabel,
  renders,
  motionEnabled,
  onEnter,
}) => {
  const mosaicRef = useRef<HTMLCanvasElement | null>(null);
  const dialRef = useRef<HTMLCanvasElement | null>(null);
  const pointerAngleRef = useRef<number>(-Math.PI / 2);
  const [leaving, setLeaving] = useState(false);
  const [decodeProgress, setDecodeProgress] = useState(0);

  // Scramble decode discipline labels on mount
  useEffect(() => {
    if (!motionEnabled) {
      setDecodeProgress(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1150);
      setDecodeProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [motionEnabled]);

  // Draw 12-wedge radial mosaic on full viewport canvas
  useEffect(() => {
    const canvas = mosaicRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadedImgs: (HTMLImageElement | null)[] = new Array(12).fill(null);
    let disposed = false;

    const drawMosaic = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = '#090c12';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.hypot(cx, cy) + 20;
      const wedges = 12;
      const step = (Math.PI * 2) / wedges;

      for (let i = 0; i < wedges; i++) {
        const a0 = -Math.PI / 2 + i * step;
        const a1 = a0 + step;
        const img = loadedImgs[i];

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxR, a0, a1);
        ctx.closePath();
        ctx.clip();

        if (img && img.complete && img.naturalWidth > 0) {
          const midA = (a0 + a1) * 0.5;
          const dist = Math.min(w, h) * 0.34;
          const ix = cx + Math.cos(midA) * dist;
          const iy = cy + Math.sin(midA) * dist;
          const drawW = maxR * 0.85;
          const drawH = (drawW * 9) / 16;
          ctx.globalAlpha = 0.28;
          ctx.drawImage(img, ix - drawW * 0.5, iy - drawH * 0.5, drawW, drawH);
        } else {
          ctx.fillStyle = i % 2 === 0 ? '#0d111a' : '#101520';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();

        // Radial divider line
        ctx.strokeStyle = 'rgba(242, 242, 239, 0.1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a0) * maxR, cy + Math.sin(a0) * maxR);
        ctx.stroke();
      }

      // Dark center cutout so dial & wordmark pop sharply
      const innerR = Math.min(w, h) * 0.31;
      const grad = ctx.createRadialGradient(cx, cy, innerR * 0.72, cx, cy, innerR * 1.45);
      grad.addColorStop(0, 'rgba(9, 12, 18, 0.98)');
      grad.addColorStop(0.75, 'rgba(9, 12, 18, 0.86)');
      grad.addColorStop(1, 'rgba(9, 12, 18, 0.25)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
      ctx.fill();
    };

    renders.slice(0, 12).forEach((src, i) => {
      const img = new Image();
      img.onload = drawMosaic;
      img.src = src;
      loadedImgs[i] = img;
    });

    drawMosaic();
    window.addEventListener('resize', drawMosaic);
    return () => {
      disposed = true;
      window.removeEventListener('resize', drawMosaic);
    };
  }, [renders]);

  // Draw animated dial ticks, discipline perimeter text & orange orb
  useEffect(() => {
    const canvas = dialRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let angle = pointerAngleRef.current;

    const renderDial = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = canvas.clientWidth || 520;
      if (canvas.width !== Math.floor(size * dpr)) {
        canvas.width = Math.floor(size * dpr);
        canvas.height = Math.floor(size * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size * 0.5;
      const cy = size * 0.5;
      const rTickOuter = size * 0.40;
      const rTickInner = size * 0.37;
      const rLabel = size * 0.455;

      // Subtle orbiting target
      const target = motionEnabled ? pointerAngleRef.current : -Math.PI / 2;
      let diff = target - angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      angle += diff * 0.12 + (motionEnabled ? 0.0022 : 0);

      // 120 perimeter tick marks
      const ticks = 120;
      for (let i = 0; i < ticks; i++) {
        const a = -Math.PI / 2 + (i / ticks) * Math.PI * 2;
        const major = i % 10 === 0;
        const len = major ? rTickOuter - rTickInner + 5 : rTickOuter - rTickInner;
        ctx.strokeStyle = major ? 'rgba(242, 242, 239, 0.52)' : 'rgba(242, 242, 239, 0.22)';
        ctx.lineWidth = major ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rTickInner, cy + Math.sin(a) * rTickInner);
        ctx.lineTo(cx + Math.cos(a) * (rTickInner + len), cy + Math.sin(a) * (rTickInner + len));
        ctx.stroke();
      }

      // 12 discipline labels radially oriented around dial
      ctx.font = '600 10.5px "Martian Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      GATE_DISCIPLINES.forEach((rawLabel, i) => {
        const a = -Math.PI / 2 + (i / 12) * Math.PI * 2;
        const x = cx + Math.cos(a) * rLabel;
        const y = cy + Math.sin(a) * rLabel;
        const txt = scrambleText(rawLabel, decodeProgress);
        const dist = Math.abs(Math.atan2(Math.sin(a - angle), Math.cos(a - angle)));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = dist < 0.28 ? '#f2f2ef' : 'rgba(242, 242, 239, 0.62)';
        ctx.fillText(txt, 0, 0);
        ctx.restore();
      });

      // Orbiting orange indicator orb
      const orbR = rTickInner - 10;
      const ox = cx + Math.cos(angle) * orbR;
      const oy = cy + Math.sin(angle) * orbR;
      const pulse = 5 + (motionEnabled ? Math.sin(now * 0.005) * 0.8 : 0);
      ctx.beginPath();
      ctx.arc(ox, oy, pulse + 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 94, 40, 0.22)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ox, oy, pulse, 0, Math.PI * 2);
      ctx.fillStyle = '#fb5e28';
      ctx.fill();

      raf = requestAnimationFrame(renderDial);
    };

    raf = requestAnimationFrame(renderDial);
    return () => cancelAnimationFrame(raf);
  }, [decodeProgress, motionEnabled]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.5;
    pointerAngleRef.current = Math.atan2(e.clientY - cy, e.clientX - cx);
  };

  const triggerEnter = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(onEnter, 420);
  };

  return (
    <div
      className={`gate${leaving ? ' is-leaving' : ''}`}
      onPointerMove={handlePointerMove}
      onClick={triggerEnter}
      role="button"
      tabIndex={0}
      aria-label={tuneInLabel}
      data-cursor="Tune In"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerEnter();
        }
      }}
    >
      <canvas ref={mosaicRef} className="gate__mosaic" aria-hidden="true" />
      <div className="gate__center">
        <canvas ref={dialRef} className="gate__dial" aria-hidden="true" />
        <div className="gate__wordmark">
          <span className="gate__tune">{tuneInLabel}</span>
          <div className="gate__name">
            {PROFILE.firstName} <strong>{PROFILE.lastName}</strong>
            <span className="pt--stop" aria-hidden="true" />
          </div>
        </div>
      </div>
      <div className="gate__subhint">{hintLabel}</div>
    </div>
  );
};
