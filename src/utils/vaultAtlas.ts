import * as THREE from 'three';

export interface AtlasTileMeta {
  title: string;
  tag: string;
  image: string;
}

const ATLAS_COLS = 4;
const ATLAS_ROWS = 3;
const TILE_W = 512;
const TILE_H = 512;

export function createVaultAtlasTexture(entries: AtlasTileMeta[]): {
  texture: THREE.CanvasTexture;
  tileCount: number;
  dispose: () => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * TILE_W;
  canvas.height = ATLAS_ROWS * TILE_H;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;

  const tiles = entries.slice(0, ATLAS_COLS * ATLAS_ROWS);
  const loadedImgs: (HTMLImageElement | null)[] = new Array(tiles.length).fill(null);
  let disposed = false;

  const redraw = () => {
    if (disposed || !ctx) return;
    ctx.fillStyle = '#090c12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let idx = 0; idx < tiles.length; idx++) {
      const col = idx % ATLAS_COLS;
      const row = Math.floor(idx / ATLAS_COLS);
      const x = col * TILE_W;
      const y = row * TILE_H;
      const tile = tiles[idx];
      const img = loadedImgs[idx];

      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 6, y + 6, TILE_W - 12, TILE_H - 12);
      ctx.clip();

      ctx.fillStyle = '#0e131d';
      ctx.fillRect(x, y, TILE_W, TILE_H);

      if (img && img.complete && img.naturalWidth > 0) {
        const aspect = img.naturalWidth / img.naturalHeight;
        let dw = TILE_W;
        let dh = dw / aspect;
        if (dh < TILE_H) {
          dh = TILE_H;
          dw = dh * aspect;
        }
        ctx.globalAlpha = 0.62;
        ctx.drawImage(img, x + (TILE_W - dw) * 0.5, y + (TILE_H - dh) * 0.5, dw, dh);
        ctx.globalAlpha = 1;
      }

      // Moody top-to-bottom slate gradient matching dark library archive sleeves
      const grad = ctx.createLinearGradient(0, y, 0, y + TILE_H);
      grad.addColorStop(0, 'rgba(9, 12, 18, 0.72)');
      grad.addColorStop(0.45, 'rgba(11, 15, 22, 0.34)');
      grad.addColorStop(1, 'rgba(7, 9, 14, 0.88)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, TILE_W, TILE_H);

      // Subtle hairline inner sleeve frame
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.14)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 14, y + 14, TILE_W - 28, TILE_H - 28);

      // Subtle top archive label
      ctx.font = '600 18px "Martian Mono", monospace';
      ctx.fillStyle = 'rgba(242, 242, 239, 0.45)';
      ctx.fillText(tile.tag.slice(0, 20).toUpperCase(), x + 30, y + 48);

      // Bottom-left muted capsule pill
      ctx.font = '600 22px "Space Grotesk", sans-serif';
      const label = tile.title.slice(0, 18);
      const pillW = Math.min(TILE_W - 140, ctx.measureText(label).width + 44);
      ctx.fillStyle = 'rgba(242, 242, 239, 0.72)';
      ctx.beginPath();
      ctx.roundRect(x + 28, y + TILE_H - 76, pillW, 44, 22);
      ctx.fill();
      ctx.fillStyle = '#090c12';
      ctx.fillText(label, x + 50, y + TILE_H - 46);

      // Bottom-right play badge circle
      const bx = x + TILE_W - 58;
      const by = y + TILE_H - 54;
      ctx.fillStyle = 'rgba(242, 242, 239, 0.68)';
      ctx.beginPath();
      ctx.arc(bx, by, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090c12';
      ctx.beginPath();
      ctx.moveTo(bx - 5, by - 7);
      ctx.lineTo(bx + 8, by);
      ctx.lineTo(bx - 5, by + 7);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    texture.needsUpdate = true;
  };

  tiles.forEach((tile, idx) => {
    const img = new Image();
    img.onload = redraw;
    img.src = tile.image;
    loadedImgs[idx] = img;
  });

  redraw();

  return {
    texture,
    tileCount: Math.max(1, tiles.length),
    dispose: () => {
      disposed = true;
      texture.dispose();
    },
  };
}
