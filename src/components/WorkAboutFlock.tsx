import React, { useEffect, useRef } from 'react';
import type { ScreenRect } from './HeroWorkFlock';

export interface WorkAboutPhase {
  hidingWork: boolean;
  aboutInbound: boolean;
  aboutPinnedEarly: boolean;
  aboutCardWiping: boolean;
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
  assembleDelay: number;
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

      // Diagonal top-left -> bottom-right wave off Row 06 preview
      const diag = (c / (COLS - 1)) * 0.56 + (r / (ROWS - 1)) * 0.44;
      const peelStart = 0.08 + diag * 0.28 + h1 * 0.04;

      // Left-to-right assembly onto Card 01/06
      const assembleDelay = u * 0.10 + h2 * 0.03;

      out.push({
        c,
        r,
        u,
        v,
        peelStart,
        peelDur: 0.22 + h2 * 0.05,
        assembleDelay,
        h1,
        h2,
        h3,
        isWarm: h3 < 0.16,
        orbitAng: h1 * Math.PI * 2,
        orbitRx: 28 + Math.pow(h2, 0.72) * 180,
        orbitRy: 16 + Math.pow(h3, 0.78) * 98,
        flutterPhase: h1 * 18.0 + h2 * 7.0,
      });
    }
  }
  return out;
}

const FLOCK_CELLS = buildFlockCells();

