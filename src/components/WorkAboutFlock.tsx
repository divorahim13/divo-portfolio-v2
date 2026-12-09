import React, { useEffect, useRef } from 'react';
import type { ScreenRect } from './HeroWorkFlock';

export interface WorkAboutPhase {
  hidingWork: boolean;
  aboutInbound: boolean;
  aboutPinnedEarly: boolean;
}

interface WorkAboutFlockProps {
  active: boolean;
  motionEnabled: boolean;
  sourceImage: string;
  progressRef: React.MutableRefObject<number>;
  srcRectRef: React.MutableRefObject<ScreenRect | null>;
  aboutStageRectRef: React.MutableRefObject<ScreenRect | null>;
  aboutCardRectRef: React.MutableRefObject<ScreenRect | null>;
  onPhaseChange?: (phase: WorkAboutPhase) => void;
  onPeelTrigger?: () => void;
}

interface FlockCell {
  c: number;
  r: number;
  u: number;
  v: number;
  peelStart: number;
  peelDur: number;
  landDelay: number;
  isSpineParticle: boolean;
  spineT: number;
  h1: number;
  h2: number;
  h3: number;
  isWarm: boolean;
  isBorderParticle: boolean;
  cardU: number;
  cardV: number;
  orbitAng: number;
  orbitRx: number;
  orbitRy: number;
  flutterPhase: number;
}

const COLS = 54;
const ROWS = 30;
const COUNT = COLS * ROWS;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
};
const quintic = (v: number) => {
  const c = clamp01(v);
  return c * c * c * (c * (c * 6 - 15) + 10);
};
const easeOutQuart = (v: number) => {
  const c = clamp01(v);
  return 1 - Math.pow(1 - c, 4);
};

const hash2 = (x: number, y: number, seed: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
};

function buildFlockCells(): FlockCell[] {
  const out: FlockCell[] = [];
  for (let r = 0; r < ROWS; r++) {
    const v = (r + 0.5) / ROWS;
    for (let c = 0; c < COLS; c++) {
      const u = (c + 0.5) / COLS;
      const h1 = hash2(c, r, 1);
      const h2 = hash2(c, r, 2);
      const h3 = hash2(c, r, 3);
      const h4 = hash2(c, r, 4);

      // Diagonal top-left -> bottom-right wave
      const diag = (c / (COLS - 1)) * 0.56 + (r / (ROWS - 1)) * 0.44;
      const peelStart = 0.09 + diag * 0.30 + h1 * 0.04;

      // ~11% stream gracefully along the S-curve spine; ~89% fan smoothly onto Chapter 01/06 card
      const isSpineParticle = c < 6;
      const isBorderParticle = !isSpineParticle && h4 < 0.28;

      let cardU = (c - 6 + 0.5) / (COLS - 6);
      let cardV = v;
      if (isBorderParticle) {
        const edge = Math.floor(h1 * 4) % 4;
        if (edge === 0) {
          cardU = h2;
          cardV = h3 * 0.05;
        } else if (edge === 1) {
          cardU = h2;
          cardV = 1 - h3 * 0.05;
        } else if (edge === 2) {
          cardU = h3 * 0.04;
          cardV = h2;
        } else {
          cardU = 1 - h3 * 0.04;
          cardV = h2;
        }
      }

      const landDelay = isSpineParticle
        ? h1 * 0.06
        : 0.02 + (cardU * 0.55 + cardV * 0.45) * 0.11 + h2 * 0.03;

      out.push({
        c,
        r,
        u,
        v,
        peelStart,
        peelDur: 0.24 + h2 * 0.05,
        landDelay,
        isSpineParticle,
        spineT: (r + h2 * 0.85) / ROWS,
        h1,
        h2,
        h3,
        isWarm: h3 < 0.16,
        isBorderParticle,
        cardU,
        cardV,
        orbitAng: h1 * Math.PI * 2,
        orbitRx: 28 + Math.pow(h2, 0.72) * 185,
        orbitRy: 16 + Math.pow(h3, 0.78) * 102,
        flutterPhase: h1 * 18.0 + h2 * 7.0,
      });
    }
  }
  return out;
}

const FLOCK_CELLS = buildFlockCells();

const setAboutRevealVar = (val: string | null) => {
  const el = document.getElementById('about');
  if (!el) return;
  if (val === null) el.style.removeProperty('--op-reveal');
  else el.style.setProperty('--op-reveal', val);
};

