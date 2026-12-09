import React, { useEffect, useRef } from 'react';
import type { ScreenRect } from './HeroWorkFlock';

export interface WorkAboutPhase {
  hidingWork: boolean;
  aboutInbound: boolean;
}

interface WorkAboutFlockProps {
  active: boolean;
  motionEnabled: boolean;
  sourceImage: string;
  progressRef: React.MutableRefObject<number>;
  srcRectRef: React.MutableRefObject<ScreenRect | null>;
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
  h1: number;
  h2: number;
  h3: number;
  isWarm: boolean;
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
const easeOutCubic = (v: number) => {
  const c = clamp01(v);
  return 1 - (1 - c) * (1 - c) * (1 - c);
};
const easeInOutCubic = (v: number) => {
  const c = clamp01(v);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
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
      // Top-left (0,0) peels first; bottom-right (1,1) holds grid structure longest
      const diag = (c / (COLS - 1)) * 0.56 + (r / (ROWS - 1)) * 0.44;
      const peelStart = 0.13 + diag * 0.34 + h1 * 0.045;
      out.push({
        c,
        r,
        u,
        v,
        peelStart,
        peelDur: 0.24 + h2 * 0.05,
        h1,
        h2,
        h3,
        isWarm: h3 < 0.14,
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

export const WorkAboutFlock: React.FC<WorkAboutFlockProps> = ({
  active,
  motionEnabled,
  sourceImage,
  progressRef,
  srcRectRef,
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
      onPhaseChangeRef.current?.({ hidingWork: false, aboutInbound: false });
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let disposed = false;
    let smoothWa = clamp01(progressRef.current);
    let lastNow = performance.now();
    let lastHidingWork = false;
    let lastAboutInbound = false;
    let peelFired = smoothWa > 0.16;

    const emitPhase = (hidingWork: boolean, aboutInbound: boolean) => {
      if (hidingWork !== lastHidingWork || aboutInbound !== lastAboutInbound) {
        lastHidingWork = hidingWork;
        lastAboutInbound = aboutInbound;
        onPhaseChangeRef.current?.({ hidingWork, aboutInbound });
      }
    };

    const draw = (now: number) => {
      raf = 0;
      if (disposed) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const targetWa = clamp01(progressRef.current);
      if (Math.abs(targetWa - smoothWa) > 0.65) {
        // Fast catch-up on direct navigation jump (e.g., clicking Header "About" or "Work")
        smoothWa = targetWa;
      } else {
        smoothWa += (targetWa - smoothWa) * (1 - Math.exp(-8.5 * dt));
      }

      if (Math.abs(targetWa - smoothWa) < 0.0008) {
        smoothWa = targetWa;
      }

      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const isDesktop = vw > 760;

      if (!isDesktop) {
        emitPhase(false, false);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      const hidingWork = smoothWa > 0.04;
      const aboutInbound = Math.max(smoothWa, targetWa) > 0.005 && smoothWa < 0.94;
      emitPhase(hidingWork, aboutInbound);

      if (!peelFired && smoothWa > 0.16 && smoothWa < 0.85) {
        peelFired = true;
        onPeelTriggerRef.current?.();
      } else if (peelFired && smoothWa < 0.06) {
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

        const cellW = srcRect.width / COLS;
        const cellH = srcRect.height / ROWS;
        const baseSz = Math.min(cellW, cellH) * 0.35;
        const baseLw = Math.max(1.25, Math.min(cellW, cellH) * 0.13);

        const whiteLift = smooth(wa / 0.22);
        const dissolveAll = smooth((wa - 0.82) / 0.17);
        const timeSec = now * 0.001;

        // Murmuration flock center drifts gracefully from upper-left to upper-center above the spine
        const flockDrift = easeInOutCubic((wa - 0.28) / 0.56);
        const flockCx = vw * (0.37 + flockDrift * 0.13);
        const flockCy = vh * (0.27 + flockDrift * 0.07);

        // ===== 1. RISING CROSSHAIR HAIRLINE + VERTICAL SPINE WITH ELASTIC V-NOTCH (wa ∈ [0.48..0.98]) =====
        const lineAppear = smooth((wa - 0.46) / 0.14);
        const lineFadeOut = 1 - smooth((wa - 0.89) / 0.09);
        const lineAlpha = lineAppear * lineFadeOut;

        const riseU = easeOutCubic((wa - 0.46) / 0.34);
        const yLine = vh * (0.91 - riseU * 0.34); // settles smoothly to vh * 0.57
        const centerX = vw * 0.5;

        // Orb trajectory: upper-left hovering -> accelerates downward onto (centerX, yLine) -> snaps to Chapter 01 node
        const orbAppear = smooth((wa - 0.06) / 0.16);
        const orbFadeOut = 1 - smooth((wa - 0.93) / 0.065);
        const orbAlpha = orbAppear * orbFadeOut;

        const orbDiveU = easeInOutCubic((wa - 0.48) / 0.27); // 0.48..0.75: breaks from flock & impacts hairline
        const orbSettleU = easeOutCubic((wa - 0.78) / 0.16); // 0.78..0.94: rebounds to taut spine center

        // Elastic V-notch depth (peaks ~38px at wa = 0.76, damped elastic rebound to 0 by wa = 0.91)
        const impactIn = smooth((wa - 0.65) / 0.11);
        const impactOut = 1 - smooth((wa - 0.76) / 0.15);
        const reboundOsc = wa > 0.76 && wa < 0.92 ? Math.sin((wa - 0.76) * 42) * 3.8 * (1 - (wa - 0.76) / 0.16) : 0;
        const notchDepth = Math.max(0, impactIn * impactOut * 38 + reboundOsc);

        const orbStartX = vw * 0.34;
        const orbStartY = vh * 0.23;
        const orbArcLiftX = vw * 0.41;
        const orbArcLiftY = vh * 0.34;

        // Quadratic curve from upper-left orb position onto center impact point
        const invD = 1 - orbDiveU;
        const diveX = invD * invD * orbStartX + 2 * invD * orbDiveU * orbArcLiftX + orbDiveU * orbDiveU * centerX;
        const diveY =
          invD * invD * orbStartY + 2 * invD * orbDiveU * orbArcLiftY + orbDiveU * orbDiveU * (yLine + notchDepth);

        const finalNodeY = vh * 0.57;
        const orbX = diveX + (centerX - diveX) * orbSettleU;
        const orbY =
          wa < 0.78
            ? diveY
            : yLine + notchDepth + (finalNodeY - (yLine + notchDepth)) * orbSettleU;

        if (lineAlpha > 0.008) {
          // Vertical spine axis below the hairline (matches AboutTimeline center hairline)
          ctx.strokeStyle = `rgba(242, 242, 239, ${(0.18 * lineAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(centerX, yLine + notchDepth);
          ctx.lineTo(centerX, vh);
          ctx.stroke();

          // Horizontal hairline with crisp elastic V-notch bowed downward by the diving orb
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

          // Subtle orange tension highlight along the bowed V-notch edges
          if (notchDepth > 2) {
            const tensionA = clamp01(notchDepth / 36) * lineAlpha * 0.62;
            ctx.strokeStyle = `rgba(251, 94, 40, ${tensionA.toFixed(3)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(centerX - notchHalfW * 0.72, yLine);
            ctx.quadraticCurveTo(centerX - notchHalfW * 0.28, yLine, centerX, apexY);
            ctx.quadraticCurveTo(centerX + notchHalfW * 0.28, yLine, centerX + notchHalfW * 0.72, yLine);
            ctx.stroke();
          }
        }

        // ===== 2. BATCHED 54x30 CHEVRON MATRIX & DIAGONAL MURMURATION FLOCK =====
        // 6 quantized buckets: dim slate, mid white, bright white, soft gold, warm orange, dissolving mist
        const bSlate: number[] = [];
        const bWhiteMid: number[] = [];
        const bWhiteHi: number[] = [];
        const bGold: number[] = [];
        const bOrange: number[] = [];
        const bFade: number[] = [];

        const rgb = rgbRef.current;

        for (let i = 0; i < COUNT; i++) {
          const cell = FLOCK_CELLS[i];
          const gx = srcRect.left + cell.u * srcRect.width;
          const gy = srcRect.top + cell.v * srcRect.height;

          // Individual peel progress (0 = still anchored on Row 06 grid, 1 = flying in flock)
          const peelU = easeInOutCubic((wa - cell.peelStart) / cell.peelDur);

          // Sample original luma to keep dark cells slightly subtler before whiteLift finishes
          let luma = 0.55;
          if (rgb) {
            luma = (0.299 * rgb.r[i] + 0.587 * rgb.g[i] + 0.114 * rgb.b[i]) / 255;
          }

          let px = gx;
          let py = gy;
          let rot = 0; // 0 = downward 'v' matching WorkSection
          let sz = baseSz;

          if (peelU > 0.001) {
            // Swirling elliptical murmuration target around flockCx/flockCy
            const swirlSpeed = 0.55 + cell.h2 * 0.55;
            const curAng = cell.orbitAng + timeSec * swirlSpeed + wa * 2.2;
            const spreadBoost = 1 + dissolveAll * (1.25 + cell.h1 * 0.9);
            const tx = flockCx + Math.cos(curAng) * cell.orbitRx * spreadBoost;
            const ty =
              flockCy +
              Math.sin(curAng) * cell.orbitRy * spreadBoost +
              Math.sin(curAng * 2 + cell.h3 * 6) * 14 -
              dissolveAll * (36 + cell.h2 * 64);

            // Sweeping Bezier control point arching up-left like a real starling stream
            const ctrlX = gx * 0.42 + tx * 0.58 - (48 + cell.h1 * 110);
            const ctrlY = Math.min(gy, ty) - (38 + cell.h2 * 135);

            const inv = 1 - peelU;
            px = inv * inv * gx + 2 * inv * peelU * ctrlX + peelU * peelU * tx;
            py = inv * inv * gy + 2 * inv * peelU * ctrlY + peelU * peelU * ty;

            // Derivative tangent for authentic bird heading alignment
            const vx = 2 * inv * (ctrlX - gx) + 2 * peelU * (tx - ctrlX);
            const vy = 2 * inv * (ctrlY - gy) + 2 * peelU * (ty - ctrlY);
            const heading = Math.atan2(vy, vx) - Math.PI * 0.5;
            const flutter = Math.sin(timeSec * 8.5 + cell.flutterPhase) * 0.22 * peelU;
            const orbitHeading = curAng + Math.PI * 0.5;
            const blendHeading = heading * (1 - peelU * 0.6) + orbitHeading * (peelU * 0.6);
            rot = blendHeading * peelU + flutter;
            sz = baseSz * (1 + peelU * (0.28 + cell.h3 * 0.25)) * (1 - dissolveAll * 0.35);
          }

          if (dissolveAll > 0.96) continue;

          // Inline rotated 'v' chevron vertices (zero ctx.save/restore)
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

          if (dissolveAll > 0.35) {
            bFade.push(x1, y1, x2, y2, x3, y3);
          } else if (cell.isWarm && (whiteLift > 0.25 || peelU > 0.1)) {
            if (cell.h1 < 0.38) {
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

        const masterFade = 1 - dissolveAll;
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
        drawBucket(bWhiteMid, `rgba(226, 232, 240, ${(0.58 * masterFade).toFixed(3)})`, baseLw);
        drawBucket(bWhiteHi, `rgba(242, 242, 239, ${(0.90 * masterFade).toFixed(3)})`, baseLw * 1.05);
        drawBucket(bGold, `rgba(245, 186, 118, ${(0.84 * masterFade).toFixed(3)})`, baseLw * 1.08);
        drawBucket(bOrange, `rgba(251, 94, 40, ${(0.92 * masterFade).toFixed(3)})`, baseLw * 1.12);
        drawBucket(bFade, `rgba(242, 242, 239, ${(0.42 * masterFade).toFixed(3)})`, baseLw);

        // ===== 3. GLOWING VERMILION ORB + IMPACT BLOOM =====
        if (orbAlpha > 0.01) {
          const impactBoost = clamp01(notchDepth / 34);
          const glowR = 30 + impactBoost * 36;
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

      const stillSettling = Math.abs(targetWa - smoothWa) > 0.001;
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
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [active, motionEnabled, progressRef, srcRectRef]);

  if (!active || !motionEnabled) return null;

  return <canvas ref={canvasRef} className="wa-flock-canvas" aria-hidden="true" />;
};
