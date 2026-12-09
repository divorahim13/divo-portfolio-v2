import React, { useEffect, useRef } from 'react';

export interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface HeroWorkFlockProps {
  active: boolean;
  motionEnabled: boolean;
  sourceImage: string;
  targetImage: string;
  progressRef: React.MutableRefObject<number>;
  srcRectRef: React.MutableRefObject<ScreenRect | null>;
  dstRectRef: React.MutableRefObject<ScreenRect | null>;
  onFlockDoneChange?: (done: boolean) => void;
}

const COLS = 54;
const ROWS = 30;
const TOTAL = COLS * ROWS;

interface ParticleMeta {
  c: number;
  r: number;
  uNorm: number;
  vNorm: number;
  isOuter: boolean;
  h1: number;
  h2: number;
  h3: number;
  h4: number;
  depart: number;
  arrive: number;
}

const fractHash = (idx: number, salt: number): number => {
  const s = Math.sin(idx * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

const PARTICLES: ParticleMeta[] = Array.from({ length: TOTAL }, (_, idx) => {
  const r = Math.floor(idx / COLS);
  const c = idx % COLS;
  const h1 = fractHash(idx, 1.13);
  const h2 = fractHash(idx, 2.71);
  const h3 = fractHash(idx, 4.19);
  const h4 = fractHash(idx, 6.07);
  const depart = 0.2 + (c / COLS) * 0.14 + (1 - r / ROWS) * 0.08 + h1 * 0.06;
  const arrive = Math.min(0.99, 0.72 + (c / COLS) * 0.2 + (1 - r / ROWS) * 0.05 + h2 * 0.03);
  return {
    c,
    r,
    uNorm: (c + 0.5) / COLS,
    vNorm: (r + 0.5) / ROWS,
    isOuter: c < 6 || c >= COLS - 6 || r < 3 || r >= ROWS - 3,
    h1,
    h2,
    h3,
    h4,
    depart,
    arrive: Math.max(depart + 0.22, arrive),
  };
});

interface SampledRgb {
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
}

const sampleCoverRgb = (img: HTMLImageElement, satBoost: number): SampledRgb | null => {
  if (!img.complete || img.naturalWidth <= 0) return null;
  const off = document.createElement('canvas');
  off.width = COLS;
  off.height = ROWS;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const scale = Math.max(COLS / iw, ROWS / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (COLS - dw) * 0.5;
  const dy = (ROWS - dh) * 0.5;
  octx.drawImage(img, dx, dy, dw, dh);

  const data = octx.getImageData(0, 0, COLS, ROWS).data;
  const rArr = new Float32Array(TOTAL);
  const gArr = new Float32Array(TOTAL);
  const bArr = new Float32Array(TOTAL);
  for (let i = 0; i < TOTAL; i++) {
    const idx = i * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const avg = (r + g + b) / 3;
    rArr[i] = Math.min(255, Math.max(0, avg + (r - avg) * satBoost));
    gArr[i] = Math.min(255, Math.max(0, avg + (g - avg) * satBoost));
    bArr[i] = Math.min(255, Math.max(0, avg + (b - avg) * satBoost));
  }
  return { r: rArr, g: gArr, b: bArr };
};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

const fallbackSrcRect = (vw: number, vh: number): ScreenRect => {
  const w = Math.min(vw * 0.43, 620);
  const h = (w * 9) / 16;
  return {
    left: (vw - w) * 0.5,
    top: vh * 0.48 - h * 0.5,
    width: w,
    height: h,
  };
};

const fallbackDstRect = (vw: number, vh: number): ScreenRect => {
  const w = Math.min(vw * 0.42, 600);
  const h = (w * 9) / 16;
  return {
    left: vw * 0.52,
    top: (vh - h) * 0.5,
    width: w,
    height: h,
  };
};

export const HeroWorkFlock: React.FC<HeroWorkFlockProps> = ({
  active,
  motionEnabled,
  sourceImage,
  targetImage,
  progressRef,
  srcRectRef,
  dstRectRef,
  onFlockDoneChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const srcRgbRef = useRef<SampledRgb | null>(null);
  const dstRgbRef = useRef<SampledRgb | null>(null);
  const doneCbRef = useRef(onFlockDoneChange);
  doneCbRef.current = onFlockDoneChange;
  const lastDoneRef = useRef<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.src = sourceImage;
    const load = () => {
      if (!cancelled) srcRgbRef.current = sampleCoverRgb(img, 1.2);
    };
    if (img.complete && img.naturalWidth > 0) load();
    else img.onload = load;
    return () => {
      cancelled = true;
    };
  }, [sourceImage]);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.src = targetImage;
    const load = () => {
      if (!cancelled) dstRgbRef.current = sampleCoverRgb(img, 1.42);
    };
    if (img.complete && img.naturalWidth > 0) load();
    else img.onload = load;
    return () => {
      cancelled = true;
    };
  }, [targetImage]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let raf = 0;
    let smoothVx = clamp01(progressRef.current);
    let velVx = 0;
    let lastNow = performance.now();

    const notifyDone = (done: boolean) => {
      if (lastDoneRef.current !== done) {
        lastDoneRef.current = done;
        doneCbRef.current?.(done);
      }
    };

    const draw = (now: number) => {
      if (disposed) return;
      raf = 0;
      const dt = Math.min(0.033, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const targetVx = clamp01(progressRef.current);
      if (!motionEnabled || !active || Math.abs(targetVx - smoothVx) > 0.6) {
        smoothVx = targetVx;
        velVx = 0;
      } else {
        const omega = 13.5;
        const f = 1 + 2 * dt * omega;
        const oo = omega * omega;
        const hoo = dt * oo;
        const hhoo = dt * hoo;
        const detInv = 1 / (f + hhoo);
        const detPos = f * smoothVx + dt * velVx + hhoo * targetVx;
        const detVel = velVx + hoo * (targetVx - smoothVx);
        smoothVx = clamp01(detPos * detInv);
        velVx = detVel * detInv;
        if (Math.abs(targetVx - smoothVx) < 0.0005 && Math.abs(velVx) < 0.002) {
          smoothVx = targetVx;
          velVx = 0;
        }
      }

      const flockReady = !motionEnabled || !active || smoothVx >= 0.955 || targetVx >= 0.98;
      notifyDone(flockReady);

      const flockFinished = !motionEnabled || !active || smoothVx >= 0.998;

      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const targetW = Math.floor(vw * dpr);
      const targetH = Math.floor(vh * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      if (active && motionEnabled && smoothVx > 0.002 && !flockFinished) {
        const handoffFade = smoothVx > 0.96 ? Math.max(0, 1 - (smoothVx - 0.96) / 0.038) : 1;
        ctx.globalAlpha = handoffFade;

        const rawSrc = srcRectRef.current;
        const srcRect =
          rawSrc && rawSrc.width >= 120 && rawSrc.height >= 70 ? rawSrc : fallbackSrcRect(vw, vh);
        const rawDst = dstRectRef.current;
        const dstRect =
          rawDst && rawDst.width >= 120 && rawDst.height >= 70 ? rawDst : fallbackDstRect(vw, vh);

        const srcCw = srcRect.width / COLS;
        const srcCh = srcRect.height / ROWS;
        const dstCw = dstRect.width / COLS;
        const dstCh = dstRect.height / ROWS;

        const srcCx = srcRect.left + srcRect.width * 0.5;
        const srcCy = srcRect.top + srcRect.height * 0.5;
        const dstCx = dstRect.left + dstRect.width * 0.5;
        const dstCy = dstRect.top + dstRect.height * 0.5;

        // Phase 1 horizontal scanlines inside Hero card rasterization
        if (smoothVx < 0.3) {
          const scanAlpha =
            clamp01(smoothVx / 0.1) * (1 - clamp01((smoothVx - 0.18) / 0.12)) * 0.045;
          if (scanAlpha > 0.002) {
            ctx.strokeStyle = `rgba(210, 224, 248, ${scanAlpha.toFixed(4)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let r = 0; r < ROWS; r++) {
              const sy = Math.round(srcRect.top + (r + 0.5) * srcCh) + 0.5;
              ctx.moveTo(srcRect.left, sy);
              ctx.lineTo(srcRect.left + srcRect.width, sy);
            }
            ctx.stroke();
          }
        }

        // Phase 3 subtle horizontal scanlines inside Work target matrix before exact handoff
        if (smoothVx > 0.72) {
          const dstScanAlpha = clamp01((smoothVx - 0.72) / 0.24) * 0.032;
          if (dstScanAlpha > 0.002) {
            ctx.strokeStyle = `rgba(242, 242, 239, ${dstScanAlpha.toFixed(4)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let r = 0; r < ROWS; r++) {
              const sy = Math.round(dstRect.top + (r + 0.5) * dstCh) + 0.5;
              ctx.moveTo(dstRect.left, sy);
              ctx.lineTo(dstRect.left + dstRect.width, sy);
            }
            ctx.stroke();
          }
        }

        const srcRgb = srcRgbRef.current;
        const dstRgb = dstRgbRef.current;
        const rasterAlpha = clamp01((smoothVx - 0.01) / 0.14);
        const srcBaseSz = Math.min(srcCw, srcCh) * 0.35;
        const dstBaseSz = Math.min(dstCw, dstCh) * 0.35;
        const srcBaseLw = Math.max(1.15, Math.min(srcCw, srcCh) * 0.12);
        const dstBaseLw = Math.max(1.25, Math.min(dstCw, dstCh) * 0.13);

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const coolTrails: number[] = [];
        const warmTrails: number[] = [];
        const buckets = new Map<string, number[]>();

        const evalPath = (
          p: ParticleMeta,
          u: number,
          sx: number,
          sy: number,
          dx: number,
          dy: number
        ): [number, number] => {
          const eu = u * u * (3 - 2 * u);
          const omu = 1 - eu;
          const p1x = srcCx - vw * 0.09 + (p.h3 - 0.5) * vw * 0.15;
          const p1y = srcCy - vh * 0.29 + (p.h4 - 0.5) * vh * 0.13;
          const p2x = dstCx + vw * 0.08 + (p.h2 - 0.5) * vw * 0.14;
          const p2y = dstCy - vh * 0.17 + (p.h1 - 0.5) * vh * 0.15;

          const bx =
            omu * omu * omu * sx +
            3 * omu * omu * eu * p1x +
            3 * omu * eu * eu * p2x +
            eu * eu * eu * dx;
          const by =
            omu * omu * omu * sy +
            3 * omu * omu * eu * p1y +
            3 * omu * eu * eu * p2y +
            eu * eu * eu * dy;

          // Swirling murmuration S-stream envelope
          const sinU = Math.sin(u * Math.PI);
          const streamPhase = p.r * 0.17 + p.c * 0.08 + smoothVx * 3.8;
          const swirlX = Math.sin(streamPhase + p.h3 * 2.1) * vw * 0.042 * sinU;
          const swirlY = Math.cos(streamPhase * 0.85 + p.h4 * 2.1) * vh * 0.028 * sinU;
          return [bx + swirlX, by + swirlY];
        };

        for (let i = 0; i < TOTAL; i++) {
          const p = PARTICLES[i];
          const sx = srcRect.left + p.uNorm * srcRect.width;
          const sy = srcRect.top + p.vNorm * srcRect.height;
          const dx = dstRect.left + p.uNorm * dstRect.width;
          const dy = dstRect.top + p.vNorm * dstRect.height;

          const u = clamp01((smoothVx - p.depart) / (p.arrive - p.depart));
          const [px, py] = evalPath(p, u, sx, sy, dx, dy);

          // Target Work RGB matching WorkSection.tsx lifted gamma + dim slate floor
          const rawTr = dstRgb ? dstRgb.r[i] : 220;
          const rawTg = dstRgb ? dstRgb.g[i] : 225;
          const rawTb = dstRgb ? dstRgb.b[i] : 235;
          const tLuma = (0.299 * rawTr + 0.587 * rawTg + 0.114 * rawTb) / 255;
          const tIsDim = tLuma < 0.055;
          const tBoosted = tIsDim ? 0 : Math.pow(Math.min(1, tLuma * 1.38), 0.62);
          const tr = tIsDim ? 92 : Math.min(255, rawTr * 1.12);
          const tg = tIsDim ? 112 : Math.min(255, rawTg * 1.12);
          const tb = tIsDim ? 146 : Math.min(255, rawTb * 1.12);
          const tAlpha = tIsDim ? 0.16 : Math.min(0.98, 0.12 + tBoosted * 0.88);

          // Source Hero raster RGB
          const sr = srcRgb ? srcRgb.r[i] : 185;
          const sg = srcRgb ? srcRgb.g[i] : 205;
          const sb = srcRgb ? srcRgb.b[i] : 230;
          const sLuma = (0.299 * sr + 0.587 * sg + 0.114 * sb) / 255;
          const sIsBright = sLuma > 0.18;
          const sR = sIsBright ? Math.min(255, sr * 1.18 + 38) : 118;
          const sG = sIsBright ? Math.min(255, sg * 1.18 + 42) : 136;
          const sB = sIsBright ? Math.min(255, sb * 1.18 + 48) : 166;
          const sAlpha = (sIsBright ? Math.min(0.96, 0.28 + sLuma * 0.72) : 0.24) * rasterAlpha;

          // Compute flight direction, trailing wing streak & dynamic orientation
          const sinU = Math.sin(u * Math.PI);
          let angle = 0;
          if (u > 0.005 && u < 0.995) {
            const uNext = Math.min(1, u + 0.015);
            const [nx, ny] = evalPath(p, uNext, sx, sy, dx, dy);
            const vx = nx - px;
            const vy = ny - py;
            const mag = Math.hypot(vx, vy);
            if (mag > 0.05) {
              const heading = Math.atan2(vy, vx) - Math.PI * 0.5;
              let delta = heading % (Math.PI * 2);
              if (delta > Math.PI) delta -= Math.PI * 2;
              if (delta < -Math.PI) delta += Math.PI * 2;
              angle = delta * sinU * 0.72;

              if (u > 0.08 && u < 0.93) {
                const trailLen = (10 + p.h2 * 14) * sinU;
                const ux = vx / mag;
                const uy = vy / mag;
                const targetArr = p.isOuter && u > 0.55 ? warmTrails : coolTrails;
                targetArr.push(px - ux * trailLen, py - uy * trailLen, px, py);
              }
            }
          }

          // Color morph: Source raster -> White/ice-blue flock -> Orange rim dive -> Exact Work RGB
          let cr: number;
          let cg: number;
          let cb: number;
          let alpha: number;

          if (u <= 0) {
            cr = sR;
            cg = sG;
            cb = sB;
            alpha = sAlpha;
          } else if (u < 0.74) {
            const flockMix = clamp01(u / 0.24);
            const warmGlint = p.isOuter && u > 0.48 ? clamp01((u - 0.48) / 0.26) : 0;
            const fR = p.h1 > 0.42 ? 242 : 162;
            const fG = p.h1 > 0.42 ? 244 : 186;
            const fB = p.h1 > 0.42 ? 248 : 224;
            const bR = fR + (251 - fR) * warmGlint;
            const bG = fG + (94 - fG) * warmGlint;
            const bB = fB + (40 - fB) * warmGlint;
            cr = sR + (bR - sR) * flockMix;
            cg = sG + (bG - sG) * flockMix;
            cb = sB + (bB - sB) * flockMix;
            const midA = 0.58 + p.h2 * 0.34;
            alpha = sAlpha + (midA - sAlpha) * flockMix;
          } else {
            const landMix = clamp01((u - 0.74) / 0.26);
            const lm = landMix * landMix * (3 - 2 * landMix);
            const warmGlint = p.isOuter ? 1 - lm * 0.85 : 0;
            const fR = p.h1 > 0.42 ? 242 : 178;
            const fG = p.h1 > 0.42 ? 244 : 196;
            const fB = p.h1 > 0.42 ? 248 : 228;
            const startR = fR + (251 - fR) * warmGlint;
            const startG = fG + (94 - fG) * warmGlint;
            const startB = fB + (40 - fB) * warmGlint;
            const startA = p.isOuter ? 0.82 : 0.76;

            cr = startR + (tr - startR) * lm;
            cg = startG + (tg - startG) * lm;
            cb = startB + (tb - startB) * lm;
            alpha = startA + (tAlpha - startA) * lm;
          }

          if (alpha <= 0.015) continue;

          const euSize = u * u * (3 - 2 * u);
          const sz = (srcBaseSz + (dstBaseSz - srcBaseSz) * euSize) * (1 + sinU * 0.14);

          const cos = Math.abs(angle) > 0.01 ? Math.cos(angle) : 1;
          const sin = Math.abs(angle) > 0.01 ? Math.sin(angle) : 0;
          const lx = sz * 0.92;
          const ty = -sz * 0.56;
          const by = sz * 0.62;

          const x1 = px - lx * cos - ty * sin;
          const y1 = py - lx * sin + ty * cos;
          const x2 = px - by * sin;
          const y2 = py + by * cos;
          const x3 = px + lx * cos - ty * sin;
          const y3 = py + lx * sin + ty * cos;

          let key: string;
          if (u >= 0.99 && tIsDim) {
            key = '92,112,146,0.16';
          } else {
            const qR = Math.min(255, Math.round(cr / 16) * 16);
            const qG = Math.min(255, Math.round(cg / 16) * 16);
            const qB = Math.min(255, Math.round(cb / 16) * 16);
            const qA = Math.min(0.98, Math.max(0.04, Math.round(alpha / 0.04) * 0.04));
            key = `${qR},${qG},${qB},${qA.toFixed(2)}`;
          }

          let list = buckets.get(key);
          if (!list) {
            list = [];
            buckets.set(key, list);
          }
          list.push(x1, y1, x2, y2, x3, y3);
        }

        // Batch ALL motion trails into just 2 stroke calls
        if (coolTrails.length > 0) {
          ctx.lineWidth = 0.75;
          ctx.strokeStyle = 'rgba(222, 232, 248, 0.14)';
          ctx.beginPath();
          for (let k = 0; k < coolTrails.length; k += 4) {
            ctx.moveTo(coolTrails[k], coolTrails[k + 1]);
            ctx.lineTo(coolTrails[k + 2], coolTrails[k + 3]);
          }
          ctx.stroke();
        }
        if (warmTrails.length > 0) {
          ctx.lineWidth = 0.75;
          ctx.strokeStyle = 'rgba(251, 94, 40, 0.16)';
          ctx.beginPath();
          for (let k = 0; k < warmTrails.length; k += 4) {
            ctx.moveTo(warmTrails[k], warmTrails[k + 1]);
            ctx.lineTo(warmTrails[k + 2], warmTrails[k + 3]);
          }
          ctx.stroke();
        }

        // Batch all 1,620 chevrons by quantized style bucket
        ctx.lineWidth = srcBaseLw + (dstBaseLw - srcBaseLw) * clamp01((smoothVx - 0.25) / 0.65);
        buckets.forEach((pts, style) => {
          ctx.strokeStyle = `rgba(${style})`;
          ctx.beginPath();
          for (let k = 0; k < pts.length; k += 6) {
            ctx.moveTo(pts[k], pts[k + 1]);
            ctx.lineTo(pts[k + 2], pts[k + 3]);
            ctx.lineTo(pts[k + 4], pts[k + 5]);
          }
          ctx.stroke();
        });

        ctx.globalAlpha = 1;
      }

      if (
        active &&
        motionEnabled &&
        (Math.abs(targetVx - smoothVx) > 0.0005 || Math.abs(velVx) > 0.002 || (smoothVx > 0.002 && !flockFinished))
      ) {
        raf = requestAnimationFrame(draw);
      }
    };

    const ensureRaf = () => {
      if (disposed || raf !== 0) return;
      lastNow = performance.now();
      raf = requestAnimationFrame(draw);
    };

    window.addEventListener('scroll', ensureRaf, { passive: true });
    window.addEventListener('resize', ensureRaf, { passive: true });
    ensureRaf();

    return () => {
      disposed = true;
      window.removeEventListener('scroll', ensureRaf);
      window.removeEventListener('resize', ensureRaf);
      cancelAnimationFrame(raf);
    };
  }, [active, motionEnabled, progressRef, srcRectRef, dstRectRef]);

  if (!active) return null;

  return <canvas ref={canvasRef} className="vx-flock-canvas" aria-hidden="true" />;
};
