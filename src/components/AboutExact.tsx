import React, { useEffect, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import { PROFILE, type ProjectItem, type TimelineChapter } from '../data/projects';
import type { ScreenRect } from './HeroWorkFlock';

/**
 * Faithful port of skhiladze.com's #about section (their `nc()` controller):
 * a canvas-drawn spine in world coordinates whose tip is followed by the camera,
 * year ticks, cards anchored to the spine (alternating sides), and a final block.
 * Geometry (WORLD_H, curve amplitudes, anchors) is taken 1:1 from the reference bundle.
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

/* ---------- Reference world geometry (ported from skhiladze app.js) ---------- */

const WORLD_H = 1726; // reference $t
const Q = 86; // col branch curve amplitude (wide layout q=80 → scaled)
const HH = 52; // app branch curve amplitude (H=50)

type Seg = [number, number] | ['L', number, number] | ['C', number, number, number, number, number, number];

/** Spine strokes, sequential along Y. Chapter i draws stroke i during its slot. */
const STROKES: { d: Seg[]; gapDots?: boolean }[] = [
  { d: [[0, 0], ['L', 0, 200]] }, // ch0 straight
  { d: [[0, 200], ['C', 0, 240, Q, 240, Q, 280], ['L', Q, 560], ['C', Q, 600, 0, 600, 0, 640]] }, // ch1 curve right
  { d: [[0, 640], ['L', 0, 860]] }, // ch2 straight
  { d: [[0, 860], ['L', 0, 1110]], gapDots: true }, // ch3 (dotted head 860→930 like reference "gap")
  { d: [[0, 1110], ['C', 0, 1135, HH, 1135, HH, 1160], ['L', HH, 1330]] }, // ch4 curve right
  { d: [[HH, 1330], ['C', HH, 1355, 0, 1355, 0, 1380], ['L', 0, WORLD_H]] }, // ch5 curve back + tail
];

/** Card anchors (plane b midpoints) and side per chapter — reference `planes`. */
const ANCHORS = [
  { y: 100, dir: 1 }, // pps → right
  { y: 420, dir: -1 }, // col → left
  { y: 750, dir: 1 }, // bau → right
  { y: 1020, dir: -1 }, // dev → left
  { y: 1245, dir: 1 }, // app → right
  { y: 1520, dir: -1 }, // now → left
];

type Pt = [number, number];

/** Sample a stroke into dense points (cubics via de Casteljau). */
function sampleStroke(d: Seg[]): Pt[] {
  const first = d[0] as unknown as number[];
  const pts: Pt[] = [[first[0], first[1]]];
  let cur: Pt = [first[0], first[1]];
  for (let i = 1; i < d.length; i++) {
    const s = d[i] as unknown as (string | number)[];
    if (s[0] === 'L') {
      const a: Pt = [s[1] as number, s[2] as number];
      const n = Math.max(2, Math.round(Math.hypot(a[0] - cur[0], a[1] - cur[1]) / 6));
      for (let k = 1; k <= n; k++) pts.push([cur[0] + ((a[0] - cur[0]) * k) / n, cur[1] + ((a[1] - cur[1]) * k) / n]);
      cur = a;
    } else {
      const p1: Pt = [s[1] as number, s[2] as number];
      const p2: Pt = [s[3] as number, s[4] as number];
      const p3: Pt = [s[5] as number, s[6] as number];
      for (let k = 1; k <= 24; k++) {
        const u = k / 24;
        const v = 1 - u;
        pts.push([
          v * v * v * cur[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
          v * v * v * cur[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1],
        ]);
      }
      cur = p3;
    }
  }
  return pts;
}

interface StrokeGeo {
  pts: Pt[];
  len: number; // cumulative length at stroke end
  start: number; // cumulative length at stroke start
}

function buildStrokes(): StrokeGeo[] {
  let acc = 0;
  return STROKES.map((s) => {
    const pts = sampleStroke(s.d);
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const g = { pts, len: acc + L, start: acc };
    acc += L;
    return g;
  });
}

/** Point on the polyline at arc-length `len`. */
function pointAt(strokes: StrokeGeo[], len: number): Pt {
  for (let i = strokes.length - 1; i >= 0; i--) {
    const g = strokes[i];
    if (len >= g.start || i === 0) {
      let acc = g.start;
      for (let k = 1; k < g.pts.length; k++) {
        const seg = Math.hypot(g.pts[k][0] - g.pts[k - 1][0], g.pts[k][1] - g.pts[k - 1][1]);
        if (acc + seg >= len || k === g.pts.length - 1) {
          const u = seg > 0 ? Math.min(1, (len - acc) / seg) : 0;
          return [g.pts[k - 1][0] + (g.pts[k][0] - g.pts[k - 1][0]) * u, g.pts[k][1] + (g.pts[k][1] - g.pts[k - 1][1]) * u];
        }
        acc += seg;
      }
    }
  }
  return strokes[strokes.length - 1].pts.slice(-1)[0];
}

/** Scroll progress p → story time s∈[0,n]: travel during a slot, rest at the anchor. */
function storyTime(p: number, n: number): number {
  const x = Math.max(0, Math.min(n - 1e-6, p * n));
  const i = Math.floor(x);
  const u = x - i;
  const travel = 0.62; // fraction of the slot spent drawing
  const e = Math.min(1, u / travel);
  return i + e * e * (3 - 2 * e); // smoothstep, then rests at stroke end
}

/* --------------------------------- component --------------------------------- */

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
  const n = chapters.length;
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodeRef = useRef<HTMLSpanElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [activeIdx, setActiveIdx] = useState(0);
  const [finalOn, setFinalOn] = useState(false);

  const strokesRef = useRef<StrokeGeo[]>(buildStrokes());
  const smoothRef = useRef<{ cam: number; last: number }>({ cam: 0, last: 0 });
  const activeIdxRef = useRef(0);
  const onChapterChangeRef = useRef(onChapterChange);
  onChapterChangeRef.current = onChapterChange;

  /* Debug/deep-link scroll position for headless screenshots: ?shot=0.4 */
  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get('shot');
    if (m === null) return;
    const go = () => {
      const tr = trackRef.current;
      if (!tr) return;
      const top = tr.getBoundingClientRect().top + window.scrollY;
      const range = Math.max(1, tr.offsetHeight - window.innerHeight);
      window.scrollTo({ top: top + parseFloat(m) * range, behavior: 'instant' as ScrollBehavior });
      console.log('SHOT', m, 'scrollY=', window.scrollY, 'trackTop=', tr.getBoundingClientRect().top, 'range=', range);
    };
    const t = window.setTimeout(go, 900);
    const done = (document as any).fonts?.ready;
    if (done && typeof done.then === 'function') done.then(() => window.setTimeout(go, 60));
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const onResize = () => {
      const el = stageRef.current;
      if (el) setDims({ w: el.clientWidth, h: el.clientHeight });
    };
    onResize();
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(onResize);
    if (stageRef.current) ro.observe(stageRef.current);
    return () => {
      window.removeEventListener('resize', onResize);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    let id = 0;

    const frame = (now: number) => {
      const tr = trackRef.current;
      const stage = stageRef.current;
      const canvas = canvasRef.current;
      if (!tr || !stage || !canvas) return;
      const rect = tr.getBoundingClientRect();
      const vh = window.innerHeight;
      // Only animate while the section crosses the viewport
      if (rect.bottom < -vh * 0.5 || rect.top > vh * 1.5) return;

      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (w !== dims.w || h !== dims.h) setDims({ w, h });
      if (w < 2 || h < 2) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const p = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - vh)));
      // WorkAboutFlock expects the old semantics: 0 while about approaches from below the
      // fold, 1 once the section pins — so the arrow flock completes its morph at pinning
      // and hides for the rest of the story (reference shows no arrows inside #about).
      const wa = Math.min(1, Math.max(0, 1 - rect.top / (vh * 1.1)));
      if (workAboutProgressRef) workAboutProgressRef.current = wa;
      // Particle handoff: while the flock scanbar wipes card 01 (wa 0.55..0.985) the DOM
      // card reveals in sync via clip-path; afterwards the plain card takes over.
      const st = stageRef.current;
      if (st) st.classList.toggle('is-wiping', wa > 0.55 && wa < 0.985);

      const strokes = strokesRef.current;
      const s = storyTime(p, n);
      const tipLen = (() => {
        const i = Math.min(n - 1, Math.floor(s));
        const g = strokes[i];
        const local = Math.min(1, s - i);
        return g.start + (g.len - g.start) * local;
      })();
      const tip = pointAt(strokes, tipLen);

      // Camera: scale + follow the tip with exponential smoothing (reference `ut`)
      const sc = Math.max(0.42, Math.min(0.72, h / 1250));
      const spineX = w * 0.5;
      const sm = smoothRef.current;
      if (!sm.last) sm.last = now;
      const dt = Math.min(0.06, (now - sm.last) / 1000);
      sm.last = now;
      const camTarget = tip[1];
      if (!motionEnabled) sm.cam = camTarget;
      else sm.cam += (camTarget - sm.cam) * (1 - Math.exp(-dt / 0.22));
      const cam = sm.cam;

      const toScreen = (pt: Pt): Pt => [spineX + pt[0] * sc, h * 0.58 + (pt[1] - cam) * sc];

      /* ---- canvas: faint full line + drawn portion + ticks + node ---- */
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.lineCap = 'round';

        // faint full spine
        ctx.strokeStyle = 'rgba(242,242,239,0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        strokes.forEach((g, si) => {
          g.pts.forEach((pt, k) => {
            const [x, y] = toScreen(pt);
            if (k === 0 && (si === 0 || true)) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
        });
        ctx.stroke();

        // drawn portion up to the tip
        for (let i = 0; i < n; i++) {
          const g = strokes[i];
          const endLen = Math.min(g.len, tipLen);
          if (endLen <= g.start + 0.5) continue;
          ctx.strokeStyle = 'rgba(242,242,239,0.85)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash(STROKES[i].gapDots ? [2, 7] : []);
          ctx.beginPath();
          let started = false;
          for (let k = 0; k < g.pts.length; k++) {
            // cumulative length up to point k
            let cl = 0;
            for (let q2 = 1; q2 <= k; q2++) cl += Math.hypot(g.pts[q2][0] - g.pts[q2 - 1][0], g.pts[q2][1] - g.pts[q2 - 1][1]);
            if (g.start + cl > endLen) break;
            const [x, y] = toScreen(g.pts[k]);
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else ctx.lineTo(x, y);
          }
          // exact tip point
          const [tx, ty] = toScreen(pointAt(strokes, endLen));
          if (started) ctx.lineTo(tx, ty);
          else {
            ctx.moveTo(tx, ty);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // year ticks + connector dashes at reached anchors
        ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
        for (let i = 0; i < n; i++) {
          const a = ANCHORS[i];
          if (cam + (h * 0.58 - a.y * 0) / sc >= 0 && tipLen >= strokeLenOf(i)) {
            const [, sy] = toScreen([0, a.y]);
            if (sy < -20 || sy > h + 20) continue;
            const ch = chapters[i];
            const dir = a.dir;
            ctx.strokeStyle = 'rgba(242,242,239,0.5)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(spineX - 6 * dir, sy);
            ctx.lineTo(spineX + 18 * dir, sy);
            ctx.stroke();
            ctx.fillStyle = 'rgba(242,242,239,0.75)';
            ctx.textAlign = dir > 0 ? 'left' : 'right';
            ctx.fillText(ch.year, spineX + 26 * dir, sy + 4);
          }
        }
      }

      function strokeLenOf(i: number) {
        const g = strokes[i];
        return g.len;
      }

      /* ---- node rides the exact tip ---- */
      if (nodeRef.current) {
        const [nx, ny] = toScreen(tip);
        nodeRef.current.style.left = `${nx.toFixed(1)}px`;
        nodeRef.current.style.top = `${ny.toFixed(1)}px`;
      }

      /* ---- cards: world-anchored, alternating sides ---- */
      let nearest = 0;
      for (let i = 0; i < n; i++) if (tipLen >= strokes[i].len - 2) nearest = i;
      if (nearest !== activeIdxRef.current) {
        activeIdxRef.current = nearest;
        setActiveIdx(nearest);
        const tr2 = trackRef.current?.getBoundingClientRect();
        if (tr2 && tr2.top < window.innerHeight * 0.75 && tr2.bottom > window.innerHeight * 0.2) {
          onChapterChangeRef.current?.(nearest);
        }
      }

      for (let i = 0; i < n; i++) {
        const card = cardRefs.current[i];
        if (!card) continue;
        const a = ANCHORS[i];
        const cw = card.offsetWidth || 380;
        const [cx, cy] = toScreen([a.dir > 0 ? 26 : -26, a.y]);
        const x = a.dir > 0 ? cx : cx - cw;
        const y = cy - card.offsetHeight * 0.5;
        card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        const reached = tipLen >= strokes[i].len - 2;
        const onScreen = cy > -h * 0.4 && cy < h * 1.4;
        card.classList.toggle('is-on', reached && onScreen);
        card.classList.toggle('is-current', i === nearest);
        if (i === 0 && onScreen && reached) {
          const r = card.getBoundingClientRect();
          if (firstCardRectRef && r.width > 80 && r.height > 40) {
            firstCardRectRef.current = { left: r.left, top: r.top, width: r.width, height: r.height };
          }
        }
      }

      if (stageRectRef) {
        const sr = stage.getBoundingClientRect();
        if (sr.width > 80 && sr.height > 80) {
          stageRectRef.current = { left: sr.left, top: sr.top, width: sr.width, height: sr.height };
        }
      }

      const wantFinal = p > 0.88;
      if (wantFinal !== finalOnRef.current) {
        finalOnRef.current = wantFinal;
        setFinalOn(wantFinal);
      }
    };

    const tick = () => {
      frame(performance.now());
      id = window.setTimeout(tick, 16);
    };
    id = window.setTimeout(tick, 16);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, chapters.length, motionEnabled]);

  const finalOnRef = useRef(false);

  /* ------------------------------- card content ------------------------------- */

  const renderBody = (ch: TimelineChapter, idx: number) => {
    const i18n = ch.i18n?.de ?? ch.i18n?.id;
    switch (ch.kind) {
      case 'bars':
        return (
          <>
            <div className="ax__bars">
              {(ch.metrics ?? []).map((m, k) => (
                <div className="ax__bar-row" key={k}>
                  <span>{m.label}</span>
                  <span className="ax__bar-track">
                    <span className="ax__bar-fill" style={{ width: `${m.pct}%` }} />
                  </span>
                </div>
              ))}
            </div>
          </>
        );
      case 'pipeline':
        return (
          <>
            <div className="ax__flow">
              {(ch.pipelineSteps ?? []).map((step, k, arr) => (
                <span className={`ax__flow-step${k === arr.length - 1 ? ' is-last' : ''}`} key={k}>
                  <span className="ax__flow-dot" />
                  <span className="ax__flow-label">{step}</span>
                </span>
              ))}
            </div>
          </>
        );
      case 'status':
        return (
          <span className="ax__status-pill">
            <span className="ax__status-dot" />
            {i18n?.statusBadge ?? ch.statusBadge ?? ''}
          </span>
        );
      case 'split':
        return (
          <div className="ax__split">
            <div className="ax__split-box">
              <small>{ch.splitLeft?.label}</small>
              <strong>{ch.splitLeft?.value}</strong>
            </div>
            <div className="ax__split-box">
              <small>{ch.splitRight?.label}</small>
              <strong>{ch.splitRight?.value}</strong>
            </div>
          </div>
        );
      case 'chips':
        return (
          <div className="ax__flow-tags">
            {(ch.chips ?? []).map((c, k) => (
              <span className="ax__chip" key={k}>{c}</span>
            ))}
          </div>
        );
      case 'showcase': {
        const item = showcaseProjects[idx % Math.max(1, showcaseProjects.length)];
        if (!item) return null;
        return (
          <div className="ax__showcase" onClick={() => onOpenProject(item)} role="button">
            <img src={item.image} alt={item.title} loading="lazy" />
            <span className="ax__showcase-idx">{`${idx + 1} / ${showcaseProjects.length}`}</span>
          </div>
        );
      }
      default:
        return null;
    }
  };

  return (
    <section className="ax" id="about-exact" aria-labelledby="ax-h">
      <div className="ax__track" ref={trackRef}>
        <div className={`ax__stage${finalOn ? ' is-final' : ''}`} ref={stageRef}>
          <canvas className="ax__line" ref={canvasRef} aria-hidden="true" />

          <div className="ax__head">
            <span className="ax__eyebrow">{t.aboutEyebrow}</span>
            <h2 className="ax__h" id="ax-h">
              <span className="ax__count">{`${String(activeIdx + 1).padStart(2, '0')}/${String(n).padStart(2, '0')}`}</span>
              <span className="ax__role">{chapters[activeIdx]?.role ?? ''}</span>
            </h2>
          </div>

          <div className="ax__planes" aria-hidden={false}>
            {chapters.map((ch, i) => {
              const i18n = ch.i18n?.de ?? ch.i18n?.id;
              return (
                <article
                  className={`ax__card${i === 0 ? ' ax__card--first' : ''}${ANCHORS[i].dir < 0 ? ' lf' : ''}`}
                  key={ch.index}
                  ref={(el) => { cardRefs.current[i] = el; }}
                >
                  <header className="ax__card-head">
                    <span className="ax__card-idx">{`${String(i + 1).padStart(2, '0')}/${String(n).padStart(2, '0')}`}</span>
                    <span className="ax__card-year">{i18n?.year ?? ch.year}</span>
                  </header>
                  <h3 className="ax__card-title">{i18n?.role ?? ch.role}</h3>
                  <p className="ax__card-org">{i18n?.org ?? ch.org}</p>
                  <p className="ax__card-body">{i18n?.summary ?? ch.summary}</p>
                  {renderBody(ch, i)}
                </article>
              );
            })}
          </div>

          <span className="ax__node" ref={nodeRef} aria-hidden="true" />

          <div className={`ax__final${finalOn ? ' is-on' : ''}`}>
            <p className="ax__word">
              {PROFILE.firstName} {PROFILE.lastName}
              <span className="ax__stop" />
            </p>
            <p className="ax__copy">{t.aboutLead}</p>
            <dl className="ax__facts">
              <div><dt>{t.aboutFactBaseLabel}</dt><dd>{t.aboutFactBaseValue}</dd></div>
              <div><dt>{t.aboutFactLangsLabel}</dt><dd>{t.aboutFactLangsValue}</dd></div>
              <div><dt>{t.aboutFactModeLabel}</dt><dd>{t.aboutFactModeValue}</dd></div>
            </dl>
            <p className="ax__cta">
              <a className="ax__btn" href={`mailto:${PROFILE.email}?subject=Project%20for%20Divo`}>
                <span className="ax__btn-dot" />
                <span>{t.contactEmail}</span>
              </a>
            </p>
            <p className="ax__last">{t.aboutClosing}</p>
          </div>
        </div>
      </div>
    </section>
  );
};