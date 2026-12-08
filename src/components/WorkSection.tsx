import React, { useEffect, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import type { ProjectItem, ServiceItem } from '../data/projects';

interface WorkSectionProps {
  t: I18nStrings;
  services: ServiceItem[];
  projects: ProjectItem[];
  motionEnabled: boolean;
  onOpenProject: (item: ProjectItem) => void;
  onTick?: () => void;
}

export const WorkSection: React.FC<WorkSectionProps> = ({
  t,
  services,
  projects,
  motionEnabled,
  onOpenProject,
  onTick,
}) => {
  const [openIdx, setOpenIdx] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -1, y: -1, inside: false });
  const lastScrollBandRef = useRef(-1);

  const projectById = (id: string) => projects.find((p) => p.id === id) ?? projects[0];
  const activeService = services[openIdx] ?? services[0];
  const previewProject = projectById(activeService.previewId);

  // Scroll-linked bespoke entrance transition + desktop accordion progression across 6 disciplines
  useEffect(() => {
    const onScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const rawEnter = !motionEnabled ? 1 : 1 - Math.min(1, Math.max(0, rect.top / (vh * 0.88)));
      const easeEnter = rawEnter * rawEnter * (3 - 2 * rawEnter);
      if (sectionRef.current) {
        sectionRef.current.style.setProperty('--make-enter', easeEnter.toFixed(4));
      }

      if (window.innerWidth <= 760) return;
      const span = Math.max(1, el.offsetHeight - vh);
      if (rect.top > 40 || rect.bottom < vh - 40) return;
      const p = Math.max(0, Math.min(0.999, -rect.top / span));
      const band = Math.min(services.length - 1, Math.floor(p * services.length));
      if (band !== lastScrollBandRef.current) {
        lastScrollBandRef.current = band;
        setOpenIdx(band);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [services.length, motionEnabled]);

  // Real-time rasterized 'v' chevron preview matrix (52x30 crisp matrix, cached luma, IntersectionObserver pause)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !previewProject) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cols = 52;
    const rows = 30;
    let lumaGrid: Float32Array | null = null;
    let raf = 0;
    let disposed = false;
    let isVisible = true;

    const img = new Image();
    img.src = previewProject.image;

    const cacheImageLuma = () => {
      if (disposed || !img.complete || img.naturalWidth <= 0) return;
      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const octx = off.getContext('2d');
      if (!octx) return;
      octx.drawImage(img, 0, 0, cols, rows);
      const data = octx.getImageData(0, 0, cols, rows).data;
      const grid = new Float32Array(cols * rows);
      for (let i = 0; i < cols * rows; i++) {
        const idx = i * 4;
        grid[i] = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
      }
      lumaGrid = grid;
    };

    if (img.complete && img.naturalWidth > 0) {
      cacheImageLuma();
    } else {
      img.onload = () => {
        cacheImageLuma();
        if (!disposed) drawFrame(performance.now());
      };
    }

    const drawFrame = (now: number) => {
      if (disposed || !isVisible) return;
      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 360;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (canvas.width !== Math.floor(w * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cw = w / cols;
      const ch = h / rows;
      const waveT = motionEnabled ? now * 0.0022 : 0;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = (c + 0.5) * cw;
          const py = (r + 0.5) * ch;
          const rawLuma = lumaGrid
            ? lumaGrid[r * cols + c]
            : 0.25 + 0.22 * Math.sin(c * 0.24 + waveT) * Math.cos(r * 0.28);
          const luma = Math.pow(Math.min(1, rawLuma * 1.15), 0.78);

          let hoverBoost = 0;
          if (pointerRef.current.inside) {
            const d = Math.hypot(px - pointerRef.current.x, py - pointerRef.current.y);
            hoverBoost = Math.max(0, 1 - d / 115);
          }

          const borderZone = c < 5 || c >= cols - 5 || r < 3 || r >= rows - 3;
          if (borderZone) {
            ctx.strokeStyle = `rgba(251, 94, 40, ${0.55 + hoverBoost * 0.42})`;
          } else {
            const alpha = Math.min(0.98, 0.2 + luma * 0.8);
            ctx.strokeStyle =
              hoverBoost > 0.35 ? `rgba(251, 94, 40, ${alpha})` : `rgba(242, 242, 239, ${alpha})`;
          }

          ctx.lineWidth = borderZone ? 1.45 : 1.3;
          const sz = Math.min(cw, ch) * (0.36 + hoverBoost * 0.14);
          ctx.beginPath();
          ctx.moveTo(px - sz, py - sz * 0.62);
          ctx.lineTo(px, py + sz * 0.62);
          ctx.lineTo(px + sz, py - sz * 0.62);
          ctx.stroke();
        }
      }

      if (motionEnabled && isVisible) {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const nextVis = entries[0]?.isIntersecting ?? true;
        if (nextVis !== isVisible) {
          isVisible = nextVis;
          cancelAnimationFrame(raf);
          if (isVisible) raf = requestAnimationFrame(drawFrame);
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    raf = requestAnimationFrame(drawFrame);

    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [previewProject, motionEnabled]);

  return (
    <section ref={sectionRef} className="make">
      <div className="make__bridge" aria-hidden="true">
        <div className="make__horizon-beam" />
      </div>
      <div id="work" ref={trackRef} className="make__track">
        <div className="make__pin">
          <div className="make__side">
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
              <span>{t.workEyebrow}</span>
            </div>

            <div className="make__list">
              {services.map((srv, idx) => {
                const isOpen = idx === openIdx;
                const inlinePreview = projectById(srv.previewId);
                return (
                  <div key={srv.num} className={`make__row${isOpen ? ' is-open' : ''}`}>
                    <button
                      type="button"
                      className="make__trigger"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setOpenIdx(idx);
                        onTick?.();
                      }}
                    >
                      <span className="make__num">{srv.num}</span>
                      <span className="make__title">{srv.title}</span>
                    </button>

                    <div className="make__panel">
                      <div className="make__panel-inner">
                        <p className="make__summary">{srv.summary}</p>
                        <div className="make__links">
                          {srv.relatedIds.map((pid) => {
                            const proj = projectById(pid);
                            return (
                              <button
                                key={pid}
                                type="button"
                                className="make__link"
                                onClick={() => onOpenProject(proj)}
                                data-cursor="Inspect"
                              >
                                {proj.title}
                                <span className="make__link-status">{proj.status}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Mobile inline preview */}
                        <div
                          className="make__mw"
                          role="button"
                          tabIndex={0}
                          onClick={() => onOpenProject(inlinePreview)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') onOpenProject(inlinePreview);
                          }}
                        >
                          <img src={inlinePreview.image} alt={inlinePreview.title} />
                          <div className="hero__pill">
                            <span>{inlinePreview.title}</span>
                            <span className="hero__pill-sub">{inlinePreview.status}</span>
                          </div>
                          <span className="hero__play" aria-hidden="true">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                              <polygon points="7 4 20 12 7 20 7 4" />
                            </svg>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="make__tools">
              <strong>{t.workToolsLabel}</strong> TypeScript, React 19, Next.js, Cloudflare Workers &amp; D1, Rust, DIV
              Lang, Python CUDA, Blender 5.1, Three.js, Godot 4.7, PostgreSQL, Docker.
            </p>
          </div>

          <div className="make__frame-col">
            <div
              className="make__frame"
              role="button"
              tabIndex={0}
              data-cursor={activeService.isExternal ? 'Open' : 'Inspect'}
              onClick={() => onOpenProject(previewProject)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenProject(previewProject);
                }
              }}
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, inside: true };
              }}
              onPointerLeave={() => {
                pointerRef.current.inside = false;
              }}
            >
              <img className="make__photo" src={previewProject.image} alt={previewProject.title} />
              <canvas ref={canvasRef} className="make__chevron-canvas" aria-hidden="true" />

              <div className="hero__pill">
                <span>{previewProject.title}</span>
                <span className="hero__pill-sub">{previewProject.status}</span>
              </div>

              <span className="hero__play" aria-hidden="true">
                {activeService.isExternal ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <line x1="7" y1="17" x2="17" y2="7" />
                    <polyline points="7 7 17 7 17 17" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="7 4 20 12 7 20 7 4" />
                  </svg>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
