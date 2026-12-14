import React, { useEffect, useRef, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import type { ProjectItem, TimelineChapter } from '../data/projects';
import type { ScreenRect } from './HeroWorkFlock';
import { TechIcon } from './TechIcon';

/**
 * Faithful port of skhiladze.com's #about section (their `nc()` controller):
 * a canvas-drawn spine in world coordinates whose tip is followed by the camera,
 * year ticks, and cards anchored to the spine (alternating sides on desktop),
 * handoff-synchronized with WorkAboutFlock via `inbound`, `pinnedEarly`, `cardWiping`.
 */

export interface AboutExactProps {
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

/* ---------- Reference world geometry (ported from skhiladze app.js) ---------- */

const WORLD_H = 2520;
const Q = 76; // col branch curve amplitude
const HH = 52; // app branch curve amplitude

type Seg = [number, number] | ['L', number, number] | ['C', number, number, number, number, number, number];

/** Entry stem ends at ch0 (y=120); each subsequent stroke connects chapter i-1 to chapter i. */
const STROKES: { d: Seg[]; gapDots?: boolean }[] = [
  { d: [[0, -90], ['L', 0, 120]] }, // entry stem ending at ch0
  { d: [[0, 120], ['L', 0, 290], ['C', 0, 340, Q, 340, Q, 390], ['L', Q, 540]] }, // ch0 -> ch1
  { d: [[Q, 540], ['L', Q, 690], ['C', Q, 740, 0, 740, 0, 790], ['L', 0, 960]] }, // ch1 -> ch2
  { d: [[0, 960], ['L', 0, 1400]], gapDots: true }, // ch2 -> ch3 (dotted bridge)
  { d: [[0, 1400], ['L', 0, 1560], ['C', 0, 1605, HH, 1605, HH, 1650], ['L', HH, 1840]] }, // ch3 -> ch4
  { d: [[HH, 1840], ['L', HH, 2000], ['C', HH, 2045, 0, 2045, 0, 2090], ['L', 0, 2320]] }, // ch4 -> ch5
];

/** Card anchors in world coords aligned with the spine's x at each chapter y. */
const ANCHORS = [
  { x: 0, y: 120, dir: 1 }, // ch0 -> right
  { x: Q, y: 540, dir: -1 }, // ch1 -> left
  { x: 0, y: 960, dir: 1 }, // ch2 -> right
  { x: 0, y: 1400, dir: -1 }, // ch3 -> left
  { x: HH, y: 1840, dir: 1 }, // ch4 -> right
  { x: 0, y: 2320, dir: -1 }, // ch5 -> left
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
  cumLens: number[]; // local cumulative length from stroke start per point
  len: number; // cumulative length at stroke end
  start: number; // cumulative length at stroke start
}

function buildStrokes(): StrokeGeo[] {
  let acc = 0;
  return STROKES.map((s) => {
    const pts = sampleStroke(s.d);
    const cumLens: number[] = [0];
    let L = 0;
    for (let i = 1; i < pts.length; i++) {
      L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      cumLens.push(L);
    }
    const g = { pts, cumLens, len: acc + L, start: acc };
    acc += L;
    return g;
  });
}

/** Point on the polyline at global arc-length `len`. */
function pointAt(strokes: StrokeGeo[], len: number): Pt {
  for (let i = strokes.length - 1; i >= 0; i--) {
    const g = strokes[i];
    if (len >= g.start || i === 0) {
      const localTarget = Math.max(0, len - g.start);
      for (let k = 1; k < g.pts.length; k++) {
        const prev = g.cumLens[k - 1];
        const next = g.cumLens[k];
        if (next >= localTarget || k === g.pts.length - 1) {
          const seg = next - prev;
          const u = seg > 0 ? Math.min(1, (localTarget - prev) / seg) : 0;
          return [
            g.pts[k - 1][0] + (g.pts[k][0] - g.pts[k - 1][0]) * u,
            g.pts[k - 1][1] + (g.pts[k][1] - g.pts[k - 1][1]) * u,
          ];
        }
      }
    }
  }
  return strokes[strokes.length - 1].pts[strokes[strokes.length - 1].pts.length - 1];
}

/**
 * Scroll progress p in [0, 1] -> active stroke progress s in [0, count - 1],
 * starting on chapter 0 already reached at p = 0 and resting on final chapter near p = 1.
 */
function storyTransitionProgress(p: number, count: number): number {
  if (count <= 1) return 0;
  const activeSpan = 0.92;
  const clamped = Math.max(0, Math.min(1, p / activeSpan));
  const u = Math.min(count - 1 - 1e-6, clamped * (count - 1));
  const i = Math.floor(u);
  const f = u - i;
  const dwell = 0.18;
  const normalized = Math.max(0, Math.min(1, (f - dwell) / (1 - dwell)));
  return i + normalized * normalized * (3 - 2 * normalized);
}

/* --------------------------------- component --------------------------------- */

export const AboutExact: React.FC<AboutExactProps> = ({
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
  const n = Math.min(chapters.length, STROKES.length);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodeRef = useRef<HTMLSpanElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  const strokesRef = useRef<StrokeGeo[]>(buildStrokes());
  const smoothRef = useRef<{ cam: number; last: number }>({ cam: ANCHORS[0].y, last: 0 });
  const activeIdxRef = useRef(0);
  const onChapterChangeRef = useRef(onChapterChange);
  onChapterChangeRef.current = onChapterChange;

  useEffect(() => {
    let rafId = 0;

    const frame = (now: number) => {
      const tr = trackRef.current;
      const stage = stageRef.current;
      const canvas = canvasRef.current;
      if (!tr || !stage || !canvas) return;
      const rect = tr.getBoundingClientRect();
      const vh = window.innerHeight || 1;

      const wa = Math.min(1, Math.max(0, 1 - rect.top / (vh * 1.1)));
      if (workAboutProgressRef) workAboutProgressRef.current = wa;

      if (rect.bottom < -vh * 0.6 || rect.top > vh * 1.6) return;

      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (w < 2 || h < 2) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const p = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - vh)));
      stage.classList.toggle('is-wiping', wa > 0.55 && wa < 0.985);

      const strokes = strokesRef.current;
      const s = storyTransitionProgress(p, n);
      const segIdx = Math.min(Math.max(1, n - 1), Math.floor(s) + 1);
      const tipLen =
        n <= 1
          ? strokes[0].len
          : (() => {
              const g = strokes[segIdx];
              const frac = Math.max(0, Math.min(1, s - (segIdx - 1)));
              return g.start + (g.len - g.start) * frac;
            })();
      const tip = pointAt(strokes, tipLen);

      const isNarrow = w < 720;
      const sc = isNarrow ? Math.max(0.45, Math.min(0.62, h / 1180)) : Math.max(0.45, Math.min(0.72, h / 1250));
      const scY = isNarrow ? Math.max(0.96, h / 820) : sc;
      const spineX = isNarrow ? 26 : w * 0.5;

      const sm = smoothRef.current;
      if (!sm.last) sm.last = now;
      const dt = Math.min(0.06, Math.max(0.001, (now - sm.last) / 1000));
      sm.last = now;
      const camTarget = tip[1];
      if (!motionEnabled || p <= 0.001) sm.cam = camTarget;
      else sm.cam += (camTarget - sm.cam) * (1 - Math.exp(-dt / 0.18));
      const cam = sm.cam;

      const toScreen = (pt: Pt): Pt => [
        spineX + (isNarrow ? pt[0] * 0.35 : pt[0]) * sc,
        h * 0.58 + (pt[1] - cam) * scY,
      ];

      /* ---- canvas: faint full line + drawn portion + ticks ---- */
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.lineCap = 'round';

        // faint full spine up to active chapters
        ctx.strokeStyle = 'rgba(242,242,239,0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let si = 0; si < n; si++) {
          const g = strokes[si];
          for (let k = 0; k < g.pts.length; k++) {
            const [x, y] = toScreen(g.pts[k]);
            if (si === 0 && k === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        const tailStart = toScreen([0, ANCHORS[n - 1].y]);
        const tailEnd = toScreen([0, WORLD_H]);
        ctx.moveTo(tailStart[0], tailStart[1]);
        ctx.lineTo(tailEnd[0], tailEnd[1]);
        ctx.stroke();

        // drawn spine up to tipLen in O(N) using precomputed cumLens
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
            if (g.start + g.cumLens[k] > endLen) break;
            const [x, y] = toScreen(g.pts[k]);
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else {
              ctx.lineTo(x, y);
            }
          }
          const [tx, ty] = toScreen(pointAt(strokes, endLen));
          if (started) ctx.lineTo(tx, ty);
          else ctx.moveTo(tx, ty);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // year ticks at reached anchors aligned with spine X
        ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
        for (let i = 0; i < n; i++) {
          if (tipLen < strokes[i].len - 2) continue;
          const a = ANCHORS[i];
          const [sx, sy] = toScreen([a.x, a.y]);
          if (sy < -24 || sy > h + 24) continue;
          const dir = isNarrow ? 1 : a.dir;
          ctx.strokeStyle = 'rgba(242,242,239,0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx - (isNarrow ? 4 : 8 * dir), sy);
          ctx.lineTo(sx + (isNarrow ? 14 : 24 * dir), sy);
          ctx.stroke();
          if (!isNarrow) {
            ctx.fillStyle = 'rgba(242,242,239,0.78)';
            ctx.textAlign = dir > 0 ? 'right' : 'left';
            ctx.fillText(chapters[i].year, sx - 14 * dir, sy + 4);
          }
        }
      }

      /* ---- glowing node rides exact tip ---- */
      if (nodeRef.current) {
        const [nx, ny] = toScreen(tip);
        nodeRef.current.style.left = `${nx.toFixed(1)}px`;
        nodeRef.current.style.top = `${ny.toFixed(1)}px`;
      }

      /* ---- nearest reached chapter ---- */
      let nearest = 0;
      for (let i = 0; i < n; i++) {
        if (tipLen >= strokes[i].len - 2) nearest = i;
      }
      if (nearest !== activeIdxRef.current) {
        activeIdxRef.current = nearest;
        setActiveIdx(nearest);
        if (rect.top < vh * 0.75 && rect.bottom > vh * 0.2) {
          onChapterChangeRef.current?.(nearest);
        }
      }

      /* ---- cards: world-anchored with clear center channel ---- */
      for (let i = 0; i < n; i++) {
        const card = cardRefs.current[i];
        if (!card) continue;
        const a = ANCHORS[i];
        const cw = card.offsetWidth || (isNarrow ? Math.min(320, w - 58) : 380);
        const dir = isNarrow ? 1 : a.dir;
        const anchorWorldX = isNarrow
          ? 34 + Math.max(0, a.x) * 0.25
          : dir > 0
            ? Math.max(0, a.x) + 34
            : Math.min(0, a.x) - 34;
        const [cx, cy] = toScreen([anchorWorldX, a.y]);
        const rawX = dir > 0 ? cx : cx - cw;
        const x = isNarrow ? Math.min(Math.max(46, rawX), Math.max(46, w - cw - 14)) : rawX;
        const y = cy - card.offsetHeight * 0.5;
        card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;

        const reached = tipLen >= strokes[i].len - 2;
        const onScreen = cy > -h * 0.45 && cy < h * 1.45;
        card.classList.toggle('is-on', reached && onScreen);
        card.classList.toggle('is-current', i === nearest);

        if (i === 0 && firstCardRectRef) {
          const r = card.getBoundingClientRect();
          if (r.width > 80 && r.height > 40) {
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
    };

    const tick = (now: number) => {
      frame(now);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, chapters.length, motionEnabled]);

  /* ------------------------------- card content ------------------------------- */

  const renderBody = (ch: TimelineChapter, idx: number) => {
    switch (ch.kind) {
      case 'bars':
        return (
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
        );
      case 'pipeline':
        return (
          <div className="ax__flow">
            {(ch.pipelineSteps ?? []).map((step, k, arr) => (
              <span className={`ax__flow-step${k === arr.length - 1 ? ' is-last' : ''}`} key={k}>
                <span className="ax__flow-dot" />
                <span className="ax__flow-label">{step}</span>
              </span>
            ))}
          </div>
        );
      case 'status':
        return (
          <span className="ax__status-pill">
            <span className="ax__status-dot" />
            {ch.statusBadge ?? ''}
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
              <span className="ax__chip" key={k}>
                <TechIcon name={c} size={13} />
                <span>{c}</span>
              </span>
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

  const sectionClass = [
    'ax',
    inbound ? 'is-inbound' : '',
    pinnedEarly ? 'is-pinned-early' : '',
    cardWiping ? 'is-card-wiping' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={sectionClass} id="about" aria-labelledby="ax-h">
      <div className="ax__track" ref={trackRef}>
        <div className="ax__stage" ref={stageRef}>
          <canvas className="ax__line" ref={canvasRef} aria-hidden="true" />

          <div className="ax__head">
            <span className="ax__eyebrow">{t.aboutEyebrow}</span>
            <h2 className="ax__h" id="ax-h">
              <span className="ax__count">{`${String(activeIdx + 1).padStart(2, '0')}/${String(n).padStart(2, '0')}`}</span>
              <span className="ax__role">{chapters[activeIdx]?.role ?? ''}</span>
            </h2>
          </div>

          <div className="ax__planes" aria-hidden={false}>
            {chapters.slice(0, n).map((ch, i) => (
              <article
                className={`ax__card${i === 0 ? ' ax__card--first' : ''}${ANCHORS[i].dir < 0 ? ' lf' : ''}`}
                key={ch.index}
                ref={(el) => { cardRefs.current[i] = el; }}
              >
                <header className="ax__card-head">
                  <span className="ax__card-idx">{`${String(i + 1).padStart(2, '0')}/${String(n).padStart(2, '0')}`}</span>
                  <span className="ax__card-year">{ch.year}</span>
                </header>
                <h3 className="ax__card-title">{ch.role}</h3>
                <p className="ax__card-org">{ch.org}</p>
                <p className="ax__card-body">{ch.summary}</p>
                {renderBody(ch, i)}
              </article>
            ))}
          </div>

          <span className="ax__node" ref={nodeRef} aria-hidden="true" />
        </div>
      </div>
    </section>
  );
};