const setAboutCssVars = (reveal: string | null, cardWipe: string | null, otherCards: string | null) => {
  const el = document.getElementById('about');
  if (!el) return;
  if (reveal === null) el.style.removeProperty('--op-reveal');
  else el.style.setProperty('--op-reveal', reveal);

  if (cardWipe === null) el.style.removeProperty('--card0-wipe');
  else el.style.setProperty('--card0-wipe', cardWipe);

  if (otherCards === null) el.style.removeProperty('--op-other-cards');
  else el.style.setProperty('--op-other-cards', otherCards);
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
      setAboutCssVars(null, null, null);
      onPhaseChangeRef.current?.({
        hidingWork: false,
        aboutInbound: false,
        aboutPinnedEarly: false,
        aboutCardWiping: false,
      });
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
    let lastCardWiping = false;
    let lastCssSig = '';
    let peelFired = smoothWa > 0.14;

    const emitPhase = (
      hidingWork: boolean,
      aboutInbound: boolean,
      aboutPinnedEarly: boolean,
      aboutCardWiping: boolean
    ) => {
      if (
        hidingWork !== lastHidingWork ||
        aboutInbound !== lastAboutInbound ||
        aboutPinnedEarly !== lastPinnedEarly ||
        aboutCardWiping !== lastCardWiping
      ) {
        lastHidingWork = hidingWork;
        lastAboutInbound = aboutInbound;
        lastPinnedEarly = aboutPinnedEarly;
        lastCardWiping = aboutCardWiping;
        onPhaseChangeRef.current?.({ hidingWork, aboutInbound, aboutPinnedEarly, aboutCardWiping });
      }
    };

    const draw = (now: number) => {
      raf = 0;
      if (disposed) return;

      const dt = Math.min(0.033, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const targetWa = clamp01(progressRef.current);
      // Reference shows no arrow flock inside #about: fade the flock out early in the
      // work->about morph so only the peel/transition keeps arrows, then AboutExact owns
      // the visuals (spine, node, cards).
      const flockFade = smoothWa < 0.3 ? 1 : Math.max(0, 1 - (smoothWa - 0.3) / 0.15);
      canvas.style.opacity = flockFade.toFixed(3);
      if (Math.abs(targetWa - smoothWa) > 0.55) {
        smoothWa = targetWa;
        velWa = 0;
      } else {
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
        setAboutCssVars(null, null, null);
        emitPhase(false, false, false, false);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      const hidingWork = smoothWa > 0.035;
      const aboutPinnedEarly = targetWa > 0.01 && targetWa < 0.996;
      const aboutInbound = Math.max(smoothWa, targetWa) > 0.004 && smoothWa < 0.64;
      const aboutCardWiping = smoothWa > 0.004 && smoothWa < 0.994;
      emitPhase(hidingWork, aboutInbound, aboutPinnedEarly, aboutCardWiping);

      if (smoothWa > 0.004 && smoothWa < 0.994) {
        // Reveal header/spine early (0.64..0.78), wipe Card 01/06 cleanly left->right (0.78..0.985), fade Card 02/06 last (0.86..0.98)
        const opRev = quintic((smoothWa - 0.64) / 0.14).toFixed(3);
        const c0Wipe = quintic((smoothWa - 0.78) / 0.205).toFixed(3);
        const otherC = quintic((smoothWa - 0.86) / 0.12).toFixed(3);
        const sig = `${opRev}|${c0Wipe}|${otherC}`;
        if (sig !== lastCssSig) {
          lastCssSig = sig;
          setAboutCssVars(opRev, c0Wipe, otherC);
        }
      } else if (lastCssSig !== 'NONE') {
        lastCssSig = 'NONE';
        setAboutCssVars(null, null, null);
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
        const dstCellW = (dstCard.width - 16) / COLS;
        const dstCellH = (dstCard.height - 16) / ROWS;
        const dstSz = Math.min(dstCellW, dstCellH) * 0.42;
        const baseLw = Math.max(1.25, Math.min(cellW, cellH) * 0.13);

        const whiteLift = quintic(wa / 0.22);
        const timeSec = now * 0.001;

        const flockDrift = quintic((wa - 0.24) / 0.40);
        const flockCx = vw * (0.37 + flockDrift * 0.14);
        const flockCy = vh * (0.26 + flockDrift * 0.10);

        // ===== 1. RISING HAIRLINE (aligns cleanly at dstCard.top!) + V-NOTCH ORB -> VERTICAL STEM =====
        const lineAppear = smooth((wa - 0.38) / 0.13);
        const lineFadeOut = 1 - smooth((wa - 0.72) / 0.10);
        const lineAlpha = lineAppear * lineFadeOut;

        const riseU = easeOutQuart((wa - 0.38) / 0.26);
        const yLine = vh * 0.90 + (dstCard.top - vh * 0.90) * riseU;

        // Orb: flock -> dives onto (centerX, dstCard.top) V-notch -> descends stem to finalNodeY (exact 2021 node!)
        const orbAppear = smooth((wa - 0.05) / 0.14);
        const orbHandOff = 1 - smooth((wa - 0.86) / 0.10);
        const orbAlpha = orbAppear * orbHandOff;

        const orbDiveU = quintic((wa - 0.38) / 0.23); // 0.38..0.61: dives to hairline
        const orbDropU = quintic((wa - 0.62) / 0.15); // 0.62..0.77: rebounds & descends along vertical spine to finalNodeY

        const impactIn = smooth((wa - 0.54) / 0.07);
        const impactOut = 1 - smooth((wa - 0.61) / 0.10);
        const notchDepth = Math.max(0, impactIn * impactOut * 34);

        const orbStartX = vw * 0.34;
        const orbStartY = vh * 0.23;
        const orbArcLiftX = vw * 0.41;
        const orbArcLiftY = vh * 0.32;

        const invD = 1 - orbDiveU;
        const diveX =
          invD * invD * orbStartX + 2 * invD * orbDiveU * orbArcLiftX + orbDiveU * orbDiveU * centerX;
        const diveY =
          invD * invD * orbStartY +
          2 * invD * orbDiveU * orbArcLiftY +
          orbDiveU * orbDiveU * (yLine + notchDepth);

        const orbX = diveX + (centerX - diveX) * orbDropU;
        const orbY =
          wa < 0.62 ? diveY : yLine + notchDepth + (finalNodeY - (yLine + notchDepth)) * orbDropU;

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
            const tensionA = clamp01(notchDepth / 32) * lineAlpha * 0.65;
            ctx.strokeStyle = `rgba(251, 94, 40, ${tensionA.toFixed(3)})`;
            ctx.lineWidth = 1.65;
            ctx.beginPath();
            ctx.moveTo(centerX - notchHalfW * 0.72, yLine);
            ctx.quadraticCurveTo(centerX - notchHalfW * 0.28, yLine, centerX, apexY);
            ctx.quadraticCurveTo(centerX + notchHalfW * 0.28, yLine, centerX + notchHalfW * 0.72, yLine);
            ctx.stroke();
          }
        }

        // ===== 2. FIRST CARD PARTICLE SHELL (`dstCard`) + WHITE SCAN-BAR =====
        // Particle card appears as dark rounded box (`dstCard`) once flock begins assembling onto it (wa = 0.62..0.78),
        // then smoothly unclips real Card 01/06 text left->right during wa = 0.78..0.985!
        const cardShellIn = smooth((wa - 0.60) / 0.10);
        const cardWipe = quintic((wa - 0.78) / 0.205); // exact sync with --card0-wipe!
        const wipeX = dstCard.left + cardWipe * dstCard.width;

        if (cardShellIn > 0.01 && cardWipe < 0.995) {
          // Dark rounded particle-card backing clipped ONLY to the un-wiped right region [wipeX .. dstCard.right]
          ctx.save();
          ctx.beginPath();
          ctx.rect(wipeX, dstCard.top - 4, dstCard.left + dstCard.width - wipeX + 8, dstCard.height + 8);
          ctx.clip();

          ctx.fillStyle = `rgba(16, 20, 29, ${(0.94 * cardShellIn).toFixed(3)})`;
          ctx.strokeStyle = `rgba(242, 242, 239, ${(0.14 * cardShellIn).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(dstCard.left, dstCard.top, dstCard.width, dstCard.height, 14);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Left vertical white anchor stem descending with orb (matches skhiladze shot_3..shot_6 & user upload!)
        const stemGrow = smooth((wa - 0.62) / 0.14);
        const stemFade = 1 - smooth((wa - 0.90) / 0.09);
        const stemAlpha = stemGrow * stemFade;
        if (stemAlpha > 0.01) {
          const stemBotY = dstCard.top + (finalNodeY - dstCard.top) * easeOutQuart(stemGrow);
          ctx.strokeStyle = `rgba(242, 242, 239, ${(0.88 * stemAlpha).toFixed(3)})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(centerX, dstCard.top);
          ctx.lineTo(centerX, stemBotY);
          ctx.stroke();
        }

        // ===== 3. BATCHED 54x30 CHEVRONS: ROW 06 -> FLOCK -> ORDERED CARD MATRIX + SCANLINE WIPE =====
        const rgb = rgbRef.current;
        const coolTrails: number[] = [];
        const warmTrails: number[] = [];
        const scanDashes: number[] = [];
        const cardBuckets = new Map<string, number[]>();

        // Sweeping build scanbar left->right as flock locks into dstCard
        const scanBuild = quintic((wa - 0.62) / 0.16);
        const activeScanX =
          cardWipe > 0.005
            ? wipeX
            : dstCard.left + scanBuild * dstCard.width;

        for (let i = 0; i < COUNT; i++) {
          const cell = FLOCK_CELLS[i];
          const gx = srcRect.left + cell.u * srcRect.width;
          const gy = srcRect.top + cell.v * srcRect.height;

          const peelU = quintic((wa - cell.peelStart) / cell.peelDur);
          const assembleU = quintic((wa - (0.58 + cell.assembleDelay)) / 0.18);

          const rawR = rgb ? rgb.r[i] : 200;
          const rawG = rgb ? rgb.g[i] : 210;
          const rawB = rgb ? rgb.b[i] : 225;
          const luma = (0.299 * rawR + 0.587 * rawG + 0.114 * rawB) / 255;

          let px = gx;
          let py = gy;
          let rot = 0;
          let sz = baseSz;

          const dstX = dstCard.left + 8 + cell.u * (dstCard.width - 16);
          const dstY = dstCard.top + 8 + cell.v * (dstCard.height - 16);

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
            const flockSz = baseSz * (1 + peelU * (0.25 + cell.h3 * 0.18));

            if (assembleU <= 0.001) {
              px = flockX;
              py = flockY;
              rot = flockRot;
              sz = flockSz;

              const flightTrail = Math.sin(peelU * Math.PI);
              if (flightTrail > 0.22 && (i & 1) === 0) {
                const mag = Math.hypot(vx, vy) || 1;
                const tLen = (6 + cell.h2 * 9) * flightTrail;
                const arr = cell.isWarm ? warmTrails : coolTrails;
                arr.push(px - (vx / mag) * tLen, py - (vy / mag) * tLen, px, py);
              }
            } else {
              const lCtrlX = (flockX + dstX) * 0.5 + 32 * (cell.h2 - 0.2);
              const lCtrlY = Math.min(flockY, dstY) - 18 * (1 - assembleU);
              const invA = 1 - assembleU;

              px = invA * invA * flockX + 2 * invA * assembleU * lCtrlX + assembleU * assembleU * dstX;
              py = invA * invA * flockY + 2 * invA * assembleU * lCtrlY + assembleU * assembleU * dstY;

              const lvx = 2 * invA * (lCtrlX - flockX) + 2 * assembleU * (dstX - lCtrlX);
              const lvy = 2 * invA * (lCtrlY - flockY) + 2 * assembleU * (dstY - lCtrlY);
              const diveHeading = Math.atan2(lvy, lvx) - Math.PI * 0.5;
              const settleRot = diveHeading * (1 - assembleU);
              rot = flockRot * (1 - assembleU) + settleRot * assembleU;
              sz = flockSz + (dstSz - flockSz) * assembleU;

              const diveTrail = Math.sin(assembleU * Math.PI);
              if (diveTrail > 0.18 && (i & 1) === 0) {
                const mag = Math.hypot(lvx, lvy) || 1;
                const tLen = (6 + cell.h1 * 8) * diveTrail;
                const arr = cell.isWarm ? warmTrails : coolTrails;
                arr.push(px - (lvx / mag) * tLen, py - (lvy / mag) * tLen, px, py);
              }
            }
          }

          // Smooth left-to-right wipe out as Card 01/06 real typography wipes in!
          let wipeVis = 1;
          let scanGlow = 0;
          if (cardWipe > 0.002) {
            const distFromWipe = px - wipeX; // negative = already wiped (revealed real text left of bar)
            wipeVis = clamp01((distFromWipe + 18) / 26);
            scanGlow = Math.exp(-Math.pow((distFromWipe - 10) / 26, 2));
            if (wipeVis <= 0.015) continue;

            // Emit fine horizontal '-' stipple bursts right ahead of the scan-bar edge (matches user screenshot & skhiladze!)
            if (distFromWipe > -6 && distFromWipe < 52 && cell.h1 > 0.42) {
              const dashLen = 4 + cell.h2 * 10;
              scanDashes.push(px, py, px + dashLen, py);
            }
          } else if (assembleU > 0.6) {
            const distFromScan = px - activeScanX;
            scanGlow = Math.exp(-Math.pow(distFromScan / 26, 2)) * (1 - smooth((wa - 0.78) / 0.04));
            if (distFromScan > 0 && distFromScan < 48 && cell.h1 > 0.48) {
              scanDashes.push(px, py, px + (4 + cell.h2 * 8), py);
            }
          }

          // Compute exact particle color & opacity
          let cr: number;
          let cg: number;
          let cb: number;
          let alpha: number;

          if (assembleU > 0.15) {
            // Blend from flight flock into Row 06 RGB artwork matrix inside dstCard (with gold highlight near scan-bar)
            const rT = Math.min(255, rawR * 1.12 + scanGlow * 60);
            const gT = Math.min(255, rawG * 1.12 + scanGlow * 45);
            const bT = Math.min(255, rawB * 1.12);
            const isDim = luma < 0.055;
            const artR = isDim ? 96 : rT;
            const artG = isDim ? 114 : gT;
            const artB = isDim ? 148 : bT;
            const artA = (isDim ? 0.18 : Math.min(0.95, 0.16 + Math.pow(luma * 1.35, 0.64) * 0.80)) * wipeVis;

            const fR = cell.isWarm ? 251 : 242;
            const fG = cell.isWarm ? 94 : 242;
            const fB = cell.isWarm ? 40 : 239;
            cr = fR + (artR - fR) * assembleU;
            cg = fG + (artG - fG) * assembleU;
            cb = fB + (artB - fB) * assembleU;
            alpha = (0.86 + (artA - 0.86) * assembleU) * wipeVis;

            // Golden-yellow crest right beside the vertical scanline bar (exact match to media_1796832896210_7348b0bd.jpg)
            if (scanGlow > 0.18 && (cell.isWarm || luma > 0.35)) {
              cr = cr + (246 - cr) * scanGlow;
              cg = cg + (214 - cg) * scanGlow;
              cb = cb + (110 - cb) * scanGlow;
              alpha = Math.max(alpha, scanGlow * 0.92 * wipeVis);
            }
          } else {
            const lift = Math.max(whiteLift, peelU);
            if (cell.isWarm && lift > 0.15) {
              cr = 251;
              cg = cell.h1 < 0.45 ? 94 : 186;
              cb = cell.h1 < 0.45 ? 40 : 118;
              alpha = 0.88;
            } else if (luma < 0.08 && lift < 0.4) {
              cr = 110;
              cg = 130;
              cb = 162;
              alpha = 0.24;
            } else {
              cr = 236;
              cg = 239;
              cb = 244;
              alpha = 0.42 + lift * 0.48;
            }
          }

          if (alpha < 0.02) continue;

          // Inline rotated 'v' chevron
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

          const qR = Math.min(255, Math.round(cr / 24) * 24);
          const qG = Math.min(255, Math.round(cg / 24) * 24);
          const qB = Math.min(255, Math.round(cb / 24) * 24);
          const qA = Math.min(0.96, Math.max(0.06, Math.round(alpha / 0.06) * 0.06));
          const key = `${qR},${qG},${qB},${qA.toFixed(2)}`;
          let list = cardBuckets.get(key);
          if (!list) {
            list = [];
            cardBuckets.set(key, list);
          }
          list.push(x1, y1, x2, y2, x3, y3);
        }

        // Batch wing flight streaks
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
          ctx.strokeStyle = 'rgba(251, 94, 40, 0.18)';
          ctx.beginPath();
          for (let k = 0; k < warmTrails.length; k += 4) {
            ctx.moveTo(warmTrails[k], warmTrails[k + 1]);
            ctx.lineTo(warmTrails[k + 2], warmTrails[k + 3]);
          }
          ctx.stroke();
        }

        // Batch scan-bar stipple dashes
        if (scanDashes.length > 0) {
          ctx.lineWidth = 1.05;
          ctx.strokeStyle = 'rgba(220, 228, 245, 0.34)';
          ctx.beginPath();
          for (let k = 0; k < scanDashes.length; k += 4) {
            ctx.moveTo(scanDashes[k], scanDashes[k + 1]);
            ctx.lineTo(scanDashes[k + 2], scanDashes[k + 3]);
          }
          ctx.stroke();
        }

        // Batch all chevrons by color bucket
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = baseLw * (0.94 + (1 - cardWipe) * 0.08);
        cardBuckets.forEach((pts, style) => {
          ctx.strokeStyle = `rgba(${style})`;
          ctx.beginPath();
          for (let k = 0; k < pts.length; k += 6) {
            ctx.moveTo(pts[k], pts[k + 1]);
            ctx.lineTo(pts[k + 2], pts[k + 3]);
            ctx.lineTo(pts[k + 4], pts[k + 5]);
          }
          ctx.stroke();
        });

        // Vertical luminous white wipe scanline across dstCard (exact match to media_1796832896210_7348b0bd.jpg)
        const barFade =
          smooth((wa - 0.62) / 0.08) *
          (cardWipe > 0.002 ? 1 - smooth((cardWipe - 0.86) / 0.14) : 1);
        if (barFade > 0.015 && activeScanX >= dstCard.left - 2 && activeScanX <= dstCard.left + dstCard.width + 2) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.92 * barFade).toFixed(3)})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(activeScanX, dstCard.top);
          ctx.lineTo(activeScanX, dstCard.top + dstCard.height);
          ctx.stroke();
        }

        // ===== 4. GLOWING VERMILION ORB + IMPACT BLOOM =====
        if (orbAlpha > 0.01) {
          const impactBoost = clamp01(notchDepth / 32);
          const glowR = 26 + impactBoost * 34;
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
      setAboutCssVars(null, null, null);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [active, motionEnabled, progressRef, srcRectRef, aboutStageRectRef, aboutCardRectRef]);

  if (!active || !motionEnabled) return null;

  return <canvas ref={canvasRef} className="wa-flock-canvas" aria-hidden="true" />;
};
