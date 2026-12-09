import React, { useEffect, useRef } from 'react';

export interface ModeTransitionSpec {
  dir: 'to-full' | 'to-featured';
  seq: number;
}

interface FullModeTransitionProps {
  transition: ModeTransitionSpec | null;
  motionEnabled: boolean;
  onSwap: () => void;
  onDone: () => void;
}

interface DotCell {
  nx: number; // -1..1
  ny: number; // -1..1
  angle: number;
  rNorm: number; // 0..1.42
  isOrange: boolean;
  h1: number;
  h2: number;
  equatorDist: number; // 0 at 3/9 o'clock, 1 at 12/6 o'clock
}

const COLS = 54;
const ROWS = 34;
const TOTAL_MS = 960;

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

function buildCells(): DotCell[] {
  const out: DotCell[] = [];
  for (let r = 0; r < ROWS; r++) {
    const ny = ((r + 0.5) / ROWS) * 2 - 1;
    for (let c = 0; c < COLS; c++) {
      const nx = ((c + 0.5) / COLS) * 2 - 1;
      const angle = Math.atan2(ny, nx);
      const rNorm = Math.hypot(nx, ny);
      const h1 = hash2(c, r, 1);
      const h2 = hash2(c, r, 2);
      out.push({
        nx,
        ny,
        angle,
        rNorm,
        isOrange: h1 < 0.19,
        h1,
        h2,
        equatorDist: Math.abs(Math.sin(angle)),
      });
    }
  }
  return out;
}

const CELLS = buildCells();

