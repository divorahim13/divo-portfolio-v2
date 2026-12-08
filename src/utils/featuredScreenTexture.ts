import * as THREE from 'three';
import type { ProjectItem } from '../data/projects';

export function createFeaturedScreenTexture(
  item: ProjectItem,
  index: number,
  maxAnisotropy: number
): {
  texture: THREE.CanvasTexture;
  setShowreelCut: (cut: number) => void;
  dispose: () => void;
} {
  const W = 1600;
  const H = 900;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;

  let disposed = false;
  let currentCut = 0;

  const img = new Image();
  let imgReady = false;

  const drawCoverImage = () => {
    if (!ctx || !imgReady || img.naturalWidth <= 0) return;
    const aspect = img.naturalWidth / img.naturalHeight;
    let dw = W;
    let dh = dw / aspect;
    if (dh < H) {
      dh = H;
      dw = dh * aspect;
    }
    ctx.drawImage(img, (W - dw) * 0.5, (H - dh) * 0.5, dw, dh);
  };

  const redraw = () => {
    if (disposed || !ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(4, 4, W - 8, H - 8, 42);
    ctx.clip();

    // Base dark backing
    ctx.fillStyle = '#080b12';
    ctx.fillRect(0, 0, W, H);

    if (index === 0 && currentCut === 1) {
      // Kinetic editorial frame (homage to skhiladze.com "What if your business could...")
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.48, 40, W * 0.5, H * 0.48, W * 0.55);
      bg.addColorStop(0, '#131d33');
      bg.addColorStop(1, '#080c16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle 28px dot matrix
      ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
      for (let gy = 28; gy < H; gy += 28) {
        for (let gx = 28; gx < W; gx += 28) {
          ctx.fillRect(gx, gy, 2, 2);
        }
      }

      // Micro top telemetry
      ctx.font = '600 18px "Martian Mono", monospace';
      ctx.fillStyle = '#fb5e28';
      ctx.beginPath();
      ctx.arc(54, 52, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(242, 242, 239, 0.62)';
      ctx.textAlign = 'left';
      ctx.fillText('02 — COMPILERS & CLOUD', 70, 58);
      ctx.textAlign = 'right';
      ctx.fillText('SPEC · DIV v1.1', W - 52, 58);

      // Centered kinetic typography
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f2f2ef';
      ctx.font = '500 46px "Space Grotesk", sans-serif';
      ctx.fillText('What if your', W * 0.5, 315);

      ctx.fillStyle = '#d4f527';
      ctx.font = '700 138px "Space Grotesk", sans-serif';
      ctx.fillText('systems', W * 0.5, 455);

      const tail = 'ran with zero GC';
      ctx.font = '600 44px "Space Grotesk", sans-serif';
      const tailW = ctx.measureText(tail).width;
      ctx.fillStyle = '#f2f2ef';
      ctx.fillText(tail, W * 0.5 - 32, 534);

      const dotColors = ['#fb5e28', '#a445db', '#d4f527'];
      const dotStart = W * 0.5 - 32 + tailW * 0.5 + 22;
      dotColors.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(dotStart + idx * 20, 522, 6, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.textAlign = 'left';
    } else if (index === 0 && currentCut === 2) {
      // Telemetry curve showcase (homage to skhiladze.com "Snow in 12 min.")
      const bg = ctx.createRadialGradient(W * 0.42, H * 0.36, 40, W * 0.5, H * 0.5, W * 0.68);
      bg.addColorStop(0, '#16263f');
      bg.addColorStop(1, '#0b1424');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'left';
      ctx.font = '600 17px "Martian Mono", monospace';
      ctx.fillStyle = 'rgba(186, 212, 245, 0.65)';
      ctx.fillText('BENCHMARK · LIVE COMPILER', 58, 96);

      ctx.font = '500 68px Georgia, serif';
      ctx.fillStyle = '#dfe9f8';
      ctx.fillText('Zero GC in 8.66 ms.', 58, 178);

      ctx.textAlign = 'right';
      ctx.font = '600 15px "Martian Mono", monospace';
      ctx.fillStyle = 'rgba(186, 212, 245, 0.52)';
      ctx.fillText('THROUGHPUT', W - 245, 92);
      ctx.fillText('WASM CORE', W - 58, 92);

      ctx.font = '600 28px "Martian Mono", monospace';
      ctx.fillStyle = '#dce6f5';
      ctx.fillText('314,357/s', W - 245, 132);
      ctx.fillText('1,076 B', W - 58, 132);
      ctx.textAlign = 'left';

      // Smooth cubic Bezier telemetry curve
      const baseY = 720;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(64, 675);
      ctx.bezierCurveTo(260, 670, 380, 340, 610, 336);
      ctx.bezierCurveTo(800, 332, 885, 480, 1095, 468);
      ctx.bezierCurveTo(1275, 456, 1410, 645, 1536, 668);
      ctx.lineTo(1536, baseY);
      ctx.lineTo(64, baseY);
      ctx.closePath();

      const areaGrad = ctx.createLinearGradient(0, 320, 0, baseY);
      areaGrad.addColorStop(0, 'rgba(130, 185, 255, 0.34)');
      areaGrad.addColorStop(1, 'rgba(130, 185, 255, 0)');
      ctx.fillStyle = areaGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(64, 675);
      ctx.bezierCurveTo(260, 670, 380, 340, 610, 336);
      ctx.bezierCurveTo(800, 332, 885, 480, 1095, 468);
      ctx.bezierCurveTo(1275, 456, 1410, 645, 1536, 668);
      ctx.strokeStyle = 'rgba(218, 236, 255, 0.85)';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Peak marker node
      ctx.fillStyle = 'rgba(160, 212, 255, 0.30)';
      ctx.beginPath();
      ctx.arc(610, 336, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dfe8f5';
      ctx.beginPath();
      ctx.arc(610, 336, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Standard showcase artwork (including Showreel cut 0)
      drawCoverImage();

      // Subtle top & bottom dark legibility vignette
      const vigTop = ctx.createLinearGradient(0, 0, 0, 200);
      vigTop.addColorStop(0, 'rgba(6, 8, 12, 0.65)');
      vigTop.addColorStop(1, 'rgba(6, 8, 12, 0)');
      ctx.fillStyle = vigTop;
      ctx.fillRect(0, 0, W, 200);

      const vigBot = ctx.createLinearGradient(0, H - 220, 0, H);
      vigBot.addColorStop(0, 'rgba(6, 8, 12, 0)');
      vigBot.addColorStop(1, 'rgba(6, 8, 12, 0.84)');
      ctx.fillStyle = vigBot;
      ctx.fillRect(0, H - 220, W, 220);

      if (index === 0) {
        ctx.font = '600 18px "Martian Mono", monospace';
        ctx.fillStyle = '#fb5e28';
        ctx.beginPath();
        ctx.arc(54, 48, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(242, 242, 239, 0.64)';
        ctx.textAlign = 'left';
        ctx.fillText('01 — SYSTEMS, AI & 3D', 70, 54);
        ctx.textAlign = 'right';
        ctx.fillText('DIVO · FOLIO 2026', W - 52, 54);
        ctx.textAlign = 'left';
      } else if (item.telemetryTag) {
        ctx.font = '600 19px "Martian Mono", monospace';
        const tagText = item.telemetryTag.toUpperCase();
        const tagMetrics = ctx.measureText(tagText);
        const tagW = Math.min(W - 180, tagMetrics.width + 64);
        const tagX = (W - tagW) * 0.5;
        const tagY = 26;

        ctx.fillStyle = 'rgba(9, 12, 18, 0.78)';
        ctx.beginPath();
        ctx.roundRect(tagX, tagY, tagW, 44, 22);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#fb5e28';
        ctx.beginPath();
        ctx.arc(tagX + 24, tagY + 22, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(235, 238, 244, 0.88)';
        ctx.fillText(tagText, tagX + 40, tagY + 29);
      }
    }

    // Bottom-left crisp off-white capsule pill (#e2e5ec stays sharp below UnrealBloomPass threshold 0.91!)
    ctx.font = '700 28px "Space Grotesk", sans-serif';
    const titleStr = item.title;
    const titleW = ctx.measureText(titleStr).width;
    ctx.font = '500 24px "Space Grotesk", sans-serif';
    const catStr = item.category;
    const catW = ctx.measureText(catStr).width;
    const pillW = Math.min(W - 200, 32 + titleW + 16 + catW + 32);

    ctx.fillStyle = '#e2e5ec';
    ctx.beginPath();
    ctx.roundRect(42, 784, pillW, 74, 37);
    ctx.fill();

    ctx.fillStyle = '#090c12';
    ctx.font = '700 28px "Space Grotesk", sans-serif';
    ctx.fillText(titleStr, 72, 831);

    ctx.fillStyle = '#5a6270';
    ctx.font = '500 24px "Space Grotesk", sans-serif';
    ctx.fillText(catStr, 72 + titleW + 16, 831);

    // Bottom-right circular play badge (#e2e5ec)
    const cx = 1520;
    const cy = 821;
    ctx.fillStyle = '#e2e5ec';
    ctx.beginPath();
    ctx.arc(cx, cy, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#090c12';
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 12);
    ctx.lineTo(cx + 14, cy);
    ctx.lineTo(cx - 8, cy + 12);
    ctx.closePath();
    ctx.fill();

    // Subtle 2px inner hairline border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(5, 5, W - 10, H - 10, 41);
    ctx.stroke();

    ctx.restore();
    texture.needsUpdate = true;
  };

  img.onload = () => {
    imgReady = true;
    redraw();
  };
  img.src = item.image;
  redraw();

  return {
    texture,
    setShowreelCut: (cut: number) => {
      if (currentCut !== cut) {
        currentCut = cut;
        redraw();
      }
    },
    dispose: () => {
      disposed = true;
      texture.dispose();
    },
  };
}
