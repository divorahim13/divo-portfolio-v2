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
  const sparkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -1, y: -1, inside: false });
  const enterPRef = useRef(1);
  const prevRgbRef = useRef<{ r: Float32Array; g: Float32Array; b: Float32Array } | null>(null);
  const currRgbRef = useRef<{ r: Float32Array; g: Float32Array; b: Float32Array } | null>(null);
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
      enterPRef.current = easeEnter;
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

  // Section 1 -> Section 2 luminous ember spark cascade bridging across .make__bridge
  useEffect(() => {
    const sparkCanvas = sparkCanvasRef.current;
    if (!sparkCanvas) return;
    const sctx = sparkCanvas.getContext('2d');
    if (!sctx) return;

    const count = 132;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.045,
      vy: 0.34 + Math.random() * 0.65,
      size: 1.4 + Math.random() * 2.5,
      life: Math.random(),
      phase: Math.random() * Math.PI * 2,
      hot: Math.random(),
    }));

    let raf = 0;
    let disposed = false;
    let isVisible = true;
    let lastT = performance.now();

    const drawSparks = (now: number) => {
      if (disposed || !isVisible) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;

      const w = sparkCanvas.clientWidth || window.innerWidth || 1280;
      const h = sparkCanvas.clientHeight || 220;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (sparkCanvas.width !== Math.floor(w * dpr) || sparkCanvas.height !== Math.floor(h * dpr)) {
        sparkCanvas.width = Math.floor(w * dpr);
        sparkCanvas.height = Math.floor(h * dpr);
      }
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.clearRect(0, 0, w, h);

      const enterVal = enterPRef.current;
      // Rich cascade during bridge entry & steady warm embers above the horizon beam
      const handoffBoost = Math.sin(Math.min(1, Math.max(0, enterVal)) * Math.PI);
      const bridgeAlpha = motionEnabled ? 0.52 + handoffBoost * 0.48 : 0.45;

      sctx.save();
      sctx.globalCompositeOperation = 'lighter';
      const tSec = now * 0.001;

      for (let i = 0; i < count; i++) {
        const pt = particles[i];
        if (motionEnabled) {
          pt.x += (pt.vx + Math.sin(tSec * 2.2 + pt.phase) * 0.015) * dt;
          pt.y += pt.vy * dt * (0.75 + handoffBoost * 1.15);
          if (pt.y > 1.06) {
            pt.y = -0.06;
            pt.x = Math.random();
          }
          if (pt.x < -0.02) pt.x = 1.02;
          if (pt.x > 1.02) pt.x = -0.02;
        }

        const edgeFade = Math.sin(Math.min(1, Math.max(0, pt.y)) * Math.PI);
        const alpha = bridgeAlpha * edgeFade * (0.48 + 0.52 * pt.hot);
        if (alpha <= 0.015) continue;

        const px = pt.x * w;
        const py = pt.y * h;
        const tailLen = (8 + pt.vy * 16) * (0.7 + handoffBoost * 0.9);
        const tx = px - pt.vx * 180;
        const ty = py - tailLen;

        const r = 251;
        const g = Math.round(94 + pt.hot * 112);
        const b = Math.round(40 + pt.hot * 110);

        const grad = sctx.createLinearGradient(tx, ty, px, py);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.92).toFixed(3)})`);
        sctx.strokeStyle = grad;
        sctx.lineWidth = pt.size * 0.95;
        sctx.lineCap = 'round';
        sctx.beginPath();
        sctx.moveTo(tx, ty);
        sctx.lineTo(px, py);
        sctx.stroke();

        sctx.fillStyle = `rgba(255, ${Math.min(255, g + 35)}, ${Math.min(255, b + 55)}, ${Math.min(1, alpha * 1.15).toFixed(3)})`;
        sctx.beginPath();
        sctx.arc(px, py, pt.size * 0.72, 0, Math.PI * 2);
        sctx.fill();
      }
      sctx.restore();

      if (motionEnabled && isVisible) {
        raf = requestAnimationFrame(drawSparks);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const nextVis = entries[0]?.isIntersecting ?? true;
        if (nextVis !== isVisible) {
          isVisible = nextVis;
          cancelAnimationFrame(raf);
          if (isVisible) {
            lastT = performance.now();
            raf = requestAnimationFrame(drawSparks);
          }
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(sparkCanvas);
    raf = requestAnimationFrame(drawSparks);

    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [motionEnabled]);

  // Real-time rasterized full-RGB 54x30 'v' chevron preview matrix over faint scanlines (frameless reference match)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !previewProject) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cols = 54;
    const rows = 30;
    const len = cols * rows;
    if (currRgbRef.current) {
      prevRgbRef.current = currRgbRef.current;
    }

    let morphStart = performance.now();
    let raf = 0;
    let disposed = false;
    let isVisible = true;

    const img = new Image();
    img.src = previewProject.image;

    const cacheImageRgb = () => {
      if (disposed || !img.complete || img.naturalWidth <= 0) return;
      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const octx = off.getContext('2d');
      if (!octx) return;

      // Cover-fit crop into cols x rows without stretching
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = Math.max(cols / iw, rows / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cols - dw) * 0.5;
      const dy = (rows - dh) * 0.5;
      octx.drawImage(img, dx, dy, dw, dh);

      const data = octx.getImageData(0, 0, cols, rows).data;
      const rArr = new Float32Array(len);
      const gArr = new Float32Array(len);
      const bArr = new Float32Array(len);
      for (let i = 0; i < len; i++) {
        const idx = i * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const avg = (r + g + b) / 3;
        rArr[i] = Math.min(255, Math.max(0, avg + (r - avg) * 1.42));
        gArr[i] = Math.min(255, Math.max(0, avg + (g - avg) * 1.42));
        bArr[i] = Math.min(255, Math.max(0, avg + (b - avg) * 1.42));
      }
      currRgbRef.current = { r: rArr, g: gArr, b: bArr };
      morphStart = performance.now();
    };

    if (img.complete && img.naturalWidth > 0) {
      cacheImageRgb();
    } else {
      img.onload = () => {
        cacheImageRgb();
        if (!disposed) drawFrame(performance.now());
      };
    }

    const drawFrame = (now: number) => {
      if (disposed || !isVisible) return;
      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 360;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cw = w / cols;
      const ch = h / rows;

      // Subtle horizontal scanlines behind the chevron matrix
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.032)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        const sy = Math.round((r + 0.5) * ch) + 0.5;
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy);
      }
      ctx.stroke();

      const curr = currRgbRef.current;
      const prev = prevRgbRef.current;
      const morphT = motionEnabled ? Math.min(1, (now - morphStart) / 360) : 1;
      const m = morphT * morphT * (3 - 2 * morphT);
      const waveT = motionEnabled ? now * 0.0022 : 0;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const baseLw = Math.max(1.25, Math.min(cw, ch) * 0.13);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const px = (c + 0.5) * cw;
          const py = (r + 0.5) * ch;

          let cr: number;
          let cg: number;
          let cb: number;
          if (curr) {
            const tr = curr.r[i];
            const tg = curr.g[i];
            const tb = curr.b[i];
            if (prev && m < 1) {
              cr = prev.r[i] + (tr - prev.r[i]) * m;
              cg = prev.g[i] + (tg - prev.g[i]) * m;
              cb = prev.b[i] + (tb - prev.b[i]) * m;
            } else {
              cr = tr;
              cg = tg;
              cb = tb;
            }
          } else {
            const pulse = 0.25 + 0.22 * Math.sin(c * 0.24 + waveT) * Math.cos(r * 0.28);
            cr = 185 * pulse;
            cg = 195 * pulse;
            cb = 210 * pulse;
          }

          const luma = (0.299 * cr + 0.587 * cg + 0.114 * cb) / 255;

          let hoverBoost = 0;
          if (pointerRef.current.inside) {
            const d = Math.hypot(px - pointerRef.current.x, py - pointerRef.current.y);
            hoverBoost = Math.max(0, 1 - d / 110);
          }

          if (luma < 0.045 && hoverBoost < 0.08) continue;

          const boosted = Math.pow(Math.min(1, luma * 1.18), 0.72);
          const alpha = Math.min(0.98, 0.08 + boosted * 0.9 + hoverBoost * 0.22);
          const rr = Math.round(Math.min(255, cr * (1.05 + hoverBoost * 0.28) + hoverBoost * 42));
          const gg = Math.round(Math.min(255, cg * (1.05 + hoverBoost * 0.12) + hoverBoost * 16));
          const bb = Math.round(Math.min(255, cb * (1.05 + hoverBoost * 0.06)));

          ctx.strokeStyle = `rgba(${rr}, ${gg}, ${bb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = baseLw + hoverBoost * 0.45;
          const sz = Math.min(cw, ch) * (0.35 + hoverBoost * 0.13);
          ctx.beginPath();
          ctx.moveTo(px - sz * 0.92, py - sz * 0.56);
          ctx.lineTo(px, py + sz * 0.62);
          ctx.lineTo(px + sz * 0.92, py - sz * 0.56);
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
        <canvas ref={sparkCanvasRef} className="make__spark-canvas" />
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