export const FullModeTransition: React.FC<FullModeTransitionProps> = ({
  transition,
  motionEnabled,
  onSwap,
  onDone,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onSwapRef = useRef(onSwap);
  const onDoneRef = useRef(onDone);
  onSwapRef.current = onSwap;
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!transition) return;

    if (!motionEnabled) {
      onSwapRef.current();
      onDoneRef.current();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      onSwapRef.current();
      onDoneRef.current();
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onSwapRef.current();
      onDoneRef.current();
      return;
    }

    let raf = 0;
    let swapped = false;
    let cancelled = false;
    const startMs = performance.now();
    const isForward = transition.dir === 'to-full';
    const swapAtMs = isForward ? 440 : 420;

    const renderFrame = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startMs;
      const p = clamp01(elapsed / TOTAL_MS);

      if (!swapped && elapsed >= swapAtMs) {
        swapped = true;
        onSwapRef.current();
      }

      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cw = Math.floor(vw * dpr);
      const ch = Math.floor(vh * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      const cx = vw * 0.5;
      const cy = vh * 0.5;

      // Exact radial dial radius matching FullArchive.tsx
      const padX = Math.max(20, Math.min(60, vw * 0.04));
      const stageW = Math.min(1180, Math.max(320, vw - padX * 2));
      const stageH = Math.max(500, Math.min(630, vh * 0.7));
      const ringSize = Math.min(500, Math.max(320, Math.min(stageW * 0.44, stageH * 0.86)));
      const dialR = ringSize * 0.468;

      if (isForward) {
        // ===== FEATURED -> FULL: Dot-matrix CCW vortex -> converge onto dial ring -> equator-to-poles dissolve =====
        const veilIn = smooth(p / 0.16);
        const veilOut = 1 - smooth((p - 0.52) / 0.34);
        const veilAlpha = Math.min(veilIn, veilOut) * 0.96;
        if (veilAlpha > 0.004) {
          ctx.fillStyle = `rgba(9, 12, 18, ${veilAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, vw, vh);
        }

        const vortexU = easeInOutCubic(p / 0.34); // 0..326ms: swirl & elongate
        const convergeU = easeInOutCubic((p - 0.26) / 0.30); // 250..538ms: pull onto dial circumference
        const dissolveBase = (p - 0.54) / 0.46; // 518..960ms: disperse equator -> poles

        const whiteDots: number[] = [];
        const orangeDots: number[] = [];
        const whiteLines: number[] = [];
        const orangeLines: number[] = [];

        const cellW = vw / COLS;
        const cellH = vh / ROWS;
        const minSide = Math.min(vw, vh);

        for (let i = 0; i < CELLS.length; i++) {
          const cell = CELLS[i];
          const localDissolve = smooth((dissolveBase - cell.equatorDist * 0.34) / 0.52);
          if (localDissolve >= 0.995) continue;

          const gridX = (cell.nx * 0.5 + 0.5) * vw;
          const gridY = (cell.ny * 0.5 + 0.5) * vh;

          const dx0 = gridX - cx;
          const dy0 = gridY - cy;
          const dist0 = Math.hypot(dx0, dy0);
          const ang0 = Math.atan2(dy0, dx0);

          // Proximity to vortex zone (center pulls hardest into counter-clockwise spiral)
          const vortexWeight = Math.exp(-Math.pow(dist0 / (minSide * 0.42), 1.8));
          const swirlAngle =
            ang0 -
            vortexU * (0.45 + vortexWeight * 2.15) -
            convergeU * (1.25 + cell.h2 * 0.45) * (1 - convergeU * 0.35);

          // Push inner core particles slightly outward from dark center eye during swirl
          const coreR = 54 + vortexU * 62;
          const swirledR =
            dist0 < coreR
              ? dist0 + (coreR - dist0) * vortexU * 0.72
              : dist0 * (1 - vortexU * 0.14 * vortexWeight);

          // Target position on exact dial ring circumference
          const ringR = dialR + (cell.h1 - 0.5) * 14 + localDissolve * (26 + cell.h2 * 38);
          const curR = swirledR + (ringR - swirledR) * convergeU;

          const px = cx + Math.cos(swirlAngle) * curR;
          const py = cy + Math.sin(swirlAngle) * curR;

          // Tangent streak elongation peaks during vortex + convergence, retracts on dissolve
          const streakStrength =
            Math.sin(clamp01(p / 0.62) * Math.PI) *
            (0.28 + vortexWeight * 0.95 + convergeU * 0.55) *
            (1 - localDissolve);

          if (streakStrength > 0.24) {
            const len = (5 + streakStrength * 26) * (0.75 + cell.h2 * 0.5);
            // Counter-clockwise tangent direction (-sin, cos)
            const tx = -Math.sin(swirlAngle) * len * 0.5;
            const ty = Math.cos(swirlAngle) * len * 0.5;
            if (cell.isOrange) {
              orangeLines.push(px - tx, py - ty, px + tx, py + ty);
            } else {
              whiteLines.push(px - tx, py - ty, px + tx, py + ty);
            }
          } else {
            const sz = (cellW < 22 ? 2.2 : 2.6) * (1 - localDissolve * 0.55);
            if (cell.isOrange) {
              orangeDots.push(px - sz * 0.5, py - sz * 0.5, sz);
            } else {
              whiteDots.push(px - sz * 0.5, py - sz * 0.5, sz);
            }
          }
        }

        const globalFade = smooth(p / 0.10) * (1 - smooth((p - 0.76) / 0.24));

        if (whiteDots.length > 0) {
          ctx.fillStyle = `rgba(242, 242, 239, ${(0.44 * globalFade).toFixed(3)})`;
          ctx.beginPath();
          for (let k = 0; k < whiteDots.length; k += 3) {
            ctx.rect(whiteDots[k], whiteDots[k + 1], whiteDots[k + 2], whiteDots[k + 2]);
          }
          ctx.fill();
        }
        if (orangeDots.length > 0) {
          ctx.fillStyle = `rgba(251, 94, 40, ${(0.82 * globalFade).toFixed(3)})`;
          ctx.beginPath();
          for (let k = 0; k < orangeDots.length; k += 3) {
            ctx.rect(orangeDots[k], orangeDots[k + 1], orangeDots[k + 2], orangeDots[k + 2]);
          }
          ctx.fill();
        }

        ctx.lineCap = 'round';
        if (whiteLines.length > 0) {
          ctx.strokeStyle = `rgba(242, 242, 239, ${(0.56 * globalFade).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.3, cellH * 0.075);
          ctx.beginPath();
          for (let k = 0; k < whiteLines.length; k += 4) {
            ctx.moveTo(whiteLines[k], whiteLines[k + 1]);
            ctx.lineTo(whiteLines[k + 2], whiteLines[k + 3]);
          }
          ctx.stroke();
        }
        if (orangeLines.length > 0) {
          ctx.strokeStyle = `rgba(251, 94, 40, ${(0.92 * globalFade).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.6, cellH * 0.088);
          ctx.beginPath();
          for (let k = 0; k < orangeLines.length; k += 4) {
            ctx.moveTo(orangeLines[k], orangeLines[k + 1]);
            ctx.lineTo(orangeLines[k + 2], orangeLines[k + 3]);
          }
          ctx.stroke();
        }

        // Emerging central #fb5e28 focal dot as ring locks in
        const centerDotAlpha = smooth((p - 0.34) / 0.18) * (1 - smooth((p - 0.64) / 0.26));
        if (centerDotAlpha > 0.01) {
          const halo = ctx.createRadialGradient(cx, cy, 1, cx, cy, 24);
          halo.addColorStop(0, `rgba(251, 94, 40, ${(0.58 * centerDotAlpha).toFixed(3)})`);
          halo.addColorStop(1, 'rgba(251, 94, 40, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, cy, 24, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(251, 94, 40, ${centerDotAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // ===== FULL -> FEATURED: Expanding orange horizontal band -> vertical streak collapse onto y = 50% =====
        const veilIn = smooth(p / 0.24);
        const veilOut = 1 - smooth((p - 0.72) / 0.26);
        const veilAlpha = Math.min(veilIn, veilOut) * 0.96;
        if (veilAlpha > 0.004) {
          ctx.fillStyle = `rgba(9, 12, 18, ${veilAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, vw, vh);
        }

        const expandU = easeOutCubic(p / 0.40); // 0..384ms: band expands from y = 50% outward
        const collapseU = easeInOutCubic((p - 0.40) / 0.40); // 384..768ms: vertical streaks collapse to y = 50%
        const finishOut = 1 - smooth((p - 0.78) / 0.22); // 748..960ms: horizon dissolves

        const bandHalfY = 0.04 + expandU * 1.06; // in normalized |ny| space (0..1.1)
        const streakPhase = Math.sin(clamp01((p - 0.36) / 0.44) * Math.PI);

        const whiteDots: number[] = [];
        const orangeDots: number[] = [];
        const whiteLines: number[] = [];
        const orangeLines: number[] = [];

        for (let i = 0; i < CELLS.length; i++) {
          const cell = CELLS[i];
          const absNy = Math.abs(cell.ny);
          if (absNy > bandHalfY && collapseU <= 0.001) continue;

          // Edge brightness fade during band expansion
          const edgeReveal = clamp01((bandHalfY - absNy) / 0.16);
          if (edgeReveal <= 0.01 && collapseU <= 0.001) continue;

          const gridX = (cell.nx * 0.5 + 0.5) * vw;
          const gridY = (cell.ny * 0.5 + 0.5) * vh;

          // Distinct vertical dashes collapsing symmetrically toward y = 50% (clean vertical gaps, visible inward margin sweep)
          const colStagger = Math.abs(cell.nx) * 0.14 + cell.h2 * 0.08;
          const localCollapse = easeInOutCubic((collapseU - colStagger * 0.35) / (1 - colStagger * 0.35));
          const py = gridY + (cy - gridY) * localCollapse;

          // Band is heavily vermilion orange at start, shifting to crisp white + 24% orange during vertical collapse
          const orangeNow = p < 0.38 ? cell.h1 < 0.72 : cell.h1 < 0.26;

          if (streakPhase > 0.08) {
            const streakLen = (4 + streakPhase * 22 * (0.45 + absNy * 0.75)) * (1 - localCollapse * 0.78);
            const halfLen = Math.max(1.2, streakLen * 0.5);
            if (orangeNow) {
              orangeLines.push(gridX, py - halfLen, gridX, py + halfLen);
            } else {
              whiteLines.push(gridX, py - halfLen, gridX, py + halfLen);
            }
          } else {
            const sz = 2.6 * (0.65 + 0.35 * edgeReveal) * finishOut;
            if (sz > 0.3) {
              if (orangeNow) {
                orangeDots.push(gridX - sz * 0.5, py - sz * 0.5, sz);
              } else {
                whiteDots.push(gridX - sz * 0.5, py - sz * 0.5, sz);
              }
            }
          }
        }

        if (whiteDots.length > 0) {
          ctx.fillStyle = `rgba(242, 242, 239, ${(0.55 * finishOut).toFixed(3)})`;
          ctx.beginPath();
          for (let k = 0; k < whiteDots.length; k += 3) {
            ctx.rect(whiteDots[k], whiteDots[k + 1], whiteDots[k + 2], whiteDots[k + 2]);
          }
          ctx.fill();
        }
        if (orangeDots.length > 0) {
          ctx.fillStyle = `rgba(251, 94, 40, ${(0.88 * finishOut).toFixed(3)})`;
          ctx.beginPath();
          for (let k = 0; k < orangeDots.length; k += 3) {
            ctx.rect(orangeDots[k], orangeDots[k + 1], orangeDots[k + 2], orangeDots[k + 2]);
          }
          ctx.fill();
        }

        ctx.lineCap = 'round';
        if (whiteLines.length > 0) {
          ctx.strokeStyle = `rgba(242, 242, 239, ${(0.62 * finishOut).toFixed(3)})`;
          ctx.lineWidth = 1.65;
          ctx.beginPath();
          for (let k = 0; k < whiteLines.length; k += 4) {
            ctx.moveTo(whiteLines[k], whiteLines[k + 1]);
            ctx.lineTo(whiteLines[k + 2], whiteLines[k + 3]);
          }
          ctx.stroke();
        }
        if (orangeLines.length > 0) {
          ctx.strokeStyle = `rgba(251, 94, 40, ${(0.92 * finishOut).toFixed(3)})`;
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          for (let k = 0; k < orangeLines.length; k += 4) {
            ctx.moveTo(orangeLines[k], orangeLines[k + 1]);
            ctx.lineTo(orangeLines[k + 2], orangeLines[k + 3]);
          }
          ctx.stroke();
        }

        // Crisp central horizon glow line at peak collapse (0.68..0.94)
        const horizonAlpha = smooth((p - 0.66) / 0.12) * finishOut;
        if (horizonAlpha > 0.01) {
          const halfW = vw * (0.48 - smooth((p - 0.78) / 0.22) * 0.22);
          ctx.strokeStyle = `rgba(251, 94, 40, ${(0.55 * horizonAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx - halfW, cy);
          ctx.lineTo(cx + halfW, cy);
          ctx.stroke();
        }
      }

      if (elapsed < TOTAL_MS) {
        raf = requestAnimationFrame(renderFrame);
      } else {
        if (!swapped) {
          swapped = true;
          onSwapRef.current();
        }
        onDoneRef.current();
      }
    };

    raf = requestAnimationFrame(renderFrame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [transition, motionEnabled]);

  if (!transition || !motionEnabled) return null;

  return <canvas ref={canvasRef} className="full-flow-canvas" aria-hidden="true" />;
};
