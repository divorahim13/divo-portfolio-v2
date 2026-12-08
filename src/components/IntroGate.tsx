import React, { useEffect, useRef, useState } from 'react';
import { GATE_DISCIPLINES, PROFILE } from '../data/projects';
import { scrambleText } from '../utils/scramble';

const GATE_WEDGE_PAIRS: [string, string][] = [
  ['./renders/div_lang_live.png', './renders/deutschpintar_live.png'],
  ['./renders/div_lang.png', './renders/lintas_dl.png'],
  ['./renders/edge_srs_dark.png', './renders/div_lang_live.png'],
  ['./renders/fintech_saas.png', './renders/edge_srs_dark.png'],
  ['./renders/bg_remover.png', './renders/ai_automation.png'],
  ['./renders/deutschpintar_live.png', './renders/mlbb_live.png'],
  ['./renders/showreel_hero.png', './renders/commerce_3d.png'],
  ['./renders/ronda_bareng.png', './renders/showreel_hero.png'],
  ['./renders/cafe_pos.png', './renders/mlbb_live.png'],
  ['./renders/deutschplayer.png', './renders/lintas_live.png'],
  ['./renders/ai_automation.png', './renders/nusaforge.png'],
  ['./renders/client_web.png', './renders/commerce_3d.png'],
];

interface IntroGateProps {
  tuneInLabel: string;
  hintLabel: string;
  renders?: string[];
  motionEnabled: boolean;
  onTuneReady?: () => void;
  onEnter: () => void;
}

