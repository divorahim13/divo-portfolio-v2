import React, { useEffect, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import type { ProjectItem, ServiceItem } from '../data/projects';
import type { ScreenRect } from './HeroWorkFlock';
import { TechIcon } from './TechIcon';

const FEATURED_TOOL_CHIPS = [
  'TypeScript',
  'React 19',
  'Next.js 15',
  'Vue 3',
  'Python',
  'FastAPI',
  'PostgreSQL 16',
  'SciPy',
  'Apache ECharts',
  'Rust',
  'Cloudflare D1',
  'Three.js',
  'Blender 5.1',
  'Godot 4.7',
  'Playwright',
  'Docker',
];

interface WorkSectionProps {
  t: I18nStrings;
  services: ServiceItem[];
  projects: ProjectItem[];
  motionEnabled: boolean;
  hasHeroAbove?: boolean;
  flockDone?: boolean;
  exitingToAbout?: boolean;
  transitionProgressRef?: React.MutableRefObject<number>;
  frameRectRef?: React.MutableRefObject<ScreenRect | null>;
  onOpenProject: (item: ProjectItem) => void;
  onTick?: (idx?: number) => void;
}

export const WorkSection: React.FC<WorkSectionProps> = ({
  t,
  services,
  projects,
  motionEnabled,
  hasHeroAbove = false,
  flockDone = true,
  exitingToAbout = false,
  transitionProgressRef,
  frameRectRef,
  onOpenProject,
  onTick,
}) => {
  const [openIdx, setOpenIdx] = useState(0);
  const [phaseFlags, setPhaseFlags] = useState(() => ({
    held: hasHeroAbove && motionEnabled,
    inView: !hasHeroAbove || !motionEnabled,
    landed: !hasHeroAbove || !motionEnabled,
  }));
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -1, y: -1, inside: false });
  const prevRgbRef = useRef<{ r: Float32Array; g: Float32Array; b: Float32Array } | null>(null);
  const currRgbRef = useRef<{ r: Float32Array; g: Float32Array; b: Float32Array } | null>(null);
  const morphStartRef = useRef(0);
  const wakeCanvasRef = useRef<(() => void) | null>(null);
  const lastScrollBandRef = useRef(-1);

  const projectById = (id: string) => projects.find((p) => p.id === id) ?? projects[0];
  const activeService = services[openIdx] ?? services[0];
  const previewProject = projectById(activeService.previewId);

  const computeScrollBand = (): number => {
    const el = trackRef.current;
    if (!el || window.innerWidth <= 760) return -1;
    const vh = window.innerHeight || 900;
    const trackRect = el.getBoundingClientRect();
    if (trackRect.top > 0 || trackRect.bottom < vh * 0.15) return -1;
    const overlapReserve = motionEnabled ? vh * 1.1 : 0;
    const rowSpan = Math.max(1, el.offsetHeight - vh - overlapReserve);
    const p = Math.min(0.9999, Math.max(0, -trackRect.top / rowSpan));
    return Math.min(services.length - 1, Math.floor(p * services.length));
  };

  // Overlap transition from HeroVault (fixed pin at is-held -> sticky) + jitter-free desktop accordion progression
  useEffect(() => {
    const onScroll = () => {
      const sec = sectionRef.current;
      const el = trackRef.current;
      if (!sec || !el) return;

      const vh = window.innerHeight || 900;
      const secRect = sec.getBoundingClientRect();

      if (hasHeroAbove && window.innerWidth > 760 && motionEnabled) {
        const vxP = Math.min(1, Math.max(0, 1 - secRect.top / (vh * 1.2)));
        if (transitionProgressRef) transitionProgressRef.current = vxP;

        const nextHeld = secRect.top > 1;
        const nextIn = vxP >= 0.24;
        const nextLanded = vxP >= 0.93;
        setPhaseFlags((prev) =>
          prev.held === nextHeld && prev.inView === nextIn && prev.landed === nextLanded
            ? prev
            : { held: nextHeld, inView: nextIn, landed: nextLanded }
        );

        if (secRect.top > 0) {
          if (lastScrollBandRef.current !== 0) {
            lastScrollBandRef.current = 0;
            setOpenIdx(0);
          }
        }
      } else {
        if (transitionProgressRef) transitionProgressRef.current = 1;
        setPhaseFlags((prev) =>
          !prev.held && prev.inView && prev.landed ? prev : { held: false, inView: true, landed: true }
        );
      }

      if (frameRef.current && frameRectRef) {
        const fRect = frameRef.current.getBoundingClientRect();
        if (fRect.width > 40 && fRect.height > 20) {
          frameRectRef.current = {
            left: fRect.left,
            top: fRect.top,
            width: fRect.width,
            height: fRect.height,
          };
        }
      }

      if (window.innerWidth <= 760 || secRect.top > 0) return;
      const band = computeScrollBand();
      if (band >= 0 && band !== lastScrollBandRef.current) {
        lastScrollBandRef.current = band;
        setOpenIdx(band);
        onTick?.(band);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [services.length, motionEnabled, hasHeroAbove, transitionProgressRef, frameRectRef]);

  // Image sampler: decodes cover-fit 54x30 RGB into refs & wakes persistent canvas loop without tearing down canvas
  useEffect(() => {
    if (!previewProject) return;
    const cols = 54;
    const rows = 30;
    const len = cols * rows;
    if (currRgbRef.current) {
      prevRgbRef.current = currRgbRef.current;
    }

    let cancelled = false;
    const img = new Image();
    img.src = previewProject.image;

    const sampleRgb = () => {
      if (cancelled || !img.complete || img.naturalWidth <= 0) return;
      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const octx = off.getContext('2d');
      if (!octx) return;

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
      morphStartRef.current = performance.now();
      wakeCanvasRef.current?.();
    };

    if (img.complete && img.naturalWidth > 0) {
      sampleRgb();
    } else {
      img.onload = sampleRgb;
    }

    return () => {
      cancelled = true;
    };
  }, [previewProject?.image]);

  // Persistent GPU-friendly full-RGB 54x30 chevron renderer (batches dark slate floor, zero teardown flicker, sleeps idle)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cols = 54;
    const rows = 30;
    let raf = 0;
    let disposed = false;
    let isVisible = true;

    const drawFrame = (now: number) => {
      raf = 0;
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
      const elapsed = now - morphStartRef.current;
      const morphT = motionEnabled ? Math.min(1, Math.max(0, elapsed / 360)) : 1;
      const m = morphT * morphT * (3 - 2 * morphT);
      const waveT = motionEnabled ? now * 0.0022 : 0;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const baseLw = Math.max(1.25, Math.min(cw, ch) * 0.13);
      const baseSz = Math.min(cw, ch) * 0.35;
      const dimChevrons: number[] = [];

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

          if (luma < 0.055 && hoverBoost < 0.08) {
            dimChevrons.push(px, py);
            continue;
          }

          const boosted = Math.pow(Math.min(1, luma * 1.38), 0.62);
          const alpha = Math.min(0.98, 0.12 + boosted * 0.88 + hoverBoost * 0.22);
          const rr = Math.round(Math.min(255, cr * (1.12 + hoverBoost * 0.28) + hoverBoost * 42));
          const gg = Math.round(Math.min(255, cg * (1.12 + hoverBoost * 0.12) + hoverBoost * 16));
          const bb = Math.round(Math.min(255, cb * (1.12 + hoverBoost * 0.06)));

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

      // Single batched draw call for all dark-area dim slate-blue chevrons
      if (dimChevrons.length > 0) {
        ctx.strokeStyle = 'rgba(92, 112, 146, 0.16)';
        ctx.lineWidth = baseLw;
        ctx.beginPath();
        for (let k = 0; k < dimChevrons.length; k += 2) {
          const px = dimChevrons[k];
          const py = dimChevrons[k + 1];
          ctx.moveTo(px - baseSz * 0.92, py - baseSz * 0.56);
          ctx.lineTo(px, py + baseSz * 0.62);
          ctx.lineTo(px + baseSz * 0.92, py - baseSz * 0.56);
        }
        ctx.stroke();
      }

      if (motionEnabled && isVisible && (elapsed < 420 || pointerRef.current.inside || !curr)) {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    const wake = () => {
      if (disposed || !isVisible || raf !== 0) return;
      raf = requestAnimationFrame(drawFrame);
    };
    wakeCanvasRef.current = wake;

    const observer = new IntersectionObserver(
      (entries) => {
        const nextVis = entries[0]?.isIntersecting ?? true;
        if (nextVis !== isVisible) {
          isVisible = nextVis;
          if (!isVisible && raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          } else if (isVisible) {
            wake();
          }
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);
    window.addEventListener('resize', wake, { passive: true });
    wake();

    return () => {
      disposed = true;
      wakeCanvasRef.current = null;
      observer.disconnect();
      window.removeEventListener('resize', wake);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [motionEnabled]);

  const isFlockVisible = flockDone !== false || !hasHeroAbove || !motionEnabled;
  const makeClass = [
    'make',
    phaseFlags.held ? 'is-held' : '',
    phaseFlags.inView ? 'is-in' : '',
    phaseFlags.landed ? 'is-landed' : '',
    isFlockVisible ? 'is-flock-done' : '',
    exitingToAbout ? 'is-wa-exiting' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section
      id="work"
      ref={sectionRef}
      className={makeClass}
    >
      <div ref={trackRef} className="make__track">
        <div className="make__pin">
          <div className="make__side">
            <div className="wave-eyebrow" data-arrive="" style={{ '--ai': 0 } as React.CSSProperties}>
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
                  <div
                    key={srv.num}
                    className={`make__row${isOpen ? ' is-open' : ''}`}
                    data-arrive=""
                    style={{ '--ai': idx + 1 } as React.CSSProperties}
                  >
                    <button
                      type="button"
                      className="make__trigger"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setOpenIdx(idx);
                        const bandNow = computeScrollBand();
                        if (bandNow >= 0) lastScrollBandRef.current = bandNow;
                        onTick?.(idx);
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

            <div
              className="make__tools"
              data-arrive=""
              style={{ '--ai': services.length + 1 } as React.CSSProperties}
            >
              <strong>{t.workToolsLabel}</strong>
              <div className="make__tools-grid">
                {FEATURED_TOOL_CHIPS.map((tool) => (
                  <span key={tool} className="make__tool-chip">
                    <TechIcon name={tool} size={14} />
                    <span>{tool}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="make__frame-col">
            <div
              ref={frameRef}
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
                wakeCanvasRef.current?.();
              }}
              onPointerLeave={() => {
                pointerRef.current.inside = false;
                wakeCanvasRef.current?.();
              }}
            >
              <img className="make__photo" src={previewProject.image} alt={previewProject.title} />
              <canvas ref={canvasRef} className="make__chevron-canvas" aria-hidden="true" />

              <div className="hero__pill" data-land="">
                <span>{previewProject.title}</span>
                <span className="hero__pill-sub">{previewProject.status}</span>
              </div>

              <span className="hero__play" aria-hidden="true" data-land="">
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
