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

const SPOKES = 12;
const RINGS = 8; // k=0 pinned at dial dot, k=1..5 spiral threads, k=6 outer ring, k=7 off-screen edge

interface IntroGateProps {
  tuneInLabel: string;
  hintLabel: string;
  audioHintLabel?: string;
  renders?: string[];
  motionEnabled: boolean;
  audioBlocked?: boolean;
  onIntroStart?: () => void;
  onSectorUnlock?: (idx: number) => void;
  onTuneReady?: () => void;
  onUnlockAudio?: () => void;
  onTransitionStart?: () => void;
  onWedgeHover?: (idx: number) => void;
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

function makeScaledThumb(img: HTMLImageElement): HTMLCanvasElement | null {
  if (!img.complete || img.naturalWidth <= 0) return null;
  const maxW = 560;
  const maxH = 320;
  const scale = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
  const tw = Math.max(2, Math.round(img.naturalWidth * scale));
  const th = Math.max(2, Math.round(img.naturalHeight * scale));
  const c = document.createElement('canvas');
  c.width = tw;
  c.height = th;
  const cctx = c.getContext('2d');
  if (!cctx) return null;
  cctx.drawImage(img, 0, 0, tw, th);
  return c;
}

export const IntroGate: React.FC<IntroGateProps> = ({
  tuneInLabel,
  hintLabel,
  audioHintLabel,
  motionEnabled,
  audioBlocked = false,
  onIntroStart,
  onSectorUnlock,
  onTuneReady,
  onUnlockAudio,
  onTransitionStart,
  onWedgeHover,
  onEnter,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoveredWedgeRef = useRef<number>(-1);
  const hoverStartRef = useRef<number>(0);
  const rawPtrRef = useRef({ x: -999, y: -999, inside: false });
  const smoothPtrRef = useRef({ x: -999, y: -999, vx: 0, vy: 0, inside: false });
  const radiusThresholdRef = useRef<number>(180);
  const tunedRef = useRef(!motionEnabled);
  const ignitedRef = useRef(false);
  const sweepStartTimeRef = useRef<number | null>(null);
  const leavingRef = useRef(false);
  const leaveStartRef = useRef(-1);
  const enterTimerRef = useRef<number | null>(null);
  const onIntroStartRef = useRef(onIntroStart);
  onIntroStartRef.current = onIntroStart;
  const onSectorUnlockRef = useRef(onSectorUnlock);
  onSectorUnlockRef.current = onSectorUnlock;
  const onTuneReadyRef = useRef(onTuneReady);
  onTuneReadyRef.current = onTuneReady;
  const onUnlockAudioRef = useRef(onUnlockAudio);
  onUnlockAudioRef.current = onUnlockAudio;
  const onTransitionStartRef = useRef(onTransitionStart);
  onTransitionStartRef.current = onTransitionStart;
  const onWedgeHoverRef = useRef(onWedgeHover);
  onWedgeHoverRef.current = onWedgeHover;
  const onEnterRef = useRef(onEnter);
  onEnterRef.current = onEnter;

  const [ignited, setIgnited] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const triggerEnter = () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    leaveStartRef.current = performance.now();
    setLeaving(true);
    onTransitionStartRef.current?.();
    enterTimerRef.current = window.setTimeout(() => onEnterRef.current(), 520);
  };

  const igniteOrEnter = () => {
    if (!ignitedRef.current) {
      ignitedRef.current = true;
      sweepStartTimeRef.current = performance.now();
      setIgnited(true);
      onUnlockAudioRef.current?.();
      return;
    }
    if (
      sweepStartTimeRef.current !== null &&
      performance.now() - sweepStartTimeRef.current >= 420
    ) {
      triggerEnter();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const thumbCache = new Map<string, HTMLCanvasElement>();
    let cacheDirty = true;

    const staticMosaicCanvas = document.createElement('canvas');
    const staticMosaicCtx = staticMosaicCanvas.getContext('2d');
    const centerDiscCanvas = document.createElement('canvas');
    const centerDiscCtx = centerDiscCanvas.getContext('2d');

    for (const pair of GATE_WEDGE_PAIRS) {
      for (const src of pair) {
        if (!thumbCache.has(src)) {
          const img = new Image();
          img.onload = () => {
            const thumb = makeScaledThumb(img);
            if (thumb) {
              thumbCache.set(src, thumb);
              cacheDirty = true;
            }
          };
          img.src = src;
        }
      }
    }

    const step = (Math.PI * 2) / SPOKES;
    const sweepDuration = 2500;
    const startTime = performance.now();
    let prevNow = startTime;

    const unlockTimes = new Float32Array(SPOKES).fill(-1);
    const glow = new Float32Array(SPOKES).fill(0);
    const zoom = new Float32Array(SPOKES).fill(1);

    const nodeCount = SPOKES * RINGS;
    const angOff = new Float32Array(nodeCount);
    const angVel = new Float32Array(nodeCount);
    const radOff = new Float32Array(nodeCount);
    const radVel = new Float32Array(nodeCount);
    const targetAng = new Float32Array(nodeCount);
    const targetRad = new Float32Array(nodeCount);
    const wx = new Float32Array(nodeCount);
    const wy = new Float32Array(nodeCount);
    const baseRadii = new Float32Array(RINGS);

    let cachedW = 0;
    let cachedH = 0;
    let cachedDpr = 1;
    let introSoundFired = false;
    let tunedFired = false;
    let autoEnterFired = false;
    let raf = 0;
    let disposed = false;

    const nIdx = (s: number, k: number) => s * RINGS + k;

    // Smooth Catmull-Rom -> cubic Bezier passing cleanly through every node 0..7
    const traceSpokeForward = (s: number, moveFirst: boolean) => {
      const i0 = nIdx(s, 0);
      if (moveFirst) ctx.moveTo(wx[i0], wy[i0]);
      else ctx.lineTo(wx[i0], wy[i0]);

      for (let k = 0; k < RINGS - 1; k++) {
        const pPrev = nIdx(s, k > 0 ? k - 1 : 0);
        const p0 = nIdx(s, k);
        const p1 = nIdx(s, k + 1);
        const pNext = nIdx(s, k + 2 < RINGS ? k + 2 : RINGS - 1);

        const cp1x = wx[p0] + (wx[p1] - wx[pPrev]) / 6;
        const cp1y = wy[p0] + (wy[p1] - wy[pPrev]) / 6;
        const cp2x = wx[p1] - (wx[pNext] - wx[p0]) / 6;
        const cp2y = wy[p1] - (wy[pNext] - wy[p0]) / 6;
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, wx[p1], wy[p1]);
      }
    };

    const traceSpokeReverse = (s: number) => {
      const last = nIdx(s, RINGS - 1);
      ctx.lineTo(wx[last], wy[last]);
      for (let k = RINGS - 1; k > 0; k--) {
        const pNext = nIdx(s, k < RINGS - 1 ? k + 1 : RINGS - 1);
        const p0 = nIdx(s, k);
        const p1 = nIdx(s, k - 1);
        const pPrev = nIdx(s, k - 2 >= 0 ? k - 2 : 0);

        const cp1x = wx[p0] + (wx[p1] - wx[pNext]) / 6;
        const cp1y = wy[p0] + (wy[p1] - wy[pNext]) / 6;
        const cp2x = wx[p1] - (wx[pPrev] - wx[p0]) / 6;
        const cp2y = wy[p1] - (wy[pPrev] - wy[p0]) / 6;
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, wx[p1], wy[p1]);
      }
    };

    const drawThumbInWedge = (
      targetCtx: CanvasRenderingContext2D,
      i: number,
      thumb: HTMLCanvasElement | undefined,
      cx: number,
      cy: number,
      minDim: number,
      rSpokeStart: number,
      w: number,
      h: number,
      alpha: number,
      scaleMul: number
    ) => {
      targetCtx.fillStyle = i % 2 === 0 ? '#0b0e15' : '#0d111a';
      targetCtx.fillRect(0, 0, w, h);
      if (!thumb || thumb.width <= 0) return;

      const midA = -Math.PI / 2 + i * step;
      const distEdge = edgeDist(midA, cx, cy, w, h);
      const focusR = rSpokeStart + Math.max(90, distEdge - rSpokeStart) * 0.48;
      const ix = cx + Math.cos(midA) * focusR;
      const iy = cy + Math.sin(midA) * focusR;

      const minCover = Math.max(distEdge * 0.88, minDim * 0.58) * scaleMul;
      const aspect = thumb.width / thumb.height;
      let drawW = minCover * aspect;
      let drawH = minCover;
      if (drawW < minCover) {
        drawW = minCover;
        drawH = drawW / aspect;
      }

      targetCtx.globalAlpha = alpha;
      targetCtx.drawImage(thumb, ix - drawW * 0.5, iy - drawH * 0.5, drawW, drawH);
      targetCtx.globalAlpha = 1;
    };

    const rebuildStaticLayers = (w: number, h: number, dpr: number) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const minDim = Math.min(w, h);
      const maxR = Math.hypot(cx, cy) + 36;
      const rTickInner = Math.max(115, minDim * 0.285);
      const rTickMinor = rTickInner + Math.max(7, minDim * 0.011);
      const rTickMajor = rTickInner + Math.max(14, minDim * 0.02);
      const rLabel = rTickMajor + Math.max(18, minDim * 0.03);
      const rSpokeStart = rLabel + 10;

      // 1. Pre-render dimmed static mosaic once
      staticMosaicCanvas.width = Math.floor(w * dpr);
      staticMosaicCanvas.height = Math.floor(h * dpr);
      if (staticMosaicCtx) {
        staticMosaicCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        staticMosaicCtx.fillStyle = '#090c12';
        staticMosaicCtx.fillRect(0, 0, w, h);

        for (let i = 0; i < SPOKES; i++) {
          const midA = -Math.PI / 2 + i * step;
          const a0 = midA - step * 0.52;
          const a1 = midA + step * 0.52;
          staticMosaicCtx.save();
          staticMosaicCtx.beginPath();
          staticMosaicCtx.arc(cx, cy, maxR, a0, a1);
          staticMosaicCtx.arc(cx, cy, rSpokeStart - 6, a1, a0, true);
          staticMosaicCtx.closePath();
          staticMosaicCtx.clip();

          const thumb = thumbCache.get(GATE_WEDGE_PAIRS[i % GATE_WEDGE_PAIRS.length][0]);
          drawThumbInWedge(staticMosaicCtx, i, thumb, cx, cy, minDim, rSpokeStart, w, h, 0.20, 1.0);
          staticMosaicCtx.restore();
        }
      }

      // 2. Pre-render dark center disc vignette + batched 144 dial ticks once
      centerDiscCanvas.width = Math.floor(w * dpr);
      centerDiscCanvas.height = Math.floor(h * dpr);
      if (centerDiscCtx) {
        centerDiscCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        centerDiscCtx.clearRect(0, 0, w, h);

        const grad = centerDiscCtx.createRadialGradient(cx, cy, rTickInner * 0.85, cx, cy, rSpokeStart + 14);
        grad.addColorStop(0, '#090c12');
        grad.addColorStop(0.84, 'rgba(9, 12, 18, 0.98)');
        grad.addColorStop(1, 'rgba(9, 12, 18, 0)');
        centerDiscCtx.fillStyle = grad;
        centerDiscCtx.beginPath();
        centerDiscCtx.arc(cx, cy, rSpokeStart + 14, 0, Math.PI * 2);
        centerDiscCtx.fill();

        const totalTicks = 144;
        centerDiscCtx.strokeStyle = 'rgba(242, 242, 239, 0.26)';
        centerDiscCtx.lineWidth = 1;
        centerDiscCtx.beginPath();
        for (let i = 0; i < totalTicks; i++) {
          if (i % 12 === 0) continue;
          const a = -Math.PI / 2 + (i / totalTicks) * Math.PI * 2;
          centerDiscCtx.moveTo(cx + Math.cos(a) * rTickInner, cy + Math.sin(a) * rTickInner);
          centerDiscCtx.lineTo(cx + Math.cos(a) * rTickMinor, cy + Math.sin(a) * rTickMinor);
        }
        centerDiscCtx.stroke();

        centerDiscCtx.strokeStyle = 'rgba(242, 242, 239, 0.62)';
        centerDiscCtx.lineWidth = 1.4;
        centerDiscCtx.beginPath();
        for (let i = 0; i < totalTicks; i += 12) {
          const a = -Math.PI / 2 + (i / totalTicks) * Math.PI * 2;
          centerDiscCtx.moveTo(cx + Math.cos(a) * rTickInner, cy + Math.sin(a) * rTickInner);
          centerDiscCtx.lineTo(cx + Math.cos(a) * rTickMajor, cy + Math.sin(a) * rTickMajor);
        }
        centerDiscCtx.stroke();
      }
    };

