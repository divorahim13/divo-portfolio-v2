import React, { useEffect, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import type { ProjectItem, TimelineChapter } from '../data/projects';
import type { ScreenRect } from './HeroWorkFlock';

/**
 * Pixel-faithful replica of skhiladze.com's #about section:
 * a scroll-drawn vertical spine with year ticks, a glowing orange node riding the
 * line tip, curved branches connecting the spine to alternating left/right cards.
 * Kept separate from AboutTimeline so the old version stays available for later edits.
 */

export interface AboutExactProps {
  t: I18nStrings;
  chapters: TimelineChapter[];
  showcaseProjects: ProjectItem[];
  motionEnabled?: boolean;
  workAboutProgressRef?: React.MutableRefObject<number>;
  stageRectRef?: React.MutableRefObject<ScreenRect | null>;
  firstCardRectRef?: React.MutableRefObject<ScreenRect | null>;
  onOpenProject: (item: ProjectItem) => void;
  onChapterChange?: (idx: number) => void;
}

const PITCH = 340; // vertical distance between chapter anchors (px in world space)
const TOP_PAD = 160;
const BOTTOM_PAD = 220;
const NODE_SCREEN_Y = 0.62; // node rides at this fraction of viewport height

export const AboutExact: React.FC<AboutExactProps> = ({
  t,
  chapters,
  showcaseProjects,
  motionEnabled = true,
  workAboutProgressRef,
  stageRectRef,
  firstCardRectRef,
  onOpenProject,
  onChapterChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const onChapterChangeRef = useRef(onChapterChange);
  onChapterChangeRef.current = onChapterChange;

  const targetPRef = useRef(0);
  const smoothPRef = useRef(0);
  const velPRef = useRef(0);
  const activeIdxRef = useRef(-1);
  const [activeIdx, setActiveIdx] = useState(0);
  const [dims, setDims] = useState({ w: 1200, h: 800 });

  const n = Math.max(1, chapters.length);
  const worldH = TOP_PAD + n * PITCH + BOTTOM_PAD;
  const active = chapters[activeIdx] ?? chapters[0];

  // Scroll -> progress + Work/About overlap progress (same contract as AboutTimeline)
  useEffect(() => {
    const onScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      if (workAboutProgressRef) {
        workAboutProgressRef.current = Math.min(1, Math.max(0, 1 - rect.top / (vh * 1.1)));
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
  }, [workAboutProgressRef]);

  // Measure stage for spine x + card layout
  useEffect(() => {
    const measure = () => {
      const el = stageRef.current;
      if (!el) return;
      setDims({ w: el.clientWidth || 1200, h: el.clientHeight || 800 });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const spineX = dims.w > 760 ? Math.round(dims.w * 0.57) : Math.round(dims.w * 0.5);

  // Single RAF loop: critically-damped camera pan, world translate, line draw, node + cards
  useEffect(() => {
    let raf = 0;
    let disposed = false;
    let lastNow = performance.now();

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const stage = stageRef.current;
      const world = worldRef.current;
      const node = nodeRef.current;
      const vh = stage?.clientHeight || dims.h;

      const targetP = targetPRef.current;
      if (!motionEnabled || Math.abs(targetP - smoothPRef.current) > 0.55) {
        smoothPRef.current = targetP;
        velPRef.current = 0;
      } else {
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
      const p = smoothPRef.current;

      // Camera: world point that sits at the node's screen position.
      // screenY = worldY + (nodeY - camY), so the drawn tip must equal camY exactly.
      const nodeY = vh * NODE_SCREEN_Y;
      const maxCam = Math.max(1, worldH - nodeY - BOTTOM_PAD * 0.4);
      const camY = p * maxCam;

      if (world) {
        world.style.transform = `translate3d(0, ${(nodeY - camY).toFixed(2)}px, 0)`;
      }
      if (node) {
        node.style.top = `${nodeY.toFixed(2)}px`;
      }

      // Drawn spine length == camY: the tip lands exactly on the node.
      const lineEl = world?.querySelector<SVGPathElement>('.ax-line-drawn');
      if (lineEl) {
        lineEl.style.strokeDashoffset = String(Math.max(0, worldH - camY));
      }

      // Nearest anchor already reached by the camera tip
      let nearest = 0;
      for (let i = 0; i < n; i++) {
        if (TOP_PAD + i * PITCH <= camY) nearest = i;
      }
      if (nearest !== activeIdxRef.current && vh > 200) {
        activeIdxRef.current = nearest;
        setActiveIdx(nearest);
        const tr = trackRef.current?.getBoundingClientRect();
        if (tr && tr.top < window.innerHeight * 0.75 && tr.bottom > window.innerHeight * 0.2) {
          onChapterChangeRef.current?.(nearest);
        }
      }

      // Fill morph targets for WorkAboutFlock (same contract AboutTimeline used to fulfil)
      if (stageRectRef && stage) {
        const sr = stage.getBoundingClientRect();
        if (sr.width > 80 && sr.height > 80) {
          stageRectRef.current = { left: sr.left, top: sr.top, width: sr.width, height: sr.height };
        }
      }
      if (firstCardRectRef && cardRefs.current[0]) {
        const cr = cardRefs.current[0].getBoundingClientRect();
        if (cr.width > 80 && cr.height > 40) {
          firstCardRectRef.current = { left: cr.left, top: cr.top, width: cr.width, height: cr.height };
        }
      }

      // Reveal branches + ticks slightly ahead of the tip, cards when the branch lands
      for (let i = 0; i < n; i++) {
        const card = cardRefs.current[i];
        if (!card) continue;
        const anchorY = TOP_PAD + i * PITCH;
        const reached = camY >= anchorY - PITCH * 0.35;
        card.classList.toggle('is-on', reached);
        const branch = world?.querySelector<SVGPathElement>(`.ax-branch-${i}`);
        if (branch) {
          const bt = world?.querySelector<SVGGElement>(`.ax-tick-${i}`);
          if (reached) {
            branch.style.strokeDashoffset = '0';
            if (bt) bt.classList.add('is-on');
          } else {
            branch.style.strokeDashoffset = String(branch.getTotalLength());
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, [n, worldH, dims.h, motionEnabled]);

  const spinePath = `M ${spineX} 0 V ${worldH}`;

  return (
    <section className="ax" aria-labelledby="ax-heading">
      <div ref={trackRef} className="ax__track">
        <div ref={stageRef} className="ax__sticky">
          <header className="ax__head">
            <span className="ax__eyebrow">{t.aboutEyebrow}</span>
            <h2 id="ax-heading" className="ax__role">
              {active.role}
            </h2>
          </header>

          <div ref={worldRef} className="ax__world" style={{ height: worldH }}>
            <svg
              className="ax__spine-svg"
              width={dims.w}
              height={worldH}
              viewBox={`0 0 ${dims.w} ${worldH}`}
              aria-hidden="true"
            >
              {/* faint full spine */}
              <path d={spinePath} className="ax-line-faint" />
              {/* drawn portion, revealed by camera travel */}
              <path
                d={spinePath}
                className="ax-line-drawn"
                strokeDasharray={worldH}
                strokeDashoffset={worldH}
              />
              {chapters.map((ch, i) => {
                const anchorY = TOP_PAD + i * PITCH;
                const right = i % 2 === 1; // odd chapters: card on the right
                const endX = spineX + (right ? 34 : -34);
                const bendX = spineX + (right ? 64 : -64);
                const branchD = `M ${spineX} ${anchorY - 120} C ${bendX} ${anchorY - 70}, ${bendX} ${anchorY - 24}, ${endX} ${anchorY}`;
                return (
                  <g key={ch.index}>
                    <path
                      d={branchD}
                      className={`ax-branch ax-branch-${i}`}
                      strokeDasharray="260"
                      strokeDashoffset="260"
                    />
                    <g className={`ax-tick ax-tick-${i}`}>
                      <line x1={spineX - 14} y1={anchorY} x2={spineX} y2={anchorY} />
                      <text x={spineX - 20} y={anchorY + 4} textAnchor="end">
                        {ch.year}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>

            <div ref={nodeRef} className="ax__node" style={{ left: spineX }} aria-hidden="true" />

            {chapters.map((ch, i) => {
              const right = i % 2 === 1;
              const anchorY = TOP_PAD + i * PITCH;
              const showcaseItem =
                ch.kind === 'showcase' && showcaseProjects.length > 0
                  ? showcaseProjects[i % showcaseProjects.length]
                  : null;
              return (
                <article
                  key={ch.index}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  className={`ax__card ${right ? 'ax__card--right' : 'ax__card--left'}${
                    i === activeIdx ? ' is-current' : ''
                  }`}
                  style={
                    right
                      ? { top: anchorY, left: spineX + 34 }
                      : { top: anchorY, right: dims.w - spineX + 34 }
                  }
                >
                  <div className="ax__card-year">
                    {ch.index} / {ch.year}
                  </div>
                  <h3 className="ax__card-title">{ch.role}</h3>
                  <div className="ax__card-org">{ch.org}</div>
                  <p className="ax__card-body">{ch.summary}</p>

                  {ch.kind === 'bars' && ch.metrics && (
                    <div className="ax__bars">
                      {ch.metrics.map((m) => (
                        <div key={m.label} className="ax__bar-row">
                          <span>{m.label}</span>
                          <div className="ax__bar-track">
                            <div className="ax__bar-fill" style={{ width: `${m.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {ch.kind === 'pipeline' && ch.pipelineSteps && (
                    <div className="ax__flow" aria-label={ch.pipelineSteps.join(' → ')}>
                      {ch.pipelineSteps.map((step, stepIdx) => (
                        <span
                          key={step}
                          className={`ax__flow-step${
                            stepIdx === ch.pipelineSteps!.length - 1 ? ' is-last' : ''
                          }`}
                        >
                          <span className="ax__flow-dot" aria-hidden="true" />
                          <span className="ax__flow-label">{step}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {ch.kind === 'status' && ch.statusBadge && (
                    <div className="ax__status-pill">
                      <span className="dot" />
                      <span>{ch.statusBadge}</span>
                    </div>
                  )}

                  {ch.kind === 'split' && ch.splitLeft && ch.splitRight && (
                    <div className="ax__split">
                      <div className="ax__split-box">
                        <small>{ch.splitLeft.label}</small>
                        <strong>{ch.splitLeft.value}</strong>
                      </div>
                      <div className="ax__split-box">
                        <small>{ch.splitRight.label}</small>
                        <strong>{ch.splitRight.value}</strong>
                      </div>
                    </div>
                  )}

                  {ch.kind === 'chips' && ch.chips && (
                    <div className="ax__flow-tags">
                      {ch.chips.map((chip) => (
                        <span key={chip} className="ax__chip">
                          {chip}
                        </span>
                      ))}
                    </div>
                  )}

                  {showcaseItem && (
                    <div className="ax__showcase" onClick={() => onOpenProject(showcaseItem)}>
                      <img src={showcaseItem.image} alt={showcaseItem.title} />
                      <span className="ax__showcase-idx">
                        {i + 1} / {showcaseProjects.length} — {showcaseItem.title}
                      </span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};