const easeInOutCubic = (x: number): number => {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

const edgeDist = (angle: number, cx: number, cy: number, w: number, h: number): number => {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const tx = dx > 1e-5 ? (w - cx) / dx : dx < -1e-5 ? -cx / dx : 1e9;
  const ty = dy > 1e-5 ? (h - cy) / dy : dy < -1e-5 ? -cy / dy : 1e9;
  return Math.max(220, Math.min(tx, ty));
};

export const IntroGate: React.FC<IntroGateProps> = ({
  tuneInLabel,
  hintLabel,
  motionEnabled,
  onTuneReady,
  onEnter,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoveredWedgeRef = useRef<number>(-1);
  const hoverStartRef = useRef<number>(0);
  const radiusThresholdRef = useRef<number>(180);
  const onTuneReadyRef = useRef(onTuneReady);
  onTuneReadyRef.current = onTuneReady;

  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imageCache = new Map<string, HTMLImageElement>();
    for (const pair of GATE_WEDGE_PAIRS) {
      for (const src of pair) {
        if (!imageCache.has(src)) {
          const img = new Image();
          img.src = src;
          imageCache.set(src, img);
        }
      }
    }

    const step = (Math.PI * 2) / 12;
    const sweepDuration = 2500;
    const startTime = performance.now();
    const unlockTimes = new Float32Array(12).fill(-1);
    const glow = new Float32Array(12).fill(0);
    const zoom = new Float32Array(12).fill(1);
    let tunedFired = false;
    let raf = 0;
    let disposed = false;

    const drawFrame = (now: number) => {
      if (disposed) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#090c12';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const minDim = Math.min(w, h);
      const maxR = Math.hypot(cx, cy) + 28;

      const rTickInner = Math.max(115, minDim * 0.285);
      const rTickMinor = rTickInner + Math.max(7, minDim * 0.011);
      const rTickMajor = rTickInner + Math.max(14, minDim * 0.02);
      const rLabel = rTickMajor + Math.max(18, minDim * 0.03);
      const rDot = rLabel;
      const rSpokeStart = rDot + 10;
      const rArcText = rTickInner - Math.max(22, minDim * 0.036);
      radiusThresholdRef.current = rTickInner * 0.88;

      const concentricRadii = [
        rSpokeStart + minDim * 0.085,
        rSpokeStart + minDim * 0.21,
        rSpokeStart + minDim * 0.35,
      ];

      const elapsed = motionEnabled ? now - startTime : 4200;
      const sweepDone = elapsed >= sweepDuration;
      const sweepP = sweepDone ? 1 : easeInOutCubic(elapsed / sweepDuration);
      const sweepAngle = -Math.PI / 2 + sweepP * Math.PI * 2;

      if (!tunedFired && elapsed >= 2100) {
        tunedFired = true;
        onTuneReadyRef.current?.();
      }

      // Unlock wedges progressively during 360° entrance sweep
      for (let i = 0; i < 12; i++) {
        if (sweepDone || sweepP * 12 >= i + 0.15) {
          if (unlockTimes[i] < 0) unlockTimes[i] = now;
        }
      }

      const hoverIdx = hoveredWedgeRef.current;
      const autoIdx = sweepDone ? Math.floor((elapsed - sweepDuration) / 2400) % 12 : -1;
      const activeIdx = hoverIdx >= 0 ? hoverIdx : autoIdx;

      // Update per-wedge illumination & subtle zoom
      for (let i = 0; i < 12; i++) {
        let targetGlow = 0;
        let targetZoom = 1.0;

        if (unlockTimes[i] >= 0) {
          const age = Math.max(0, now - unlockTimes[i]);
          if (!sweepDone) {
            // Brief bright reveal flash as the sweeping beam passes each wedge
            targetGlow = Math.max(0, 1 - age / 650) * 0.85;
            targetZoom = 1.0 + targetGlow * 0.03;
          } else if (i === hoverIdx) {
            targetGlow = 1.0;
            targetZoom = 1.055;
          } else if (hoverIdx < 0 && i === autoIdx) {
            targetGlow = 0.82;
            targetZoom = 1.035;
          }
        }

        const lerpRate = sweepDone ? 0.12 : 0.22;
        glow[i] += (targetGlow - glow[i]) * lerpRate;
        zoom[i] += (targetZoom - zoom[i]) * 0.1;
      }

      // 1. Draw 12 unlocked radial mosaic wedges
      for (let i = 0; i < 12; i++) {
        if (unlockTimes[i] < 0) continue;
        const revAge = motionEnabled ? Math.min(1, (now - unlockTimes[i]) / 320) : 1;
        const midA = -Math.PI / 2 + i * step;
        const a0 = midA - step * 0.5;
        const a1 = midA + step * 0.5;
        const g = glow[i];

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, maxR, a0, a1);
        ctx.arc(cx, cy, rSpokeStart - 4, a1, a0, true);
        ctx.closePath();
        ctx.clip();

        // Pick image pair frame (cross-swaps after lingering inside hovered wedge)
        const pair = GATE_WEDGE_PAIRS[i % GATE_WEDGE_PAIRS.length];
        const useAlt =
          i === hoverIdx
            ? Math.floor(Math.max(0, now - hoverStartRef.current) / 2400) % 2 === 1
            : false;
        const img = imageCache.get(useAlt ? pair[1] : pair[0]);

        ctx.fillStyle = i % 2 === 0 ? '#0b0e15' : '#0d111a';
        ctx.fillRect(0, 0, w, h);

        if (img && img.complete && img.naturalWidth > 0) {
          const distEdge = edgeDist(midA, cx, cy, w, h);
          const focusR = rSpokeStart + Math.max(90, distEdge - rSpokeStart) * 0.48;
          const ix = cx + Math.cos(midA) * focusR;
          const iy = cy + Math.sin(midA) * focusR;

          const minCover = Math.max(distEdge * 0.88, minDim * 0.58) * zoom[i];
          const aspect = img.naturalWidth / img.naturalHeight;
          let drawW = minCover * aspect;
          let drawH = minCover;
          if (drawW < minCover) {
            drawW = minCover;
            drawH = drawW / aspect;
          }

          ctx.globalAlpha = revAge * (0.20 + g * 0.80);
          ctx.drawImage(img, ix - drawW * 0.5, iy - drawH * 0.5, drawW, drawH);
          ctx.globalAlpha = 1;
        }

        // Faint warm rim glow tint inside top wedge when orb is resting at 12 o'clock
        if (sweepDone && i === 0 && activeIdx !== 0) {
          const warm = ctx.createRadialGradient(
            cx,
            cy - rLabel,
            8,
            cx,
            cy - rSpokeStart - 40,
            minDim * 0.24
          );
          warm.addColorStop(0, 'rgba(251, 94, 40, 0.14)');
          warm.addColorStop(1, 'rgba(9, 12, 18, 0)');
          ctx.fillStyle = warm;
          ctx.fillRect(0, 0, w, h);
        }

        // Brightened concentric rings inside glowing wedge (or faint global rings inside all revealed wedges)
        ctx.strokeStyle = `rgba(242, 242, 239, ${0.075 + g * 0.34})`;
        ctx.lineWidth = g > 0.2 ? 1.15 : 0.9;
        for (const rArc of concentricRadii) {
          ctx.beginPath();
          ctx.arc(cx, cy, rArc, a0, a1);
          ctx.stroke();
        }

        ctx.restore();
      }

      // 2. Subtle radial spoke hairlines for unlocked wedges (starting strictly outside rSpokeStart)
      ctx.lineWidth = 1;
      for (let i = 0; i < 12; i++) {
        if (unlockTimes[i] < 0) continue;
        const aBound = -Math.PI / 2 + (i - 0.5) * step;
        const adjGlow = Math.max(glow[i], glow[(i + 11) % 12]);
        ctx.strokeStyle =
          adjGlow > 0.14
            ? `rgba(242, 242, 239, ${0.15 + adjGlow * 0.72})`
            : 'rgba(242, 242, 239, 0.13)';
        ctx.lineWidth = adjGlow > 0.25 ? 1.35 : 0.95;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(aBound) * rSpokeStart, cy + Math.sin(aBound) * rSpokeStart);
        ctx.lineTo(cx + Math.cos(aBound) * maxR, cy + Math.sin(aBound) * maxR);
        ctx.stroke();
      }

      // 3. Clean dark center disc & soft inner vignette
      const centerGrad = ctx.createRadialGradient(cx, cy, rTickInner * 0.85, cx, cy, rSpokeStart + 12);
      centerGrad.addColorStop(0, '#090c12');
      centerGrad.addColorStop(0.84, 'rgba(9, 12, 18, 0.98)');
      centerGrad.addColorStop(1, 'rgba(9, 12, 18, 0)');
      ctx.fillStyle = centerGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rSpokeStart + 12, 0, Math.PI * 2);
      ctx.fill();

      // 4. 144 neutral fine radial dial ticks (12 ticks per 30° wedge; major tick at each label center)
      const totalTicks = 144;
      for (let i = 0; i < totalTicks; i++) {
        const wedgeIdx = Math.floor(((i + 6) % totalTicks) / 12);
        if (unlockTimes[wedgeIdx] < 0) continue;
        const a = -Math.PI / 2 + (i / totalTicks) * Math.PI * 2;
        const isMajor = i % 12 === 0;
        const rEnd = isMajor ? rTickMajor : rTickMinor;
        ctx.strokeStyle = isMajor ? 'rgba(242, 242, 239, 0.62)' : 'rgba(242, 242, 239, 0.26)';
        ctx.lineWidth = isMajor ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rTickInner, cy + Math.sin(a) * rTickInner);
        ctx.lineTo(cx + Math.cos(a) * rEnd, cy + Math.sin(a) * rEnd);
        ctx.stroke();
      }

      // 5. 12 perimeter boundary dots between discipline labels
      for (let i = 0; i < 12; i++) {
        if (unlockTimes[i] < 0) continue;
        const aBound = -Math.PI / 2 + (i - 0.5) * step;
        const lit = Math.max(glow[i], glow[(i + 11) % 12]) > 0.22;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(aBound) * rDot, cy + Math.sin(aBound) * rDot, lit ? 2.2 : 1.5, 0, Math.PI * 2);
        ctx.fillStyle = lit ? 'rgba(242, 242, 239, 0.96)' : 'rgba(242, 242, 239, 0.36)';
        ctx.fill();
      }

      // 6. 12 curved/tangent discipline labels centered inside each wedge
      const fontSize = Math.max(9.5, Math.min(11.5, minDim * 0.0125));
      ctx.font = `600 ${fontSize}px "Martian Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      GATE_DISCIPLINES.forEach((rawLabel, i) => {
        if (unlockTimes[i] < 0) return;
        const decAge = motionEnabled ? Math.min(1, (now - unlockTimes[i]) / 460) : 1;
        const midA = -Math.PI / 2 + i * step;
        const lx = cx + Math.cos(midA) * rLabel;
        const ly = cy + Math.sin(midA) * rLabel;
        const txt = scrambleText(rawLabel, decAge);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(midA + Math.PI / 2);
        ctx.fillStyle = glow[i] > 0.28 ? '#ffffff' : 'rgba(242, 242, 239, 0.72)';
        ctx.fillText(txt, 0, 0);
        ctx.restore();
      });

      // 7. Curved orange 'CLICK TO TUNE IN' arc beneath 12 o'clock orb
      if (elapsed >= 2250) {
        const tuneAge = motionEnabled ? Math.min(1, (elapsed - 2250) / 700) : 1;
        const promptStr = scrambleText(tuneInLabel.toUpperCase(), tuneAge);
        const charAngle = 0.048;
        const totalSpan = Math.max(0, (promptStr.length - 1) * charAngle);
        const arcFont = Math.max(9.5, Math.min(11.5, minDim * 0.0125));
        ctx.font = `600 ${arcFont}px "Martian Mono", monospace`;
        ctx.fillStyle = '#fb5e28';
        ctx.globalAlpha = motionEnabled ? 0.85 + Math.sin(now * 0.0038) * 0.15 : 1;
        for (let i = 0; i < promptStr.length; i++) {
          const a = -Math.PI / 2 - totalSpan * 0.5 + i * charAngle;
          ctx.save();
          ctx.translate(cx + Math.cos(a) * rArcText, cy + Math.sin(a) * rArcText);
          ctx.rotate(a + Math.PI / 2);
          ctx.fillText(promptStr[i], 0, 0);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      // 8. Vermilion orb: sweeps clockwise on entrance, then anchors at 12 o'clock with sonar pulse rings
      const orbAngle = sweepDone ? -Math.PI / 2 : sweepAngle;
      const orbTrackR = (rTickInner + rTickMajor) * 0.52;
      const ox = cx + Math.cos(orbAngle) * orbTrackR;
      const oy = cy + Math.sin(orbAngle) * orbTrackR;

      if (sweepDone && motionEnabled) {
        for (let k = 0; k < 2; k++) {
          const phase = ((elapsed - sweepDuration) * 0.00072 + k * 0.5) % 1;
          const pulseR = 6 + phase * 26;
          const alpha = Math.pow(1 - phase, 1.55) * 0.62;
          ctx.beginPath();
          ctx.arc(ox, oy, pulseR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(251, 94, 40, ${alpha})`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
      }

      const aura = ctx.createRadialGradient(ox, oy, 1, ox, oy, 16);
      aura.addColorStop(0, 'rgba(251, 94, 40, 0.55)');
      aura.addColorStop(1, 'rgba(251, 94, 40, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(ox, oy, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ox, oy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#fb5e28';
      ctx.fill();

      raf = requestAnimationFrame(drawFrame);
    };

    raf = requestAnimationFrame(drawFrame);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, [motionEnabled, tuneInLabel]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.5;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist < radiusThresholdRef.current) {
      hoveredWedgeRef.current = -1;
      return;
    }

    const step = (Math.PI * 2) / 12;
    let rel = Math.atan2(dy, dx) - (-Math.PI / 2 - step * 0.5);
    rel = ((rel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const idx = Math.floor(rel / step) % 12;

    if (idx !== hoveredWedgeRef.current) {
      hoveredWedgeRef.current = idx;
      hoverStartRef.current = performance.now();
    }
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
      onPointerLeave={() => {
        hoveredWedgeRef.current = -1;
      }}
      onClick={triggerEnter}
      role="button"
      tabIndex={0}
      aria-label={`${tuneInLabel} — ${hintLabel}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerEnter();
        }
      }}
    >
      <canvas ref={canvasRef} className="gate__canvas" aria-hidden="true" />
      <div className="gate__wordmark">
        <div className="gate__name">
          {PROFILE.firstName} <strong>{PROFILE.lastName}</strong>
        </div>
      </div>
    </div>
  );
};
