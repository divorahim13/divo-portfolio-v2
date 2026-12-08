import React, { useEffect, useRef, useState } from 'react';

interface CustomCursorProps {
  enabled: boolean;
}

export const CustomCursor: React.FC<CustomCursorProps> = ({ enabled }) => {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState('');

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches && window.innerWidth > 760;
    if (!enabled || !finePointer) {
      document.documentElement.classList.remove('cur-on');
      setVisible(false);
      return;
    }

    document.documentElement.classList.add('cur-on');
    let mx = -100;
    let my = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      setVisible(true);
      if (dotRef.current) {
        dotRef.current.style.left = `${mx}px`;
        dotRef.current.style.top = `${my}px`;
      }
      const target = e.target as HTMLElement | null;
      const hit = target?.closest('[data-cursor]') as HTMLElement | null;
      setLabel(hit?.getAttribute('data-cursor') || '');
    };

    const syncLabelAtPoint = () => {
      if (mx < 0 || my < 0) return;
      const el = document.elementFromPoint(mx, my) as HTMLElement | null;
      const hit = el?.closest('[data-cursor]') as HTMLElement | null;
      setLabel(hit?.getAttribute('data-cursor') || '');
    };

    const onLeave = () => setVisible(false);
    const onClick = () => window.setTimeout(syncLabelAtPoint, 60);

    const tick = () => {
      rx += (mx - rx) * 0.22;
      ry += (my - ry) * 0.22;
      if (ringRef.current) {
        ringRef.current.style.left = `${rx}px`;
        ringRef.current.style.top = `${ry}px`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('click', onClick, { passive: true });
    window.addEventListener('scroll', syncLabelAtPoint, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    raf = requestAnimationFrame(tick);

    return () => {
      document.documentElement.classList.remove('cur-on');
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('scroll', syncLabelAtPoint);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className={`cur${visible ? ' is-visible' : ''}`} aria-hidden="true">
      <div ref={ringRef} className={`cur__ring${label ? ' has-label' : ''}`}>
        {label}
      </div>
      <div ref={dotRef} className="cur__dot" />
    </div>
  );
};
