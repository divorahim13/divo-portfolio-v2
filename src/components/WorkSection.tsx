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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -1, y: -1, inside: false });

  const projectById = (id: string) => projects.find((p) => p.id === id) ?? projects[0];
  const activeService = services[openIdx] ?? services[0];
  const previewProject = projectById(activeService.previewId);

  // Real-time rasterized 'v' chevron preview matrix
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !previewProject) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = previewProject.image;

    const off = document.createElement('canvas');
    const octx = off.getContext('2d');
    let raf = 0;
    let disposed = false;

    const render = (now: number) => {
      if (disposed) return;
      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 360;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(w * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cols = 42;
      const rows = 24;
      const cw = w / cols;
      const ch = h / rows;

      let pixels: Uint8ClampedArray | null = null;
      if (img.complete && img.naturalWidth > 0 && octx) {
        off.width = cols;
        off.height = rows;
        octx.drawImage(img, 0, 0, cols, rows);
        pixels = octx.getImageData(0, 0, cols, rows).data;
      }

      const waveT = motionEnabled ? now * 0.0025 : 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = (c + 0.5) * cw;
          const py = (r + 0.5) * ch;

          let luma = 0.25 + 0.2 * Math.sin(c * 0.25 + waveT) * Math.cos(r * 0.3);
          if (pixels) {
            const idx = (r * cols + c) * 4;
            luma = (0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2]) / 255;
          }

          let hoverBoost = 0;
          if (pointerRef.current.inside) {
            const d = Math.hypot(px - pointerRef.current.x, py - pointerRef.current.y);
            hoverBoost = Math.max(0, 1 - d / 110);
          }

          const borderZone = c < 5 || c >= cols - 5 || r < 3 || r >= rows - 3;
          if (borderZone) {
            ctx.strokeStyle = `rgba(251, 94, 40, ${0.42 + hoverBoost * 0.5})`;
          } else {
            const alpha = Math.min(0.95, 0.18 + luma * 0.85);
            ctx.strokeStyle =
              hoverBoost > 0.35 ? `rgba(251, 94, 40, ${alpha})` : `rgba(242, 242, 239, ${alpha})`;
          }

          ctx.lineWidth = 1.4;
          const sz = Math.min(cw, ch) * (0.34 + hoverBoost * 0.12);
          ctx.beginPath();
          ctx.moveTo(px - sz, py - sz * 0.65);
          ctx.lineTo(px, py + sz * 0.65);
          ctx.lineTo(px + sz, py - sz * 0.65);
          ctx.stroke();
        }
      }

      if (motionEnabled) {
        raf = requestAnimationFrame(render);
      }
    };

    img.onload = () => render(performance.now());
    raf = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, [previewProject, motionEnabled]);

  return (
    <section id="work" className="make">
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
    </section>
  );
};
