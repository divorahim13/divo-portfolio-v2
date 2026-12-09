import React, { useEffect, useRef } from 'react';

interface FlockTransitionProps {
  active: boolean;
  onDone: () => void;
}

interface TunnelChevron {
  baseAngle: number;
  spiralSpin: number;
  startR: number;
  endRScale: number;
  delayMs: number;
  tone: 'orange' | 'white' | 'ice';
  baseScale: number;
}

interface WarpStreak {
  angle: number;
  delayMs: number;
  lenMul: number;
  orange: boolean;
}

const TOTAL_DURATION = 1350;
const CHEVRON_COUNT = 420;
const STREAK_COUNT = 48;

const CHEVRONS: TunnelChevron[] = Array.from({ length: CHEVRON_COUNT }, (_, i) => {
  const frac = i / CHEVRON_COUNT;
  return {
    baseAngle: frac * Math.PI * 2 + (Math.sin(i * 19.7) * 0.5 + 0.5) * 0.42,
    spiralSpin: 0.45 + ((i * 7) % 13) * 0.075,
    startR: 96 + ((i * 23) % 70),
    endRScale: 0.72 + ((i * 17) % 10) * 0.055,
    delayMs: 85 + (i % 24) * 14,
    tone: i % 5 === 0 ? 'orange' : i % 2 === 0 ? 'white' : 'ice',
    baseScale: 0.75 + ((i * 11) % 9) * 0.1,
  };
});

const STREAKS: WarpStreak[] = Array.from({ length: STREAK_COUNT }, (_, i) => ({
  angle: (i / STREAK_COUNT) * Math.PI * 2 + Math.sin(i * 7.3) * 0.08,
  delayMs: (i % 6) * 28,
  lenMul: 0.14 + (i % 4) * 0.045,
  orange: i % 4 === 0,
}));

