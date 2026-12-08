import React, { useEffect, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import type { ProjectItem, TimelineChapter } from '../data/projects';

interface AboutTimelineProps {
  t: I18nStrings;
  chapters: TimelineChapter[];
  showcaseProjects: ProjectItem[];
  onOpenProject: (item: ProjectItem) => void;
}

export const AboutTimeline: React.FC<AboutTimelineProps> = ({
  t,
  chapters,
  showcaseProjects,
  onOpenProject,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lineCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [showcaseIdx, setShowcaseIdx] = useState(0);
  const progressRef = useRef(0);

  // Scroll-pinned progress across 6 chapters
  useEffect(() => {
    const onScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = Math.max(0, Math.min(1, -rect.top / total));
      progressRef.current = raw;
      const idx = Math.min(chapters.length - 1, Math.floor(raw * chapters.length));
      setActiveIdx(idx);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [chapters.length]);

  // Cycle showcase thumbnail inside final chapter
  useEffect(() => {
    if (showcaseProjects.length === 0) return;
    const id = window.setInterval(() => {
      setShowcaseIdx((prev) => (prev + 1) % showcaseProjects.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [showcaseProjects.length]);

  // Draw glowing curved spline timeline with year tick marks
  useEffect(() => {
    const canvas = lineCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let smoothP = 0;

    const draw = () => {
      const w = canvas.clientWidth || 1000;
      const h = canvas.clientHeight || 500;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(w * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      smoothP += (progressRef.current - smoothP) * 0.14;
      const isVertical = activeIdx >= 2;
      const midY = h * 0.36;
      const midX = w * 0.5;

      // Subtle guide hairlines
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(midX, 0);
      ctx.lineTo(midX, h);
      ctx.stroke();

      // Dynamic curved spline connecting horizontal bar into vertical drop
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (!isVertical) {
        const bend = Math.sin(smoothP * Math.PI * 2) * 32;
        ctx.moveTo(w * 0.08, midY);
        ctx.bezierCurveTo(w * 0.35, midY - bend, w * 0.65, midY + bend, w * 0.92, midY);
      } else {
        ctx.moveTo(midX, 0);
        ctx.bezierCurveTo(midX + 46, midY * 0.55, midX - 46, midY + 40, midX, midY + 90);
        ctx.lineTo(midX, h * 0.88);
      }
      ctx.stroke();

      // Glowing vermilion orb on active node
      const orbX = isVertical ? midX : w * (0.14 + smoothP * 0.72);
      const orbY = isVertical ? midY + 35 + ((smoothP - 0.33) / 0.67) * (h * 0.42) : midY;
      const grad = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, 18);
      grad.addColorStop(0, '#ff7a4d');
      grad.addColorStop(0.35, 'rgba(251, 94, 40, 0.85)');
      grad.addColorStop(1, 'rgba(251, 94, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(orbX, orbY, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(orbX, orbY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fb5e28';
      ctx.fill();

      // Chapter tick mark label along spline
      ctx.font = '500 11px "Martian Mono", monospace';
      ctx.fillStyle = 'rgba(242, 242, 239, 0.56)';
      ctx.fillText(chapters[activeIdx]?.year ?? '', Math.min(w - 64, orbX + 14), orbY - 12);

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [activeIdx, chapters]);

  const jumpToChapter = (idx: number) => {
    setActiveIdx(idx);
    const el = trackRef.current;
    if (!el) return;
    const total = Math.max(1, el.offsetHeight - window.innerHeight);
    const top = window.scrollY + el.getBoundingClientRect().top + (idx / Math.max(1, chapters.length - 1)) * total;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  const ch = chapters[activeIdx] ?? chapters[0];
  const currentShowcase = showcaseProjects[showcaseIdx % Math.max(1, showcaseProjects.length)];
  const alignRight = activeIdx % 2 === 0;

  return (
    <section id="about" className="op">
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
                <span className="op__step-idx">{ch.index}</span>
                <span className="op__step-role">{ch.role}</span>
              </div>
            </div>

            <div className="op__year">{ch.year === 'Now' ? t.aboutNow : ch.year}</div>
          </div>

          <div className="op__stage">
            <canvas ref={lineCanvasRef} className="op__line-canvas" aria-hidden="true" />

            <article className={`op__card ${alignRight ? 'op__card--right' : 'op__card--left'}`}>
              <div className="op__card-year">{ch.year}</div>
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
                <div className="op__pipeline">
                  {ch.pipelineSteps.map((st, idx) => (
                    <React.Fragment key={st}>
                      <span className="op__chip">{st}</span>
                      {idx < ch.pipelineSteps!.length - 1 && (
                        <span style={{ color: 'var(--accent)', fontSize: 12 }}>&rarr;</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}

              {ch.kind === 'status' && ch.statusBadge && (
                <div className="op__status-pill">
                  <span
                    style={{ width: 6, height: 6, borderRadius: '50%', background: '#34d399', display: 'inline-block' }}
                  />
                  <span>{ch.statusBadge}</span>
                </div>
              )}

              {ch.kind === 'split' && ch.splitLeft && ch.splitRight && (
                <div className="op__split">
                  <div className="op__split-box">
                    <small>{ch.splitLeft.label}</small>
                    <strong>{ch.splitLeft.value}</strong>
                  </div>
                  <div className="op__split-box" style={{ borderColor: 'rgba(251, 94, 40, 0.4)' }}>
                    <small style={{ color: 'var(--accent)' }}>{ch.splitRight.label}</small>
                    <strong>{ch.splitRight.value}</strong>
                  </div>
                </div>
              )}

              {ch.kind === 'chips' && ch.chips && (
                <div className="op__pipeline">
                  {ch.chips.map((c) => (
                    <span key={c} className="op__chip">
                      {c}
                    </span>
                  ))}
                </div>
              )}

              {ch.kind === 'showcase' && currentShowcase && (
                <div
                  className="op__showcase"
                  role="button"
                  tabIndex={0}
                  data-cursor="Inspect"
                  onClick={() => onOpenProject(currentShowcase)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onOpenProject(currentShowcase);
                  }}
                >
                  <img src={currentShowcase.image} alt={currentShowcase.title} />
                  <div className="hero__pill" style={{ left: 10, bottom: 10, fontSize: 12, padding: '5px 12px' }}>
                    <span>{currentShowcase.title}</span>
                    <span className="hero__pill-sub">{currentShowcase.status}</span>
                  </div>
                  <span className="op__showcase-idx">
                    {String(showcaseIdx + 1).padStart(2, '0')}/{String(showcaseProjects.length).padStart(2, '0')}
                  </span>
                </div>
              )}
            </article>
          </div>

          <div className="op__chapter-nav" role="tablist" aria-label="Timeline chapters">
            {chapters.map((item, idx) => (
              <button
                key={item.index}
                type="button"
                role="tab"
                aria-selected={idx === activeIdx}
                className={`op__chapter-btn${idx === activeIdx ? ' is-active' : ''}`}
                onClick={() => jumpToChapter(idx)}
              >
                {item.index} · {item.year}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