export const WorkAboutFlock: React.FC<WorkAboutFlockProps> = ({
  active,
  motionEnabled,
  sourceImage,
  progressRef,
  srcRectRef,
  aboutStageRectRef,
  aboutCardRectRef,
  onPhaseChange,
  onPeelTrigger,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rgbRef = useRef<{ r: Float32Array; g: Float32Array; b: Float32Array } | null>(null);
  const onPhaseChangeRef = useRef(onPhaseChange);
  const onPeelTriggerRef = useRef(onPeelTrigger);
  onPhaseChangeRef.current = onPhaseChange;
  onPeelTriggerRef.current = onPeelTrigger;

  // Sample Row 06 preview image into 54x30 RGB matching WorkSection.tsx
  useEffect(() => {
    if (!sourceImage) return;
    let cancelled = false;
    const img = new Image();
    img.src = sourceImage;

    const sample = () => {
      if (cancelled || !img.complete || img.naturalWidth <= 0) return;
      const off = document.createElement('canvas');
      off.width = COLS;
      off.height = ROWS;
      const octx = off.getContext('2d');
      if (!octx) return;

      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = Math.max(COLS / iw, ROWS / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      octx.drawImage(img, (COLS - dw) * 0.5, (ROWS - dh) * 0.5, dw, dh);

      const data = octx.getImageData(0, 0, COLS, ROWS).data;
      const rArr = new Float32Array(COUNT);
      const gArr = new Float32Array(COUNT);
      const bArr = new Float32Array(COUNT);
      for (let i = 0; i < COUNT; i++) {
        const idx = i * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const avg = (r + g + b) / 3;
        rArr[i] = Math.min(255, Math.max(0, avg + (r - avg) * 1.42));
        gArr[i] = Math.min(255, Math.max(0, avg + (g - avg) * 1.42));
        bArr[i] = Math.min(255, Math.max(0, avg + (b - avg) * 1.42));
      }
      rgbRef.current = { r: rArr, g: gArr, b: bArr };
    };

    if (img.complete && img.naturalWidth > 0) sample();
    else img.onload = sample;

    return () => {
      cancelled = true;
    };
  }, [sourceImage]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active || !motionEnabled) {
      setAboutRevealVar(null);
      onPhaseChangeRef.current?.({ hidingWork: false, aboutInbound: false, aboutPinnedEarly: false });
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let disposed = false;
    let smoothWa = clamp01(progressRef.current);
    let velWa = 0;
    let lastNow = performance.now();
    let lastHidingWork = false;
    let lastAboutInbound = false;
    let lastPinnedEarly = false;
    let lastRevealStr = '';
    let peelFired = smoothWa > 0.14;

    const emitPhase = (hidingWork: boolean, aboutInbound: boolean, aboutPinnedEarly: boolean) => {
      if (
        hidingWork !== lastHidingWork ||
        aboutInbound !== lastAboutInbound ||
        aboutPinnedEarly !== lastPinnedEarly
      ) {
        lastHidingWork = hidingWork;
        lastAboutInbound = aboutInbound;
        lastPinnedEarly = aboutPinnedEarly;
        onPhaseChangeRef.current?.({ hidingWork, aboutInbound, aboutPinnedEarly });
      }
    };

    const draw = (now: number) => {
      raf = 0;
      if (disposed) return;

      const dt = Math.min(0.033, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const targetWa = clamp01(progressRef.current);
      if (Math.abs(targetWa - smoothWa) > 0.55) {
        smoothWa = targetWa;
        velWa = 0;
      } else {
        // Critically-damped spring (C^1 continuous velocity) turns stepped mouse-wheel ticks into silky glide
        const omega = 13.5;
        const f = 1 + 2 * dt * omega;
        const oo = omega * omega;
        const hoo = dt * oo;
        const hhoo = dt * hoo;
        const detInv = 1 / (f + hhoo);
        const detPos = f * smoothWa + dt * velWa + hhoo * targetWa;
        const detVel = velWa + hoo * (targetWa - smoothWa);
        smoothWa = clamp01(detPos * detInv);
        velWa = detVel * detInv;
      }

      if (Math.abs(targetWa - smoothWa) < 0.0005 && Math.abs(velWa) < 0.002) {
        smoothWa = targetWa;
        velWa = 0;
      }

      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const isDesktop = vw > 760;

      if (!isDesktop) {
        setAboutRevealVar(null);
        emitPhase(false, false, false);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      const hidingWork = smoothWa > 0.035;
      const aboutPinnedEarly = targetWa > 0.01 && targetWa < 0.996;
      const aboutInbound = Math.max(smoothWa, targetWa) > 0.004 && smoothWa < 0.56;
      emitPhase(hidingWork, aboutInbound, aboutPinnedEarly);

      // Continuous frame-synced reveal of #about's sticky stage from wa = 0.56 -> 0.86 (zero CSS clock lag)
      if (smoothWa > 0.004 && smoothWa < 0.996) {
        const rev = quintic((smoothWa - 0.56) / 0.30);
        const revStr = rev.toFixed(3);
        if (revStr !== lastRevealStr) {
          lastRevealStr = revStr;
          setAboutRevealVar(revStr);
        }
      } else if (lastRevealStr !== 'NONE') {
        lastRevealStr = 'NONE';
        setAboutRevealVar(null);
      }

      if (!peelFired && smoothWa > 0.14 && smoothWa < 0.85) {
        peelFired = true;
        onPeelTriggerRef.current?.();
      } else if (peelFired && smoothWa < 0.05) {
        peelFired = false;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cw = Math.floor(vw * dpr);
      const ch = Math.floor(vh * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      const inActiveWindow = smoothWa > 0.003 && smoothWa < 0.997;

      if (inActiveWindow) {
        const wa = smoothWa;
        const srcRect = srcRectRef.current ?? {
          left: vw * 0.49,
          top: vh * 0.24,
          width: vw * 0.44,
          height: vw * 0.44 * (9 / 16),
        };

        const stageR = aboutStageRectRef.current;
        const centerX = stageR ? stageR.left + stageR.width * 0.5 : vw * 0.5;
        const stageTop = stageR ? stageR.top : vh * 0.22;
        const finalNodeY = stageR ? stageR.top + stageR.height * 0.5 : vh * 0.565;

        const rawCard = aboutCardRectRef.current;
        const estCardW = Math.min(430, (vw - 112) * 0.42);
        const estCardH = 290;
        const dstCard: ScreenRect =
          rawCard && rawCard.width > 120
            ? rawCard
            : {
                left: centerX + 14,
                top: finalNodeY - estCardH * 0.5,
                width: estCardW,
                height: estCardH,
              };

        const cellW = srcRect.width / COLS;
        const cellH = srcRect.height / ROWS;
        const baseSz = Math.min(cellW, cellH) * 0.35;
        const baseLw = Math.max(1.25, Math.min(cellW, cellH) * 0.13);

        const whiteLift = quintic(wa / 0.22);
        // Smooth power-curve dissolve across 0.84 -> 0.997 with zero color-bucket jump
        const settleFade = quintic((wa - 0.84) / 0.155);
        const masterFade = Math.pow(1 - settleFade, 1.35);
        const timeSec = now * 0.001;

        const flockDrift = quintic((wa - 0.26) / 0.48);
        const flockCx = vw * (0.37 + flockDrift * 0.19);
        const flockCy = vh * (0.26 + flockDrift * 0.07);

        // ===== 1. RISING CROSSHAIR HAIRLINE + VERTICAL SPINE WITH ELASTIC V-NOTCH (wa ∈ [0.42..0.86]) =====
        const lineAppear = smooth((wa - 0.42) / 0.14);
        const lineFadeOut = 1 - smooth((wa - 0.78) / 0.09);
        const lineAlpha = lineAppear * lineFadeOut;

        const riseU = easeOutQuart((wa - 0.42) / 0.30);
        const yLine = vh * 0.90 + (finalNodeY - vh * 0.90) * riseU;

        // Orb glides from flock -> dives onto (centerX, yLine) -> snaps to Chapter 01/06 node -> fades smoothly into live orb
        const orbAppear = smooth((wa - 0.05) / 0.14);
        const orbHandOff = 1 - smooth((wa - 0.85) / 0.10);
        const orbAlpha = orbAppear * orbHandOff;

        const orbDiveU = quintic((wa - 0.42) / 0.25);
        const orbSettleU = easeOutQuart((wa - 0.69) / 0.14);

        const impactIn = smooth((wa - 0.58) / 0.09);
        const impactOut = 1 - smooth((wa - 0.67) / 0.13);
        const reboundOsc =
          wa > 0.67 && wa < 0.82 ? Math.sin((wa - 0.67) * 46) * 3.4 * (1 - (wa - 0.67) / 0.15) : 0;
        const notchDepth = Math.max(0, impactIn * impactOut * 38 + reboundOsc);

        const orbStartX = vw * 0.34;
        const orbStartY = vh * 0.23;
        const orbArcLiftX = vw * 0.41;
        const orbArcLiftY = vh * 0.34;

        const invD = 1 - orbDiveU;
        const diveX =
          invD * invD * orbStartX + 2 * invD * orbDiveU * orbArcLiftX + orbDiveU * orbDiveU * centerX;
        const diveY =
          invD * invD * orbStartY +
          2 * invD * orbDiveU * orbArcLiftY +
          orbDiveU * orbDiveU * (yLine + notchDepth);

        const orbX = diveX + (centerX - diveX) * orbSettleU;
        const orbY =
          wa < 0.69 ? diveY : yLine + notchDepth + (finalNodeY - (yLine + notchDepth)) * orbSettleU;

        if (lineAlpha > 0.008) {
          ctx.strokeStyle = `rgba(242, 242, 239, ${(0.18 * lineAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(centerX, yLine + notchDepth);
          ctx.lineTo(centerX, vh);
          ctx.stroke();

          const notchHalfW = Math.min(vw * 0.16, 175 + notchDepth * 1.4);
          const apexY = yLine + notchDepth;

          ctx.strokeStyle = `rgba(242, 242, 239, ${(0.28 * lineAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(0, yLine);
          if (notchDepth > 0.35) {
            ctx.lineTo(centerX - notchHalfW, yLine);
            ctx.quadraticCurveTo(centerX - notchHalfW * 0.36, yLine, centerX, apexY);
            ctx.quadraticCurveTo(centerX + notchHalfW * 0.36, yLine, centerX + notchHalfW, yLine);
            ctx.lineTo(vw, yLine);
          } else {
            ctx.lineTo(vw, yLine);
          }
          ctx.stroke();

          if (notchDepth > 2) {
            const tensionA = clamp01(notchDepth / 36) * lineAlpha * 0.65;
            ctx.strokeStyle = `rgba(251, 94, 40, ${tensionA.toFixed(3)})`;
            ctx.lineWidth = 1.65;
            ctx.beginPath();
            ctx.moveTo(centerX - notchHalfW * 0.72, yLine);
            ctx.quadraticCurveTo(centerX - notchHalfW * 0.28, yLine, centerX, apexY);
            ctx.quadraticCurveTo(centerX + notchHalfW * 0.28, yLine, centerX + notchHalfW * 0.72, yLine);
            ctx.stroke();
          }
        }

        // ===== 2. BATCHED 54x30 CHEVRON MATRIX + MOTION TRAILS =====
        const bSlate: number[] = [];
        const bWhiteMid: number[] = [];
        const bWhiteHi: number[] = [];
        const bGold: number[] = [];
        const bOrange: number[] = [];
        const coolTrails: number[] = [];
        const warmTrails: number[] = [];

        const rgb = rgbRef.current;
        const spineStartY = Math.max(stageTop + 14, finalNodeY - 110);

        for (let i = 0; i < COUNT; i++) {
          const cell = FLOCK_CELLS[i];
          const gx = srcRect.left + cell.u * srcRect.width;
          const gy = srcRect.top + cell.v * srcRect.height;

          const peelU = quintic((wa - cell.peelStart) / cell.peelDur);
          const landU = quintic((wa - (0.62 + cell.landDelay)) / 0.24);

          let luma = 0.55;
          if (rgb) {
            luma = (0.299 * rgb.r[i] + 0.587 * rgb.g[i] + 0.114 * rgb.b[i]) / 255;
          }

          let px = gx;
          let py = gy;
          let rot = 0;
          let sz = baseSz;

          if (peelU > 0.001) {
            const swirlSpeed = 0.55 + cell.h2 * 0.55;
            const curAng = cell.orbitAng + timeSec * swirlSpeed + wa * 2.2;
            const tx = flockCx + Math.cos(curAng) * cell.orbitRx;
            const ty = flockCy + Math.sin(curAng) * cell.orbitRy + Math.sin(curAng * 2 + cell.h3 * 6) * 12;

            const ctrlX = gx * 0.42 + tx * 0.58 - (48 + cell.h1 * 110);
            const ctrlY = Math.min(gy, ty) - (38 + cell.h2 * 135);

            const inv = 1 - peelU;
            const flockX = inv * inv * gx + 2 * inv * peelU * ctrlX + peelU * peelU * tx;
            const flockY = inv * inv * gy + 2 * inv * peelU * ctrlY + peelU * peelU * ty;

            const vx = 2 * inv * (ctrlX - gx) + 2 * peelU * (tx - ctrlX);
            const vy = 2 * inv * (ctrlY - gy) + 2 * peelU * (ty - ctrlY);
            const heading = Math.atan2(vy, vx) - Math.PI * 0.5;
            const orbitHeading = curAng + Math.PI * 0.5;
            const flockRot =
              (heading * (1 - peelU * 0.6) + orbitHeading * (peelU * 0.6)) * peelU +
              Math.sin(timeSec * 8.5 + cell.flutterPhase) * 0.22 * peelU;
            const flockSz = baseSz * (1 + peelU * (0.28 + cell.h3 * 0.22));

            if (landU <= 0.001) {
              px = flockX;
              py = flockY;
              rot = flockRot;
              sz = flockSz;

              // Subtle fluid wing streaks during mid-flight peel
              const flightTrail = Math.sin(peelU * Math.PI);
              if (flightTrail > 0.2 && (i & 1) === 0) {
                const mag = Math.hypot(vx, vy) || 1;
                const tLen = (6 + cell.h2 * 9) * flightTrail;
                const arr = cell.isWarm ? warmTrails : coolTrails;
                arr.push(px - (vx / mag) * tLen, py - (vy / mag) * tLen, px, py);
              }
            } else {
              let dstX: number;
              let dstY: number;
              if (cell.isSpineParticle) {
                const st = cell.spineT;
                const sCurveX = centerX - Math.sin(st * Math.PI) * 11;
                dstX = sCurveX + (cell.h1 - 0.5) * 10;
                dstY = spineStartY + st * (finalNodeY - spineStartY + 18);
              } else {
                dstX = dstCard.left + cell.cardU * dstCard.width;
                dstY = dstCard.top + cell.cardV * dstCard.height;
              }

              const lCtrlX = (flockX + dstX) * 0.5 + (cell.isSpineParticle ? -34 : 46) * (0.5 + cell.h2);
              const lCtrlY = Math.min(flockY, dstY) - 24 * (1 - landU);
              const invL = 1 - landU;

              px = invL * invL * flockX + 2 * invL * landU * lCtrlX + landU * landU * dstX;
              py = invL * invL * flockY + 2 * invL * landU * lCtrlY + landU * landU * dstY;

              const lvx = 2 * invL * (lCtrlX - flockX) + 2 * landU * (dstX - lCtrlX);
              const lvy = 2 * invL * (lCtrlY - flockY) + 2 * landU * (dstY - lCtrlY);
              const diveHeading = Math.atan2(lvy, lvx) - Math.PI * 0.5;
              const settleRot = diveHeading * (1 - landU * 0.88);
              rot = flockRot * (1 - landU) + settleRot * landU;

              // Continuous size interpolation (no snap at landU = 0)
              const dstSz = baseSz * (0.86 + cell.h3 * 0.14);
              sz = flockSz + (dstSz - flockSz) * landU;

              // Silky dive streaks while cascading into Chapter 01/06
              const diveTrail = Math.sin(landU * Math.PI);
              if (diveTrail > 0.15 && (i & 1) === 0) {
                const mag = Math.hypot(lvx, lvy) || 1;
                const tLen = (7 + cell.h1 * 10) * diveTrail;
                const arr = cell.isWarm || cell.isBorderParticle ? warmTrails : coolTrails;
                arr.push(px - (lvx / mag) * tLen, py - (lvy / mag) * tLen, px, py);
              }
            }
          }

          if (masterFade < 0.015) continue;

          const cosR = Math.cos(rot);
          const sinR = Math.sin(rot);
          const lx = -sz * 0.92;
          const ly = -sz * 0.56;
          const mx = 0;
          const my = sz * 0.62;
          const rx = sz * 0.92;
          const ry = -sz * 0.56;

          const x1 = px + lx * cosR - ly * sinR;
          const y1 = py + lx * sinR + ly * cosR;
          const x2 = px + mx * cosR - my * sinR;
          const y2 = py + mx * sinR + my * cosR;
          const x3 = px + rx * cosR - ry * sinR;
          const y3 = py + rx * sinR + ry * cosR;

          if (cell.isBorderParticle && landU > 0.35) {
            bOrange.push(x1, y1, x2, y2, x3, y3);
          } else if (cell.isWarm && (whiteLift > 0.25 || peelU > 0.1)) {
            if (cell.h1 < 0.42) {
              bOrange.push(x1, y1, x2, y2, x3, y3);
            } else {
              bGold.push(x1, y1, x2, y2, x3, y3);
            }
          } else if (luma < 0.08 && whiteLift < 0.5 && peelU < 0.08) {
            bSlate.push(x1, y1, x2, y2, x3, y3);
          } else if (luma > 0.42 || whiteLift > 0.55 || peelU > 0.25) {
            bWhiteHi.push(x1, y1, x2, y2, x3, y3);
          } else {
            bWhiteMid.push(x1, y1, x2, y2, x3, y3);
          }
        }

        if (coolTrails.length > 0 && masterFade > 0.04) {
          ctx.lineWidth = 0.75;
          ctx.strokeStyle = `rgba(222, 232, 248, ${(0.14 * masterFade).toFixed(3)})`;
          ctx.beginPath();
          for (let k = 0; k < coolTrails.length; k += 4) {
            ctx.moveTo(coolTrails[k], coolTrails[k + 1]);
            ctx.lineTo(coolTrails[k + 2], coolTrails[k + 3]);
          }
          ctx.stroke();
        }
        if (warmTrails.length > 0 && masterFade > 0.04) {
          ctx.lineWidth = 0.75;
          ctx.strokeStyle = `rgba(251, 94, 40, ${(0.18 * masterFade).toFixed(3)})`;
          ctx.beginPath();
          for (let k = 0; k < warmTrails.length; k += 4) {
            ctx.moveTo(warmTrails[k], warmTrails[k + 1]);
            ctx.lineTo(warmTrails[k + 2], warmTrails[k + 3]);
          }
          ctx.stroke();
        }

        const drawBucket = (arr: number[], strokeStyle: string, lw: number) => {
          if (arr.length === 0) return;
          ctx.strokeStyle = strokeStyle;
          ctx.lineWidth = lw;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          for (let k = 0; k < arr.length; k += 6) {
            ctx.moveTo(arr[k], arr[k + 1]);
            ctx.lineTo(arr[k + 2], arr[k + 3]);
            ctx.lineTo(arr[k + 4], arr[k + 5]);
          }
          ctx.stroke();
        };

        drawBucket(bSlate, `rgba(110, 130, 162, ${(0.24 * masterFade).toFixed(3)})`, baseLw);
        drawBucket(bWhiteMid, `rgba(226, 232, 240, ${(0.60 * masterFade).toFixed(3)})`, baseLw);
        drawBucket(bWhiteHi, `rgba(242, 242, 239, ${(0.90 * masterFade).toFixed(3)})`, baseLw * 1.05);
        drawBucket(bGold, `rgba(245, 186, 118, ${(0.84 * masterFade).toFixed(3)})`, baseLw * 1.08);
        drawBucket(bOrange, `rgba(251, 94, 40, ${(0.90 * masterFade).toFixed(3)})`, baseLw * 1.12);

        // ===== 3. GLOWING VERMILION ORB + IMPACT BLOOM =====
        if (orbAlpha > 0.01) {
          const impactBoost = clamp01(notchDepth / 34);
          const glowR = 28 + impactBoost * 36;
          const halo = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, glowR);
          halo.addColorStop(0, `rgba(251, 94, 40, ${((0.68 + impactBoost * 0.24) * orbAlpha).toFixed(3)})`);
          halo.addColorStop(0.45, `rgba(251, 94, 40, ${((0.22 + impactBoost * 0.16) * orbAlpha).toFixed(3)})`);
          halo.addColorStop(1, 'rgba(251, 94, 40, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(orbX, orbY, glowR, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(251, 94, 40, ${orbAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(orbX, orbY, 6.2 + impactBoost * 1.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 245, 238, ${(0.95 * orbAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(orbX, orbY, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const stillSettling = Math.abs(targetWa - smoothWa) > 0.0006 || Math.abs(velWa) > 0.002;
      if (!disposed && (inActiveWindow || stillSettling)) {
        raf = requestAnimationFrame(draw);
      }
    };

    const wake = () => {
      if (disposed || raf !== 0) return;
      lastNow = performance.now();
      raf = requestAnimationFrame(draw);
    };

    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake, { passive: true });
    wake();

    return () => {
      disposed = true;
      setAboutRevealVar(null);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [active, motionEnabled, progressRef, srcRectRef, aboutStageRectRef, aboutCardRectRef]);

  if (!active || !motionEnabled) return null;

  return <canvas ref={canvasRef} className="wa-flock-canvas" aria-hidden="true" />;
};