export const FlockTransition: React.FC<FlockTransitionProps> = ({ active, onDone }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const start = performance.now();
    let raf = 0;
    let disposed = false;

    const draw = (now: number) => {
      if (disposed) return;
      const elapsed = now - start;
      const tGlobal = Math.min(1, elapsed / TOTAL_DURATION);

      const w = window.innerWidth || 1440;
      const h = window.innerHeight || 900;
      const tw = Math.floor(w * dpr);
      const th = Math.floor(h * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxDiag = Math.hypot(cx, cy) * 1.18;

      const stageFadeOut = elapsed > 850 ? Math.max(0, 1 - (elapsed - 850) / 500) : 1;

      // Stage 1 (0..420ms): Expanding portal iris rings + radial warp speed-streaks
      if (elapsed < 560) {
        const irisRaw = Math.min(1, elapsed / 440);
        const irisEase = 1 - Math.pow(1 - irisRaw, 3);
        const irisFade = (1 - Math.min(1, Math.max(0, (elapsed - 160) / 380))) * stageFadeOut;

        if (irisFade > 0.01) {
          const rings = [
            { r: 120 + (maxDiag - 120) * irisEase, w: 2.4, color: `rgba(251, 94, 40, ${(irisFade * 0.92).toFixed(3)})` },
            { r: 110 + (maxDiag - 110) * Math.pow(irisEase, 0.86), w: 1.5, color: `rgba(242, 242, 239, ${(irisFade * 0.55).toFixed(3)})` },
            { r: 90 + (maxDiag - 90) * Math.pow(irisEase, 1.16), w: 1.2, color: `rgba(251, 94, 40, ${(irisFade * 0.42).toFixed(3)})` },
          ];
          for (const rg of rings) {
            ctx.strokeStyle = rg.color;
            ctx.lineWidth = rg.w;
            ctx.beginPath();
            ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Batched 48 radial warp streaks
        const coolS: number[] = [];
        const orangeS: number[] = [];
        for (let i = 0; i < STREAK_COUNT; i++) {
          const st = STREAKS[i];
          const se = elapsed - st.delayMs;
          if (se <= 0 || se > 360) continue;
          const sp = Math.min(1, se / 340);
          const ease = sp * sp * (3 - 2 * sp);
          const rOuter = 135 + ease * maxDiag * 0.92;
          const rInner = Math.max(110, rOuter - maxDiag * st.lenMul * Math.sin(sp * Math.PI));
          const cosA = Math.cos(st.angle);
          const sinA = Math.sin(st.angle);
          const target = st.orange ? orangeS : coolS;
          target.push(cx + cosA * rInner, cy + sinA * rInner, cx + cosA * rOuter, cy + sinA * rOuter);
        }

        const streakFade = Math.max(0, 1 - elapsed / 460) * stageFadeOut;
        if (streakFade > 0.01) {
          ctx.lineCap = 'round';
          ctx.lineWidth = 1.35;
          if (coolS.length > 0) {
            ctx.strokeStyle = `rgba(220, 232, 250, ${(streakFade * 0.44).toFixed(3)})`;
            ctx.beginPath();
            for (let k = 0; k < coolS.length; k += 4) {
              ctx.moveTo(coolS[k], coolS[k + 1]);
              ctx.lineTo(coolS[k + 2], coolS[k + 3]);
            }
            ctx.stroke();
          }
          if (orangeS.length > 0) {
            ctx.strokeStyle = `rgba(251, 94, 40, ${(streakFade * 0.65).toFixed(3)})`;
            ctx.beginPath();
            for (let k = 0; k < orangeS.length; k += 4) {
              ctx.moveTo(orangeS[k], orangeS[k + 1]);
              ctx.lineTo(orangeS[k + 2], orangeS[k + 3]);
            }
            ctx.stroke();
          }
        }
      }

      // Stage 2 & 3 (100..1350ms): 420 batched spiral 'v'-chevrons erupting cleanly in pseudo-3D depth
      const coolTrails: number[] = [];
      const warmTrails: number[] = [];
      const buckets = new Map<string, number[]>();

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < CHEVRON_COUNT; i++) {
        const ch = CHEVRONS[i];
        const ce = elapsed - ch.delayMs;
        if (ce <= 0) continue;
        const u = Math.min(1, ce / 960);
        if (u >= 1) continue;

        const eu = 1 - Math.pow(1 - u, 2.35);
        const radius = ch.startR + eu * (maxDiag * ch.endRScale);
        const theta = ch.baseAngle + eu * ch.spiralSpin;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        const px = cx + cosT * radius;
        const py = cy + sinT * radius;

        // Tangent radial+spiral flight velocity for inline chevron heading
        const uPrev = Math.max(0, u - 0.03);
        const euPrev = 1 - Math.pow(1 - uPrev, 2.35);
        const rPrev = ch.startR + euPrev * (maxDiag * ch.endRScale);
        const tPrev = ch.baseAngle + euPrev * ch.spiralSpin;
        const tx = cx + Math.cos(tPrev) * rPrev;
        const ty = cy + Math.sin(tPrev) * rPrev;

        const vx = px - tx;
        const vy = py - ty;
        const mag = Math.hypot(vx, vy) || 1;
        const heading = Math.atan2(vy, vx) + Math.PI * 0.5;
        const cosH = Math.cos(heading);
        const sinH = Math.sin(heading);

        const alphaEnv = Math.min(1, u / 0.14) * (1 - Math.pow(u, 2.6)) * stageFadeOut;
        if (alphaEnv <= 0.02) continue;

        // Tapered trailing motion tail behind spiral chevron
        const tailLen = 14 + eu * 26;
        const tailArr = ch.tone === 'orange' ? warmTrails : coolTrails;
        tailArr.push(px - (vx / mag) * tailLen, py - (vy / mag) * tailLen, px, py);

        // Pseudo-3D perspective growth as chevron races outward past viewport
        const sz = (5.2 + eu * 10.5) * ch.baseScale;
        const lx = sz * 0.92;
        const topY = -sz * 0.56;
        const tipY = sz * 0.62;

        const x1 = px - lx * cosH - topY * sinH;
        const y1 = py - lx * sinH + topY * cosH;
        const x2 = px - tipY * sinH;
        const y2 = py + tipY * cosH;
        const x3 = px + lx * cosH - topY * sinH;
        const y3 = py + lx * sinH + topY * cosH;

        const qA = Math.min(0.96, Math.round(alphaEnv / 0.12) * 0.12);
        const colorPrefix =
          ch.tone === 'orange' ? '251,94,40' : ch.tone === 'white' ? '242,242,239' : '170,192,226';
        const key = `${colorPrefix},${qA.toFixed(2)}`;
        let pts = buckets.get(key);
        if (!pts) {
          pts = [];
          buckets.set(key, pts);
        }
        pts.push(x1, y1, x2, y2, x3, y3);
      }

      if (coolTrails.length > 0) {
        ctx.lineWidth = 0.85;
        ctx.strokeStyle = `rgba(210, 224, 246, ${(0.18 * stageFadeOut).toFixed(3)})`;
        ctx.beginPath();
        for (let k = 0; k < coolTrails.length; k += 4) {
          ctx.moveTo(coolTrails[k], coolTrails[k + 1]);
          ctx.lineTo(coolTrails[k + 2], coolTrails[k + 3]);
        }
        ctx.stroke();
      }
      if (warmTrails.length > 0) {
        ctx.lineWidth = 0.95;
        ctx.strokeStyle = `rgba(251, 94, 40, ${(0.24 * stageFadeOut).toFixed(3)})`;
        ctx.beginPath();
        for (let k = 0; k < warmTrails.length; k += 4) {
          ctx.moveTo(warmTrails[k], warmTrails[k + 1]);
          ctx.lineTo(warmTrails[k + 2], warmTrails[k + 3]);
        }
        ctx.stroke();
      }

      ctx.lineWidth = 1.65;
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

      if (tGlobal < 1) {
        raf = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, w, h);
        onDoneRef.current();
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, [active]);

  if (!active) return null;
  return <canvas ref={canvasRef} className="flock-canvas" aria-hidden="true" />;
};