    const drawFrame = (now: number) => {
      if (disposed) return;

      const rawDt = (now - prevNow) * 0.001;
      prevNow = now;
      const dt = Math.min(0.032, Math.max(0.004, rawDt));

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w !== cachedW || h !== cachedH || dpr !== cachedDpr || cacheDirty) {
        cachedW = w;
        cachedH = h;
        cachedDpr = dpr;
        cacheDirty = false;
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        rebuildStaticLayers(w, h, dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const minDim = Math.min(w, h);
      const maxR = Math.hypot(cx, cy) + 36;

      const rTickInner = Math.max(115, minDim * 0.285);
      const rTickMajor = rTickInner + Math.max(14, minDim * 0.02);
      const rLabel = rTickMajor + Math.max(18, minDim * 0.03);
      const rDot = rLabel;
      const rSpokeStart = rDot + 10;
      const rArcText = rTickInner - Math.max(22, minDim * 0.036);
      radiusThresholdRef.current = rTickInner * 0.88;

      baseRadii[0] = rSpokeStart;
      baseRadii[1] = rSpokeStart + minDim * 0.06;
      baseRadii[2] = rSpokeStart + minDim * 0.145;
      baseRadii[3] = rSpokeStart + minDim * 0.245;
      baseRadii[4] = rSpokeStart + minDim * 0.36;
      baseRadii[5] = rSpokeStart + minDim * 0.49;
      baseRadii[6] = rSpokeStart + minDim * 0.65;
      baseRadii[7] = maxR + 24;

      const sweepStarted = ignitedRef.current && sweepStartTimeRef.current !== null;
      const elapsed = sweepStarted
        ? motionEnabled
          ? Math.max(0, now - (sweepStartTimeRef.current ?? now))
          : sweepDuration + 600
        : -1;
      const sweepDone = sweepStarted && elapsed >= sweepDuration;
      const sweepP = !sweepStarted ? 0 : sweepDone ? 1 : easeInOutCubic(elapsed / sweepDuration);
      const sweepAngle = -Math.PI / 2 + sweepP * Math.PI * 2;

      if (sweepStarted && !introSoundFired) {
        introSoundFired = true;
        onIntroStartRef.current?.();
      }

      if (sweepStarted && !tunedFired && elapsed >= 2100) {
        tunedFired = true;
        tunedRef.current = true;
        onTuneReadyRef.current?.();
      }

      if (sweepStarted && !autoEnterFired && elapsed >= sweepDuration + 420) {
        autoEnterFired = true;
        triggerEnter();
      }

      if (sweepStarted) {
        for (let i = 0; i < SPOKES; i++) {
          if (sweepDone || sweepP * SPOKES >= i + 0.15) {
            if (unlockTimes[i] < 0) {
              unlockTimes[i] = now;
              if (!sweepDone) {
                onSectorUnlockRef.current?.(i);
              }
            }
          }
        }
      }

      // Exponentially smooth pointer input so mouse sweeping never jitters springs
      const rawPtr = rawPtrRef.current;
      const sPtr = smoothPtrRef.current;
      if (rawPtr.inside) {
        const alpha = 1 - Math.exp(-22 * dt);
        if (!sPtr.inside) {
          sPtr.x = rawPtr.x;
          sPtr.y = rawPtr.y;
          sPtr.vx = 0;
          sPtr.vy = 0;
          sPtr.inside = true;
        } else {
          const oldX = sPtr.x;
          const oldY = sPtr.y;
          sPtr.x += (rawPtr.x - sPtr.x) * alpha;
          sPtr.y += (rawPtr.y - sPtr.y) * alpha;
          sPtr.vx = Math.max(-2200, Math.min(2200, (sPtr.x - oldX) / dt));
          sPtr.vy = Math.max(-2200, Math.min(2200, (sPtr.y - oldY) / dt));
        }
      } else {
        sPtr.inside = false;
        sPtr.vx *= Math.exp(-12 * dt);
        sPtr.vy *= Math.exp(-12 * dt);
      }

      const hoverIdx = hoveredWedgeRef.current;
      const autoIdx = sweepDone ? Math.floor((elapsed - sweepDuration) / 2400) % SPOKES : -1;
      const activeIdx = hoverIdx >= 0 ? hoverIdx : autoIdx;

      // dt-normalized smooth glow & zoom interpolation
      const glowEase = 1 - Math.exp(-(sweepDone ? 8.5 : 14) * dt);
      const zoomEase = 1 - Math.exp(-6.0 * dt);
      for (let i = 0; i < SPOKES; i++) {
        let targetGlow = 0;
        let targetZoom = 1.0;

        if (unlockTimes[i] >= 0) {
          const age = Math.max(0, now - unlockTimes[i]);
          if (!sweepDone) {
            targetGlow = Math.max(0, 1 - age / 650) * 0.88;
            targetZoom = 1.0 + targetGlow * 0.03;
          } else if (i === hoverIdx) {
            targetGlow = 1.0;
            targetZoom = 1.06;
          } else if (hoverIdx < 0 && i === autoIdx) {
            targetGlow = 0.82;
            targetZoom = 1.035;
          }
        }

        glow[i] += (targetGlow - glow[i]) * glowEase;
        zoom[i] += (targetZoom - zoom[i]) * zoomEase;
      }

      // Compute elastic spiderweb spring targets
      targetAng.fill(0);
      targetRad.fill(0);

      if (motionEnabled) {
        // Gentle continuous organic breeze across free silk rings
        for (let s = 0; s < SPOKES; s++) {
          for (let k = 1; k < RINGS; k++) {
            const id = nIdx(s, k);
            const frac = k / (RINGS - 1);
            targetAng[id] += Math.sin(now * 0.0012 + s * 0.78 + k * 0.75) * 0.0055 * frac;
            targetRad[id] += Math.cos(now * 0.001 + s * 0.92 + k * 0.6) * 4.2 * frac;
          }
        }

        // Smooth tangential bow deformation on lit/hovered wedges + connected neighbor web pull
        for (let i = 0; i < SPOKES; i++) {
          const g = glow[i];
          if (g < 0.01) continue;
          const sL = i;
          const sR = (i + 1) % SPOKES;
          const sPrev = (i + SPOKES - 1) % SPOKES;
          const sNext = (i + 2) % SPOKES;
          const maxSpread = i === hoverIdx ? 0.094 : 0.052;
          const maxRadFlex = i === hoverIdx ? 15 : 8;

          for (let k = 1; k < RINGS; k++) {
            const t = k / (RINGS - 1);
            const bow = Math.pow(Math.sin(t * Math.PI * 0.88), 1.35);
            const spread = maxSpread * g * bow;
            targetAng[nIdx(sL, k)] -= spread;
            targetAng[nIdx(sR, k)] += spread;
            targetAng[nIdx(sPrev, k)] -= spread * 0.25;
            targetAng[nIdx(sNext, k)] += spread * 0.25;
            targetRad[nIdx(sL, k)] += maxRadFlex * g * bow;
            targetRad[nIdx(sR, k)] += maxRadFlex * g * bow;
          }
        }

        // Continuous Gaussian cursor silk tension & smoothed velocity impulse
        if (sPtr.inside) {
          const ptrAng = Math.atan2(sPtr.y - cy, sPtr.x - cx);
          const ptrDist = Math.hypot(sPtr.x - cx, sPtr.y - cy);
          for (let s = 0; s < SPOKES; s++) {
            const baseA = -Math.PI / 2 + (s - 0.5) * step;
            const dA = Math.atan2(Math.sin(ptrAng - baseA), Math.cos(ptrAng - baseA));
            const angFalloff = Math.exp(-(dA * dA) / 0.14);
            if (angFalloff < 0.02) continue;

            for (let k = 1; k < RINGS - 1; k++) {
              const id = nIdx(s, k);
              const dR = ptrDist - baseRadii[k];
              const radFalloff = Math.exp(-(dR * dR) / 24000);
              const inf = angFalloff * radFalloff;
              targetAng[id] += Math.max(-0.045, Math.min(0.045, dA * 0.3)) * inf;
              targetRad[id] += Math.max(-18, Math.min(18, dR * 0.22)) * inf;
              const tangVel = -Math.sin(baseA) * sPtr.vx + Math.cos(baseA) * sPtr.vy;
              angVel[id] += Math.max(-0.35, Math.min(0.35, tangVel * 0.00014)) * inf;
            }
          }
        }
      }

      // Integrate continuous harmonic spring ODEs (independent of display refresh rate)
      const omega = 10.5;
      const omegaSq = omega * omega;
      const damp = 2 * 0.78 * omega;

      for (let s = 0; s < SPOKES; s++) {
        const baseA = -Math.PI / 2 + (s - 0.5) * step;
        for (let k = 0; k < RINGS; k++) {
          const id = nIdx(s, k);
          if (k === 0) {
            angOff[id] = 0;
            radOff[id] = 0;
          } else {
            const clampedAngT = Math.max(-0.14, Math.min(0.14, targetAng[id]));
            const clampedRadT = Math.max(-24, Math.min(28, targetRad[id]));
            const aAcc = omegaSq * (clampedAngT - angOff[id]) - damp * angVel[id];
            angVel[id] += aAcc * dt;
            angOff[id] += angVel[id] * dt;

            const rAcc = omegaSq * (clampedRadT - radOff[id]) - damp * radVel[id];
            radVel[id] += rAcc * dt;
            radOff[id] += radVel[id] * dt;
          }
          const finalA = baseA + angOff[id];
          const finalR = baseRadii[k] + radOff[id];
          wx[id] = cx + Math.cos(finalA) * finalR;
          wy[id] = cy + Math.sin(finalA) * finalR;
        }
      }

      // 1. Background wedges: blit cached dimmed mosaic in 1 drawImage once sweep finishes,
      //    then clip+draw ONLY glowing wedges (> 0.015) on top for locked 60-120 FPS performance
      if (sweepDone) {
        ctx.drawImage(staticMosaicCanvas, 0, 0, w, h);
      } else {
        ctx.fillStyle = '#090c12';
        ctx.fillRect(0, 0, w, h);
      }

      for (let i = 0; i < SPOKES; i++) {
        if (unlockTimes[i] < 0) continue;
        const g = glow[i];
        if (sweepDone && g <= 0.015 && !(i === 0 && activeIdx !== 0)) continue;

        const revAge = motionEnabled ? Math.min(1, (now - unlockTimes[i]) / 320) : 1;
        const sL = i;
        const sR = (i + 1) % SPOKES;

        ctx.save();
        ctx.beginPath();
        traceSpokeForward(sL, true);
        const a5L = Math.atan2(wy[nIdx(sL, RINGS - 1)] - cy, wx[nIdx(sL, RINGS - 1)] - cx);
        const a5R = Math.atan2(wy[nIdx(sR, RINGS - 1)] - cy, wx[nIdx(sR, RINGS - 1)] - cx);
        ctx.arc(cx, cy, maxR + 28, a5L, a5R, false);
        traceSpokeReverse(sR);
        ctx.arc(cx, cy, rSpokeStart, -Math.PI / 2 + (sR - 0.5) * step, -Math.PI / 2 + (sL - 0.5) * step, true);
        ctx.closePath();
        ctx.clip();

        const pair = GATE_WEDGE_PAIRS[i % GATE_WEDGE_PAIRS.length];
        const useAlt =
          i === hoverIdx
            ? Math.floor(Math.max(0, now - hoverStartRef.current) / 2400) % 2 === 1
            : false;
        const thumb = thumbCache.get(useAlt ? pair[1] : pair[0]);
        drawThumbInWedge(
          ctx,
          i,
          thumb,
          cx,
          cy,
          minDim,
          rSpokeStart,
          w,
          h,
          revAge * (0.20 + g * 0.80),
          zoom[i]
        );

        if (sweepDone && i === 0 && activeIdx !== 0) {
          const warm = ctx.createRadialGradient(cx, cy - rLabel, 8, cx, cy - rSpokeStart - 40, minDim * 0.24);
          warm.addColorStop(0, 'rgba(251, 94, 40, 0.14)');
          warm.addColorStop(1, 'rgba(9, 12, 18, 0)');
          ctx.fillStyle = warm;
          ctx.fillRect(0, 0, w, h);
        }

        ctx.restore();
      }

      // 2. Batched dimmed catenary spiral silk threads (1 single stroke call!)
      ctx.beginPath();
      for (let i = 0; i < SPOKES; i++) {
        if (unlockTimes[i] < 0 || glow[i] > 0.12) continue;
        const sL = i;
        const sR = (i + 1) % SPOKES;
        for (let k = 1; k <= 5; k++) {
          const pL = nIdx(sL, k);
          const pR = nIdx(sR, k);
          const mx = (wx[pL] + wx[pR]) * 0.5;
          const my = (wy[pL] + wy[pR]) * 0.5;
          ctx.moveTo(wx[pL], wy[pL]);
          ctx.quadraticCurveTo(mx + (cx - mx) * 0.044, my + (cy - my) * 0.044, wx[pR], wy[pR]);
        }
      }
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.09)';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // 3. Illuminated catenary spiral threads inside active/glowing wedges + warm pointer shimmer
      for (let i = 0; i < SPOKES; i++) {
        const g = glow[i];
        if (unlockTimes[i] < 0 || g <= 0.12) continue;
        const sL = i;
        const sR = (i + 1) % SPOKES;
        const sagFactor = 0.044 - g * 0.015;

        for (let k = 1; k <= 5; k++) {
          const pL = nIdx(sL, k);
          const pR = nIdx(sR, k);
          const mx = (wx[pL] + wx[pR]) * 0.5;
          const my = (wy[pL] + wy[pR]) * 0.5;
          const ptrNear = sPtr.inside ? Math.max(0, 1 - Math.hypot(sPtr.x - mx, sPtr.y - my) / 170) : 0;

          ctx.beginPath();
          ctx.moveTo(wx[pL], wy[pL]);
          ctx.quadraticCurveTo(mx + (cx - mx) * sagFactor, my + (cy - my) * sagFactor, wx[pR], wy[pR]);
          if (ptrNear > 0.25 && i === hoverIdx) {
            ctx.strokeStyle = `rgba(251, 140, 96, ${0.24 + ptrNear * 0.38})`;
          } else {
            ctx.strokeStyle = `rgba(242, 242, 239, ${0.12 + g * 0.44})`;
          }
          ctx.lineWidth = g > 0.25 ? 1.15 : 0.9;
          ctx.stroke();
        }
      }

      // 4. Batched dimmed radial silk spokes (1 single stroke — faintly visible in standby too!)
      ctx.beginPath();
      for (let s = 0; s < SPOKES; s++) {
        if (sweepStarted && unlockTimes[s] < 0 && unlockTimes[(s + SPOKES - 1) % SPOKES] < 0) continue;
        const adjGlow = Math.max(glow[s], glow[(s + SPOKES - 1) % SPOKES]);
        if (adjGlow > 0.14) continue;
        traceSpokeForward(s, true);
      }
      ctx.strokeStyle = sweepStarted ? 'rgba(242, 242, 239, 0.14)' : 'rgba(242, 242, 239, 0.055)';
      ctx.lineWidth = 0.95;
      ctx.stroke();

      // 5. Glowing active radial silk spokes + luminous silk dew knot joints
      for (let s = 0; s < SPOKES; s++) {
        if (unlockTimes[s] < 0 && unlockTimes[(s + SPOKES - 1) % SPOKES] < 0) continue;
        const adjGlow = Math.max(glow[s], glow[(s + SPOKES - 1) % SPOKES]);
        if (adjGlow <= 0.14) continue;

        ctx.beginPath();
        traceSpokeForward(s, true);
        ctx.strokeStyle = `rgba(242, 242, 239, ${adjGlow * 0.14})`;
        ctx.lineWidth = 3.6;
        ctx.stroke();

        ctx.beginPath();
        traceSpokeForward(s, true);
        ctx.strokeStyle = `rgba(242, 242, 239, ${0.18 + adjGlow * 0.74})`;
        ctx.lineWidth = 1.35;
        ctx.stroke();

        if (adjGlow > 0.26) {
          ctx.fillStyle = `rgba(242, 242, 239, ${adjGlow * 0.88})`;
          ctx.beginPath();
          for (let k = 1; k <= 5; k++) {
            const id = nIdx(s, k);
            ctx.moveTo(wx[id] + 1.65, wy[id]);
            ctx.arc(wx[id], wy[id], 1.65, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      }

      // 6. Blit pre-rendered dark center disc + 144 dial ticks (or partial progressive during sweep)
      if (sweepDone) {
        ctx.drawImage(centerDiscCanvas, 0, 0, w, h);
      } else {
        const grad = ctx.createRadialGradient(cx, cy, rTickInner * 0.85, cx, cy, rSpokeStart + 14);
        grad.addColorStop(0, '#090c12');
        grad.addColorStop(0.84, 'rgba(9, 12, 18, 0.98)');
        grad.addColorStop(1, 'rgba(9, 12, 18, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, rSpokeStart + 14, 0, Math.PI * 2);
        ctx.fill();

        const totalTicks = 144;
        const rTickMinor = rTickInner + Math.max(7, minDim * 0.011);
        for (let i = 0; i < totalTicks; i++) {
          const wedgeIdx = Math.floor(((i + 6) % totalTicks) / 12);
          const lit = !sweepStarted ? false : unlockTimes[wedgeIdx] >= 0;
          if (sweepStarted && !lit) continue;
          const a = -Math.PI / 2 + (i / totalTicks) * Math.PI * 2;
          const isMajor = i % 12 === 0;
          ctx.strokeStyle = !sweepStarted
            ? isMajor
              ? 'rgba(242, 242, 239, 0.34)'
              : 'rgba(242, 242, 239, 0.13)'
            : isMajor
              ? 'rgba(242, 242, 239, 0.62)'
              : 'rgba(242, 242, 239, 0.26)';
          ctx.lineWidth = isMajor ? 1.4 : 1;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * rTickInner, cy + Math.sin(a) * rTickInner);
          ctx.lineTo(cx + Math.cos(a) * (isMajor ? rTickMajor : rTickMinor), cy + Math.sin(a) * (isMajor ? rTickMajor : rTickMinor));
          ctx.stroke();
        }
      }

      // 7. 12 perimeter boundary dots pinned cleanly at spoke roots
      for (let s = 0; s < SPOKES; s++) {
        if (unlockTimes[s] < 0 && unlockTimes[(s + SPOKES - 1) % SPOKES] < 0) continue;
        const aBound = -Math.PI / 2 + (s - 0.5) * step;
        const lit = Math.max(glow[s], glow[(s + SPOKES - 1) % SPOKES]) > 0.22;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(aBound) * rDot, cy + Math.sin(aBound) * rDot, lit ? 2.2 : 1.5, 0, Math.PI * 2);
        ctx.fillStyle = lit ? 'rgba(242, 242, 239, 0.96)' : 'rgba(242, 242, 239, 0.36)';
        ctx.fill();
      }

      // 8. 12 tangent discipline labels centered inside each wedge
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

      // 9. Curved orange ignition / tune-in arc beneath 12 o'clock orb
      if (!sweepStarted || elapsed >= 2250) {
        const tuneAge = !sweepStarted ? 1 : motionEnabled ? Math.min(1, (elapsed - 2250) / 700) : 1;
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

      // 10. Vermilion orb & expanding concentric sonar rings at 12 o'clock (or sweeping perimeter)
      const orbAngle = !sweepStarted || sweepDone ? -Math.PI / 2 : sweepAngle;
      const orbTrackR = (rTickInner + rTickMajor) * 0.52;
      const ox = cx + Math.cos(orbAngle) * orbTrackR;
      const oy = cy + Math.sin(orbAngle) * orbTrackR;

      if ((!sweepStarted || sweepDone) && motionEnabled) {
        const pulseOrigin = sweepStarted ? elapsed - sweepDuration : now - startTime;
        for (let k = 0; k < 2; k++) {
          const phase = (pulseOrigin * 0.00072 + k * 0.5) % 1;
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

      // Iris portal warp-out flare during 520ms exit transition
      if (leaveStartRef.current >= 0 && motionEnabled) {
        const leaveP = Math.min(1, Math.max(0, (now - leaveStartRef.current) / 520));
        const leaveEase = 1 - Math.pow(1 - leaveP, 3);
        const portalR = rTickInner + (maxR - rTickInner) * leaveEase;
        const flareAlpha = 1 - leaveP * 0.72;

        ctx.strokeStyle = `rgba(251, 94, 40, ${(flareAlpha * 0.9).toFixed(3)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cx, cy, portalR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(242, 242, 239, ${(flareAlpha * 0.45).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(40, portalR * 0.78), 0, Math.PI * 2);
        ctx.stroke();
      }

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

    if (!ignitedRef.current) {
      hoveredWedgeRef.current = -1;
      rawPtrRef.current = { x: e.clientX, y: e.clientY, inside: true };
      return;
    }

    if (dist < radiusThresholdRef.current) {
      hoveredWedgeRef.current = -1;
      rawPtrRef.current = { x: e.clientX, y: e.clientY, inside: false };
      return;
    }

    rawPtrRef.current = { x: e.clientX, y: e.clientY, inside: true };

    const step = (Math.PI * 2) / SPOKES;
    let rel = Math.atan2(dy, dx) - (-Math.PI / 2 - step * 0.5);
    rel = ((rel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const idx = Math.floor(rel / step) % SPOKES;

    if (idx !== hoveredWedgeRef.current) {
      hoveredWedgeRef.current = idx;
      hoverStartRef.current = performance.now();
      onWedgeHoverRef.current?.(idx);
    }
  };

  // Global keyboard & scroll-down entry support while IntroGate is open
  useEffect(() => {
    tunedRef.current = !motionEnabled;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Escape') return;
      const activeEl = document.activeElement;
      if (activeEl && activeEl.closest('.dock')) return;
      e.preventDefault();
      igniteOrEnter();
    };
    const handleWheel = (e: WheelEvent) => {
      if (!tunedRef.current) return;
      if (e.deltaY > 28) {
        igniteOrEnter();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('wheel', handleWheel);
      if (enterTimerRef.current !== null) {
        window.clearTimeout(enterTimerRef.current);
      }
    };
  }, [motionEnabled]);

  const handleGateClick = () => {
    igniteOrEnter();
  };

  return (
    <div
      className={`gate${leaving ? ' is-leaving' : ''}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        hoveredWedgeRef.current = -1;
        rawPtrRef.current = { x: -999, y: -999, inside: false };
      }}
      onClick={handleGateClick}
      role="button"
      tabIndex={0}
      aria-label={`${tuneInLabel} — ${hintLabel}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          igniteOrEnter();
        }
      }}
    >
      <canvas ref={canvasRef} className="gate__canvas" aria-hidden="true" />
      <div className="gate__wordmark">
        <div className="gate__name">
          {PROFILE.firstName} <strong>{PROFILE.lastName}</strong>
        </div>
        {!ignited && !leaving && (
          <div className="gate__subhint">{hintLabel}</div>
        )}
      </div>
      {audioBlocked && !leaving && audioHintLabel ? null : null}
    </div>
  );
};
