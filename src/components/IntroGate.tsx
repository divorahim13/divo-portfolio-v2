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
const RINGS = 6; // k=0 pinned at dial dot, k=1..4 spiderweb spiral rings, k=5 off-screen edge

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
  const pointerRef = useRef({ x: -999, y: -999, vx: 0, vy: 0, inside: false });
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

    const step = (Math.PI * 2) / SPOKES;
    const sweepDuration = 2500;
    const startTime = performance.now();
    const unlockTimes = new Float32Array(SPOKES).fill(-1);
    const glow = new Float32Array(SPOKES).fill(0);
    const zoom = new Float32Array(SPOKES).fill(1);

    // Polar elastic spiderweb mesh buffers (zero per-frame heap allocations)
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

    let tunedFired = false;
    let raf = 0;
    let disposed = false;

    const nIdx = (s: number, k: number) => s * RINGS + k;

    const traceSpokeForward = (s: number, moveFirst: boolean) => {
      const i0 = nIdx(s, 0);
      const i1 = nIdx(s, 1);
      if (moveFirst) ctx.moveTo(wx[i0], wy[i0]);
      else ctx.lineTo(wx[i0], wy[i0]);

      ctx.lineTo((wx[i0] + wx[i1]) * 0.5, (wy[i0] + wy[i1]) * 0.5);
      for (let k = 1; k < RINGS - 1; k++) {
        const cur = nIdx(s, k);
        const nxt = nIdx(s, k + 1);
        if (k < RINGS - 2) {
          ctx.quadraticCurveTo(wx[cur], wy[cur], (wx[cur] + wx[nxt]) * 0.5, (wy[cur] + wy[nxt]) * 0.5);
        } else {
          ctx.quadraticCurveTo(wx[cur], wy[cur], wx[nxt], wy[nxt]);
        }
      }
    };

    const traceSpokeReverse = (s: number) => {
      const last = nIdx(s, RINGS - 1);
      const prev = nIdx(s, RINGS - 2);
      ctx.lineTo(wx[last], wy[last]);
      ctx.lineTo((wx[last] + wx[prev]) * 0.5, (wy[last] + wy[prev]) * 0.5);
      for (let k = RINGS - 2; k >= 1; k--) {
        const cur = nIdx(s, k);
        const dst = nIdx(s, k - 1);
        if (k > 1) {
          ctx.quadraticCurveTo(wx[cur], wy[cur], (wx[cur] + wx[dst]) * 0.5, (wy[cur] + wy[dst]) * 0.5);
        } else {
          ctx.quadraticCurveTo(wx[cur], wy[cur], wx[dst], wy[dst]);
        }
      }
    };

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
      const maxR = Math.hypot(cx, cy) + 36;

      const rTickInner = Math.max(115, minDim * 0.285);
      const rTickMinor = rTickInner + Math.max(7, minDim * 0.011);
      const rTickMajor = rTickInner + Math.max(14, minDim * 0.02);
      const rLabel = rTickMajor + Math.max(18, minDim * 0.03);
      const rDot = rLabel;
      const rSpokeStart = rDot + 10;
      const rArcText = rTickInner - Math.max(22, minDim * 0.036);
      radiusThresholdRef.current = rTickInner * 0.88;

      baseRadii[0] = rSpokeStart;
      baseRadii[1] = rSpokeStart + minDim * 0.085;
      baseRadii[2] = rSpokeStart + minDim * 0.19;
      baseRadii[3] = rSpokeStart + minDim * 0.315;
      baseRadii[4] = rSpokeStart + minDim * 0.46;
      baseRadii[5] = maxR + 18;

      const elapsed = motionEnabled ? now - startTime : 4200;
      const sweepDone = elapsed >= sweepDuration;
      const sweepP = sweepDone ? 1 : easeInOutCubic(elapsed / sweepDuration);
      const sweepAngle = -Math.PI / 2 + sweepP * Math.PI * 2;

      if (!tunedFired && elapsed >= 2100) {
        tunedFired = true;
        onTuneReadyRef.current?.();
      }

      for (let i = 0; i < SPOKES; i++) {
        if (sweepDone || sweepP * SPOKES >= i + 0.15) {
          if (unlockTimes[i] < 0) unlockTimes[i] = now;
        }
      }

      const hoverIdx = hoveredWedgeRef.current;
      const autoIdx = sweepDone ? Math.floor((elapsed - sweepDuration) / 2400) % SPOKES : -1;
      const activeIdx = hoverIdx >= 0 ? hoverIdx : autoIdx;

      // Update per-wedge illumination glow & artwork zoom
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

        const lerpRate = sweepDone ? 0.12 : 0.22;
        glow[i] += (targetGlow - glow[i]) * lerpRate;
        zoom[i] += (targetZoom - zoom[i]) * 0.1;
      }

      // Compute elastic spiderweb spring targets
      targetAng.fill(0);
      targetRad.fill(0);

      if (motionEnabled) {
        // Organic gentle idle breeze shimmer across free web rings
        for (let s = 0; s < SPOKES; s++) {
          for (let k = 1; k < RINGS; k++) {
            const id = nIdx(s, k);
            const frac = k / (RINGS - 1);
            targetAng[id] += Math.sin(now * 0.0013 + s * 0.78 + k * 0.82) * 0.006 * frac;
            targetRad[id] += Math.cos(now * 0.0011 + s * 0.92 + k * 0.65) * 4.5 * frac;
          }
        }

        // Signature skhiladze.com outward curved bow on lit/hovered wedges + connected neighbor pull
        for (let i = 0; i < SPOKES; i++) {
          const g = glow[i];
          if (g < 0.01) continue;
          const sL = i;
          const sR = (i + 1) % SPOKES;
          const sPrev = (i + SPOKES - 1) % SPOKES;
          const sNext = (i + 2) % SPOKES;
          const maxSpread = i === hoverIdx ? 0.092 : 0.052;
          const maxRadFlex = i === hoverIdx ? 15 : 8;

          for (let k = 1; k < RINGS; k++) {
            const bow = Math.sin((k / (RINGS - 1)) * Math.PI * 0.84);
            const spread = maxSpread * g * bow;
            targetAng[nIdx(sL, k)] -= spread;
            targetAng[nIdx(sR, k)] += spread;
            targetAng[nIdx(sPrev, k)] -= spread * 0.24;
            targetAng[nIdx(sNext, k)] += spread * 0.24;
            targetRad[nIdx(sL, k)] += maxRadFlex * g * bow;
            targetRad[nIdx(sR, k)] += maxRadFlex * g * bow;
          }
        }

        // Direct cursor silk pull & twang impulse when moving over outer web
        const ptr = pointerRef.current;
        if (ptr.inside) {
          const ptrAng = Math.atan2(ptr.y - cy, ptr.x - cx);
          for (let s = 0; s < SPOKES; s++) {
            const baseA = -Math.PI / 2 + (s - 0.5) * step;
            for (let k = 1; k < RINGS - 1; k++) {
              const id = nIdx(s, k);
              const rx = cx + Math.cos(baseA) * baseRadii[k];
              const ry = cy + Math.sin(baseA) * baseRadii[k];
              const d = Math.hypot(ptr.x - rx, ptr.y - ry);
              if (d < 250) {
                const inf = Math.pow(1 - d / 250, 1.8);
                const dA = Math.atan2(Math.sin(ptrAng - baseA), Math.cos(ptrAng - baseA));
                const dR = Math.hypot(ptr.x - cx, ptr.y - cy) - baseRadii[k];
                targetAng[id] += Math.max(-0.045, Math.min(0.045, dA * 0.28)) * inf;
                targetRad[id] += Math.max(-18, Math.min(18, dR * 0.22)) * inf;
                angVel[id] += Math.max(-0.004, Math.min(0.004, (ptr.vx * -Math.sin(baseA) + ptr.vy * Math.cos(baseA)) * 0.00018 * inf));
              }
            }
          }
          ptr.vx *= 0.8;
          ptr.vy *= 0.8;
        }
      }

      // Integrate springs & update world positions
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
            angVel[id] = (angVel[id] + (clampedAngT - angOff[id]) * 0.15) * 0.76;
            angOff[id] += angVel[id];
            radVel[id] = (radVel[id] + (clampedRadT - radOff[id]) * 0.15) * 0.76;
            radOff[id] += radVel[id];
          }
          const finalA = baseA + angOff[id];
          const finalR = baseRadii[k] + radOff[id];
          wx[id] = cx + Math.cos(finalA) * finalR;
          wy[id] = cy + Math.sin(finalA) * finalR;
        }
      }

      // 1. Draw 12 unlocked elastic spiderweb wedges with catenary spiral silk rings inside each
      for (let i = 0; i < SPOKES; i++) {
        if (unlockTimes[i] < 0) continue;
        const revAge = motionEnabled ? Math.min(1, (now - unlockTimes[i]) / 320) : 1;
        const midA = -Math.PI / 2 + i * step;
        const sL = i;
        const sR = (i + 1) % SPOKES;
        const g = glow[i];

        ctx.save();
        ctx.beginPath();
        traceSpokeForward(sL, true);
        const a5L = Math.atan2(wy[nIdx(sL, RINGS - 1)] - cy, wx[nIdx(sL, RINGS - 1)] - cx);
        const a5R = Math.atan2(wy[nIdx(sR, RINGS - 1)] - cy, wx[nIdx(sR, RINGS - 1)] - cx);
        ctx.arc(cx, cy, maxR + 24, a5L, a5R, false);
        traceSpokeReverse(sR);
        ctx.arc(cx, cy, rSpokeStart, -Math.PI / 2 + (sR - 0.5) * step, -Math.PI / 2 + (sL - 0.5) * step, true);
        ctx.closePath();
        ctx.clip();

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

        // Faint warm rim glow tint inside top wedge when orb rests at 12 o'clock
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

        // Catenary sagging spiderweb spiral threads (rings k = 1..4) across the wedge
        const sagFactor = 0.044 - g * 0.015;
        for (let k = 1; k < RINGS - 1; k++) {
          const pL = nIdx(sL, k);
          const pR = nIdx(sR, k);
          const mx = (wx[pL] + wx[pR]) * 0.5;
          const my = (wy[pL] + wy[pR]) * 0.5;
          // Pull control point slightly toward center (cx, cy) for authentic scalloped cobweb drape
          const ctrlX = mx + (cx - mx) * sagFactor;
          const ctrlY = my + (cy - my) * sagFactor;

          const ptr = pointerRef.current;
          const ptrNear = ptr.inside ? Math.max(0, 1 - Math.hypot(ptr.x - mx, ptr.y - my) / 170) : 0;

          ctx.beginPath();
          ctx.moveTo(wx[pL], wy[pL]);
          ctx.quadraticCurveTo(ctrlX, ctrlY, wx[pR], wy[pR]);
          if (ptrNear > 0.28 && i === hoverIdx) {
            ctx.strokeStyle = `rgba(251, 140, 96, ${0.22 + ptrNear * 0.36})`;
          } else {
            ctx.strokeStyle = `rgba(242, 242, 239, ${0.09 + g * 0.44})`;
          }
          ctx.lineWidth = g > 0.25 ? 1.15 : 0.85;
          ctx.stroke();
        }

        ctx.restore();
      }

      // 2. Curved elastic radial silk spokes (soft silk sheen + bright sharp strand + silk joint nodes)
      for (let s = 0; s < SPOKES; s++) {
        if (unlockTimes[s] < 0 && unlockTimes[(s + SPOKES - 1) % SPOKES] < 0) continue;
        const adjGlow = Math.max(glow[s], glow[(s + SPOKES - 1) % SPOKES]);

        if (adjGlow > 0.16) {
          ctx.beginPath();
          traceSpokeForward(s, true);
          ctx.strokeStyle = `rgba(242, 242, 239, ${adjGlow * 0.14})`;
          ctx.lineWidth = 3.6;
          ctx.stroke();
        }

        ctx.beginPath();
        traceSpokeForward(s, true);
        ctx.strokeStyle =
          adjGlow > 0.16
            ? `rgba(242, 242, 239, ${0.16 + adjGlow * 0.74})`
            : 'rgba(242, 242, 239, 0.14)';
        ctx.lineWidth = adjGlow > 0.24 ? 1.35 : 0.95;
        ctx.stroke();

        // Luminous silk knot joints at rings 1..4 on highlighted edges
        if (adjGlow > 0.28) {
          ctx.fillStyle = `rgba(242, 242, 239, ${adjGlow * 0.88})`;
          for (let k = 1; k < RINGS - 1; k++) {
            const id = nIdx(s, k);
            ctx.beginPath();
            ctx.arc(wx[id], wy[id], 1.65, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 3. Clean dark center disc & soft edge feather
      const centerGrad = ctx.createRadialGradient(cx, cy, rTickInner * 0.85, cx, cy, rSpokeStart + 12);
      centerGrad.addColorStop(0, '#090c12');
      centerGrad.addColorStop(0.84, 'rgba(9, 12, 18, 0.98)');
      centerGrad.addColorStop(1, 'rgba(9, 12, 18, 0)');
      ctx.fillStyle = centerGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rSpokeStart + 12, 0, Math.PI * 2);
      ctx.fill();

      // 4. 144 neutral fine radial dial ticks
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

      // 5. 12 perimeter boundary dots pinned cleanly to silk spoke anchors
      for (let s = 0; s < SPOKES; s++) {
        if (unlockTimes[s] < 0 && unlockTimes[(s + SPOKES - 1) % SPOKES] < 0) continue;
        const aBound = -Math.PI / 2 + (s - 0.5) * step;
        const lit = Math.max(glow[s], glow[(s + SPOKES - 1) % SPOKES]) > 0.22;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(aBound) * rDot, cy + Math.sin(aBound) * rDot, lit ? 2.2 : 1.5, 0, Math.PI * 2);
        ctx.fillStyle = lit ? 'rgba(242, 242, 239, 0.96)' : 'rgba(242, 242, 239, 0.36)';
        ctx.fill();
      }

      // 6. 12 tangent discipline labels centered inside each wedge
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
    const prev = pointerRef.current;
    const vx = prev.inside ? e.clientX - prev.x : 0;
    const vy = prev.inside ? e.clientY - prev.y : 0;

    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.5;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist < radiusThresholdRef.current) {
      hoveredWedgeRef.current = -1;
      pointerRef.current = { x: e.clientX, y: e.clientY, vx: 0, vy: 0, inside: false };
      return;
    }

    pointerRef.current = { x: e.clientX, y: e.clientY, vx, vy, inside: true };

    const step = (Math.PI * 2) / SPOKES;
    let rel = Math.atan2(dy, dx) - (-Math.PI / 2 - step * 0.5);
    rel = ((rel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const idx = Math.floor(rel / step) % SPOKES;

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
        pointerRef.current = { x: -999, y: -999, vx: 0, vy: 0, inside: false };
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
