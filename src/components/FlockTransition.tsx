import React, { useEffect, useRef } from 'react';

interface FlockTransitionProps {
  active: boolean;
  onDone: () => void;
}

interface Bird {
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  orange: boolean;
  delay: number;
}

export const FlockTransition: React.FC<FlockTransitionProps> = ({ active, onDone }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);

    const birds: Bird[] = Array.from({ length: 88 }, (_, i) => {
      const ang = -Math.PI * 0.35 + (Math.random() - 0.5) * 0.9;
      const spd = 7 + Math.random() * 11;
      return {
        x: w * 0.5 + (Math.random() - 0.5) * 140,
        y: h * 0.5 + (Math.random() - 0.5) * 140,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        scale: 0.7 + Math.random() * 0.8,
        orange: i % 5 === 0,
        delay: i * 3,
      };
    });

    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const alpha = Math.max(0, 1 - Math.max(0, elapsed - 550) / 500);
      birds.forEach((b) => {
        if (elapsed < b.delay) return;
        b.x += b.vx;
        b.y += b.vy;
        b.vy -= 0.08;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI * 0.5);
        ctx.scale(b.scale, b.scale);
        ctx.strokeStyle = b.orange
          ? `rgba(251, 94, 40, ${alpha})`
          : `rgba(242, 242, 239, ${alpha * 0.92})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-6, -4);
        ctx.lineTo(0, 4);
        ctx.lineTo(6, -4);
        ctx.stroke();
        ctx.restore();
      });

      if (elapsed < 1100) {
        raf = requestAnimationFrame(tick);
      } else {
        onDone();
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, onDone]);

  if (!active) return null;
  return <canvas ref={canvasRef} className="flock-canvas" aria-hidden="true" />;
};
