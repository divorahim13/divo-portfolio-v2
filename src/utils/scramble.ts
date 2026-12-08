const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·/';

export function scrambleText(target: string, progress: number): string {
  if (progress >= 1) return target;
  const clamped = Math.max(0, Math.min(1, progress));
  const revealCount = Math.floor(target.length * clamped);
  let out = '';
  for (let i = 0; i < target.length; i++) {
    const ch = target[i];
    if (ch === ' ' || ch === '.' || ch === '·' || i < revealCount) {
      out += ch;
    } else {
      const seed = (i * 17 + Math.floor(clamped * 24)) % GLYPHS.length;
      out += GLYPHS[seed];
    }
  }
  return out;
}
