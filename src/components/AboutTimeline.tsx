import React, { useEffect, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import type { ProjectItem, TimelineChapter } from '../data/projects';
import { TechIcon } from './TechIcon';
import type { ScreenRect } from './HeroWorkFlock';

export interface AboutTimelineProps {
  t: I18nStrings;
  chapters: TimelineChapter[];
  showcaseProjects: ProjectItem[];
  motionEnabled?: boolean;
  inbound?: boolean;
  pinnedEarly?: boolean;
  cardWiping?: boolean;
  workAboutProgressRef?: React.MutableRefObject<number>;
  stageRectRef?: React.MutableRefObject<ScreenRect | null>;
  firstCardRectRef?: React.MutableRefObject<ScreenRect | null>;
  onOpenProject: (item: ProjectItem) => void;
  onChapterChange?: (idx: number) => void;
}

const CARD_PITCH = 285;

export const AboutTimeline: React.FC<AboutTimelineProps> = ({
  t,
  chapters,
  showcaseProjects,
  motionEnabled = true,
  inbound = false,
  pinnedEarly = false,
  cardWiping = false,
  workAboutProgressRef,
  stageRectRef,
  firstCardRectRef,
  onOpenProject,
  onChapterChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const onChapterChangeRef = useRef(onChapterChange);
  onChapterChangeRef.current = onChapterChange;

  const targetPRef = useRef(0);
  const smoothPRef = useRef(0);
  const velPRef = useRef(0);
  const activeIdxRef = useRef(0);
  const isVisibleRef = useRef(true);

  const [activeIdx, setActiveIdx] = useState(0);
  const [showcaseIdx, setShowcaseIdx] = useState(0);

  const n = Math.max(1, chapters.length);
  const active = chapters[activeIdx] ?? chapters[0];
  const showcaseItem = showcaseProjects[showcaseIdx % Math.max(1, showcaseProjects.length)];

  // Track section scroll -> Work->About overlap progress (waP) + continuous targetPRef (0..1)
  useEffect(() => {
    const onScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      if (workAboutProgressRef) {
        if (window.innerWidth > 760 && motionEnabled) {
          workAboutProgressRef.current = Math.min(1, Math.max(0, 1 - rect.top / (vh * 1.1)));
        } else {
          workAboutProgressRef.current = 1;
        }
      }
      const span = Math.max(1, el.offsetHeight - vh);
      const p = rect.top > 0 ? 0 : Math.max(0, Math.min(1, -rect.top / span));
      targetPRef.current = p;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [motionEnabled, workAboutProgressRef]);

  // Rotate showcase thumbnail slowly for the overview card
  useEffect(() => {
    if (showcaseProjects.length <= 1) return;
    const id = window.setInterval(() => {
      setShowcaseIdx((i) => (i + 1) % showcaseProjects.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [showcaseProjects.length]);

  // Single dt-normalized RAF loop driving world pan, 6-card zoom-out, and continuous S-curve spine canvas
  useEffect(() => {
    let raf = 0;
    let disposed = false;
    let lastNow = performance.now();

    const drawStage = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const stage = stageRef.current;
      const world = worldRef.current;
      const canvas = canvasRef.current;

      const targetP = targetPRef.current;
      if (!motionEnabled || Math.abs(targetP - smoothPRef.current) > 0.55) {
        smoothPRef.current = targetP;
        velPRef.current = 0;
      } else {
        // Critically-damped spring for fluid chapter pan & 6-card overview zoom
        const omega = 12.0;
        const cDt = Math.min(0.033, dt);
        const f = 1 + 2 * cDt * omega;
        const oo = omega * omega;
        const hoo = cDt * oo;
        const hhoo = cDt * hoo;
        const detInv = 1 / (f + hhoo);
        const detPos = f * smoothPRef.current + cDt * velPRef.current + hhoo * targetP;
        const detVel = velPRef.current + hoo * (targetP - smoothPRef.current);
        smoothPRef.current = Math.max(0, Math.min(1, detPos * detInv));
        velPRef.current = detVel * detInv;
      }
      const smoothP = smoothPRef.current;

      // Split timeline cleanly: [0..0.78] chapter traversal, [0.78..0.94] full 6-card zoom-out overview
      const travelP = Math.min(1, smoothP / 0.78);
      const clampedTrack = travelP * Math.max(0, n - 1);
      const zoomRaw = Math.max(0, Math.min(1, (smoothP - 0.78) / 0.16));
      const zoomT = zoomRaw * zoomRaw * (3 - 2 * zoomRaw);

      const nearestInt = Math.min(n - 1, Math.max(0, Math.round(clampedTrack)));
      if (nearestInt !== activeIdxRef.current) {
        activeIdxRef.current = nearestInt;
        setActiveIdx(nearestInt);
        const tr = trackRef.current?.getBoundingClientRect();
        const vh = window.innerHeight || 900;
        if (tr && tr.top < vh * 0.75 && tr.bottom > vh * 0.2) {
          onChapterChangeRef.current?.(nearestInt);
        }
      }

      const stageH = stage?.clientHeight || 580;
      const stageW = stage?.clientWidth || 1200;

      // Tighten vertical pitch smoothly during overview zoom-out so all 6 chapters frame cleanly
      const effectivePitch = CARD_PITCH * (1 - zoomT * 0.38);
      const totalSpanH = Math.max(1, (n - 1) * effectivePitch + 430);
      const fitScale = Math.min(0.42, (stageH * 0.84) / totalSpanH);
      const worldScale = 1 - zoomT * (1 - fitScale);

      const midWorldY = Math.max(0, n - 1) * effectivePitch * 0.5 + 26 * zoomT;
      const camY = clampedTrack * effectivePitch * (1 - zoomT) + midWorldY * zoomT;

      if (world) {
        world.style.transform = `scale(${worldScale.toFixed(4)})`;
      }

      for (let i = 0; i < n; i++) {
        const card = cardRefs.current[i];
        if (!card) continue;
        const dy = i * effectivePitch - camY;
        const distUnits = Math.abs(i - clampedTrack);
        // Reference parity: neighbouring chapters stay readable (skhiladze keeps both
        // adjacent cards fully legible), instead of fading to near-invisible.
        const travelOpacity = Math.max(0.42, 1 - distUnits * 0.34);
        const cardOpacity = travelOpacity + (1 - travelOpacity) * zoomT;
        card.style.transform = `translate3d(0, calc(-50% + ${dy.toFixed(2)}px), 0)`;
        card.style.opacity = cardOpacity.toFixed(3);
      }

      if (stageRectRef && stage) {
        const sr = stage.getBoundingClientRect();
        if (sr.width > 80 && sr.height > 80) {
          stageRectRef.current = {
            left: sr.left,
            top: sr.top,
            width: sr.width,
            height: sr.height,
          };
        }
      }
      if (firstCardRectRef && cardRefs.current[0]) {
        const cr = cardRefs.current[0].getBoundingClientRect();
        if (cr.width > 80 && cr.height > 40) {
          firstCardRectRef.current = {
            left: cr.left,
            top: cr.top,
            width: cr.width,
            height: cr.height,
          };
        }
      }

      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const cw = Math.max(1, canvas.clientWidth || stageW);
          const ch = Math.max(1, canvas.clientHeight || stageH);
          if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
            canvas.width = Math.floor(cw * dpr);
            canvas.height = Math.floor(ch * dpr);
          }

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, cw, ch);

          const cx = cw * 0.5;
          const cy = ch * 0.5;
          const nodeY = (trackVal: number) => cy + (trackVal * effectivePitch - camY) * worldScale;

          // Center hairline guide axis
          ctx.strokeStyle = 'rgba(242, 242, 239, 0.14)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cx, 0);
          ctx.lineTo(cx, ch);
          ctx.stroke();

          // Continuous S-curve centerline path from top above Ch.01 down to orbY (zero top kink)
          const startY = Math.min(18, nodeY(0) - 96 * worldScale);
          const orbY = nodeY(clampedTrack);
          const ampBase = Math.min(11, 13 * worldScale);

          const sampleCurveX = (yScreen: number): number => {
            const worldTrack = (camY + (yScreen - cy) / Math.max(0.08, worldScale)) / Math.max(1, effectivePitch);
            const clampedW = Math.max(-0.5, Math.min(n - 0.5, worldTrack));
            const onset = Math.min(1, Math.max(0, (yScreen - startY) / 48));
            const smoothOnset = onset * onset * (3 - 2 * onset);
            const wave = Math.sin(clampedW * Math.PI);
            return cx + wave * ampBase * smoothOnset;
          };

          const steps = 110;
          const spanLen = Math.max(1, orbY - startY);

          ctx.strokeStyle = 'rgba(242, 242, 239, 0.88)';
          ctx.lineWidth = Math.max(1.35, 2.0 * (0.65 + 0.35 * worldScale));
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          for (let s = 0; s <= steps; s++) {
            const tStep = s / steps;
            const sy = startY + spanLen * tStep;
            const sx = sampleCurveX(sy);
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();

          const orbX = sampleCurveX(orbY);

          // Year ticks placed strictly on the opposite side of each card so text never overlaps cards
          ctx.font = `500 ${Math.max(10, Math.round(11 * (0.78 + 0.22 * worldScale)))}px "JetBrains Mono", monospace`;
          ctx.textBaseline = 'middle';
          for (let i = 0; i < n; i++) {
            const ty = nodeY(i);
            if (ty < -24 || ty > ch + 24) continue;
            const isRightCard = i % 2 === 0;
            const reached = i <= clampedTrack + 0.15;
            const isCurrent = Math.abs(i - clampedTrack) < 0.48;

            // Tick line toward opposite side
            const tickDir = isRightCard ? -1 : 1;
            ctx.strokeStyle = isCurrent
              ? 'rgba(251, 94, 40, 0.88)'
              : reached
                ? 'rgba(242, 242, 239, 0.52)'
                : 'rgba(242, 242, 239, 0.18)';
            ctx.lineWidth = isCurrent ? 1.6 : 1.1;
            ctx.beginPath();
            ctx.moveTo(cx, ty);
            ctx.lineTo(cx + tickDir * Math.max(7, 12 * worldScale), ty);
            ctx.stroke();

            // Spine dot
            ctx.fillStyle = isCurrent
              ? '#fb5e28'
              : reached
                ? 'rgba(242, 242, 239, 0.85)'
                : 'rgba(242, 242, 239, 0.25)';
            ctx.beginPath();
            ctx.arc(cx, ty, isCurrent ? 3.2 : 2.2, 0, Math.PI * 2);
            ctx.fill();

            // Year label opposite card
            ctx.textAlign = isRightCard ? 'right' : 'left';
            ctx.fillStyle = isCurrent
              ? '#f2f2ef'
              : reached
                ? 'rgba(242, 242, 239, 0.62)'
                : 'rgba(242, 242, 239, 0.30)';
            ctx.fillText(chapters[i].year, cx + tickDir * Math.max(14, 20 * worldScale), ty);
          }

          // Glowing #fb5e28 marker orb along the continuous spline
          const outerGlow = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, 28);
          outerGlow.addColorStop(0, 'rgba(251, 94, 40, 0.56)');
          outerGlow.addColorStop(0.55, 'rgba(251, 94, 40, 0.14)');
          outerGlow.addColorStop(1, 'rgba(251, 94, 40, 0)');
          ctx.fillStyle = outerGlow;
          ctx.beginPath();
          ctx.arc(orbX, orbY, 28, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fb5e28';
          ctx.beginPath();
          ctx.arc(orbX, orbY, 6.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fff5ee';
          ctx.beginPath();
          ctx.arc(orbX, orbY, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (isVisibleRef.current && (motionEnabled || Math.abs(targetPRef.current - smoothPRef.current) > 0.0005)) {
        raf = requestAnimationFrame(drawStage);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const vis = entries[0]?.isIntersecting ?? true;
        if (vis !== isVisibleRef.current) {
          isVisibleRef.current = vis;
          cancelAnimationFrame(raf);
          if (vis) {
            lastNow = performance.now();
            raf = requestAnimationFrame(drawStage);
          }
        }
      },
      { threshold: 0.01 }
    );
    if (trackRef.current) observer.observe(trackRef.current);

    const onScrollKick = () => {
      if (!motionEnabled && isVisibleRef.current) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(drawStage);
      }
    };
    window.addEventListener('scroll', onScrollKick, { passive: true });
    raf = requestAnimationFrame(drawStage);

    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('scroll', onScrollKick);
      cancelAnimationFrame(raf);
    };
  }, [chapters, n, motionEnabled]);

  const jumpToChapter = (idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    const vh = window.innerHeight || 900;
    const span = Math.max(1, el.offsetHeight - vh);
    const pTarget = (idx / Math.max(1, n - 1)) * 0.78;
    const topAbs = el.getBoundingClientRect().top + window.scrollY + pTarget * span;
    window.scrollTo({ top: topAbs, behavior: motionEnabled ? 'smooth' : 'auto' });
  };

  const sectionClass = [
    'op',
    inbound ? 'is-inbound' : '',
    pinnedEarly ? 'is-pinned-early' : '',
    cardWiping ? 'is-card-wiping' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section id="about" className={sectionClass}>
      <div ref={trackRef} className="op__track">
        <div className="op__sticky">
          <div className="op__top">
            <div>
              <div className="wave-eyebrow">
                <svg className="wave-svg" viewBox="0 0 68 22" fill="none" aria-hidden="true">
                  <path
                    d="M2 10 L10 18 L18 6 L26 14 L34 8 L42 13 L50 9 L58 11 L66 10"
                    stroke="rgba(242,242,239,0.72)"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="10" cy="18" r="4" fill="#fb5e28" />
                </svg>
                <span>{t.aboutEyebrow}</span>
              </div>
              <div className="op__step-line">
                <span className="op__step-idx">{active.index}</span>
                <span className="op__step-role">{active.role}</span>
              </div>
            </div>
            <div className="op__year">{active.year}</div>
          </div>

          <div ref={stageRef} className="op__stage">
            <canvas ref={canvasRef} className="op__line-canvas" aria-hidden="true" />

            <div ref={worldRef} className="op__world">
              {chapters.map((ch, i) => {
                const isRight = i % 2 === 0;
                const isActive = i === activeIdx;
                return (
                  <article
                    key={ch.index}
                    ref={(el) => {
                      cardRefs.current[i] = el;
                    }}
                    className={`op__card ${isRight ? 'op__card--flush-right' : 'op__card--flush-left'}${
                      i === 0 ? ' op__card--first' : ''
                    }${isActive ? ' is-current' : ''}`}
                  >
                    <div className="op__card-year">
                      {ch.index} / {ch.year}
                    </div>
                    <h3 className="op__card-title">{ch.role}</h3>
                    <div className="op__card-org">{ch.org}</div>
                    <p className="op__card-body">{ch.summary}</p>

                    {ch.kind === 'bars' && ch.metrics && (
                      <div className="op__bars">
                        {ch.metrics.map((m) => (
                          <div key={m.label} className="op__bar-row">
                            <span>{m.label}</span>
                            <div className="op__bar-track">
                              <div className="op__bar-fill" style={{ width: `${m.pct}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {ch.kind === 'pipeline' && ch.pipelineSteps && (
                      <div className="op__flow" aria-label={ch.pipelineSteps.join(' → ')}>
                        {ch.pipelineSteps.map((step, stepIdx) => (
                          <span
                            key={step}
                            className={`op__flow-step${
                              stepIdx === ch.pipelineSteps!.length - 1 ? ' is-last' : ''
                            }`}
                          >
                            <span className="op__flow-dot" aria-hidden="true" />
                            <span className="op__flow-label">{step}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {ch.kind === 'status' && ch.statusBadge && (
                      <div className="op__status-pill">
                        <span className="dot" />
                        <span>{ch.statusBadge}</span>
                      </div>
                    )}

                    {ch.kind === 'split' && ch.splitLeft && ch.splitRight && (
                      <div className="op__split">
                        <div className="op__split-box">
                          <small>{ch.splitLeft.label}</small>
                          <strong>{ch.splitLeft.value}</strong>
                        </div>
                        <div className="op__split-box">
                          <small>{ch.splitRight.label}</small>
                          <strong>{ch.splitRight.value}</strong>
                        </div>
                      </div>
                    )}

                    {ch.kind === 'chips' && ch.chips && (
                      <div className="op__pipeline">
                        {ch.chips.map((chip) => (
                          <span key={chip} className="op__chip">
                            <TechIcon name={chip} size={13} />
                            <span>{chip}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {ch.kind === 'showcase' && showcaseItem && (
                      <div className="op__showcase" onClick={() => onOpenProject(showcaseItem)}>
                        <img src={showcaseItem.image} alt={showcaseItem.title} />
                        <span className="op__showcase-idx">
                          {showcaseIdx + 1} / {showcaseProjects.length} — {showcaseItem.title}
                        </span>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          <div className="op__chapter-dots" aria-label="Career chapters">
            {chapters.map((ch, idx) => (
              <button
                key={ch.index}
                type="button"
                className={`op__chapter-dot ${idx === activeIdx ? 'is-active' : ''}`}
                aria-label={ch.role}
                onClick={() => jumpToChapter(idx)}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="about-outro">
        <p className="about-outro__lead">{t.aboutLead}</p>
        <ul className="about-outro__facts">
          <li>
            <small>{t.aboutFactBaseLabel}</small>
            <strong>{t.aboutFactBaseValue}</strong>
          </li>
          <li>
            <small>{t.aboutFactLangsLabel}</small>
            <strong>{t.aboutFactLangsValue}</strong>
          </li>
          <li>
            <small>{t.aboutFactModeLabel}</small>
            <strong>{t.aboutFactModeValue}</strong>
          </li>
        </ul>
        <p className="about-outro__closing">{t.aboutClosing}</p>
      </div>
    </section>
  );
};
