import * as THREE from 'three';

export interface AtlasTileMeta {
  title: string;
  tag: string;
  image: string;
}

const ATLAS_COLS = 4;
const ATLAS_ROWS = 3;
const TILE_W = 512;
const TILE_H = 320; // 16:10 landscape matching sleek Blender vault_card.glb (2.56 x 1.62)

// Rich varied matte archival surfaces matching skhiladze.com's layered studio film cards
const CARD_TINTS = [
  '#141923',
  '#2d211b',
  '#1f242e',
  '#2a2623',
  '#181e29',
  '#34241d',
  '#171f24',
  '#251f2d',
  '#1b212b',
  '#2f231c',
  '#151c26',
  '#24262e',
];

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
      ctx.roundRect(x + 4, y + 4, TILE_W - 8, TILE_H - 8, 20);
      ctx.clip();

      ctx.fillStyle = CARD_TINTS[idx % CARD_TINTS.length];
      ctx.fillRect(x, y, TILE_W, TILE_H);

      if (img && img.complete && img.naturalWidth > 0) {
        const aspect = img.naturalWidth / img.naturalHeight;
        let dw = TILE_W;
        let dh = dw / aspect;
        if (dh < TILE_H) {
          dh = TILE_H;
          dw = dh * aspect;
        }
        ctx.globalAlpha = 0.72;
        ctx.drawImage(img, x + (TILE_W - dw) * 0.5, y + (TILE_H - dh) * 0.5, dw, dh);
        ctx.globalAlpha = 1;
      }

      // Subtle architectural vignette so foreground pill & play icon stay razor-clear
      const grad = ctx.createLinearGradient(0, y, 0, y + TILE_H);
      grad.addColorStop(0, 'rgba(10, 13, 20, 0.45)');
      grad.addColorStop(0.55, 'rgba(12, 16, 24, 0.22)');
      grad.addColorStop(1, 'rgba(8, 10, 16, 0.78)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, TILE_W, TILE_H);

      // Top-left subtle archive tag
      ctx.font = '600 12px "Martian Mono", monospace';
      ctx.fillStyle = 'rgba(242, 242, 239, 0.48)';
      ctx.fillText(tile.tag.slice(0, 18).toUpperCase(), x + 22, y + 32);

      // Bottom-left matte-white capsule title pill (clearly visible on RIGHT & TOP-RIGHT racks)
      ctx.font = '600 19px "Space Grotesk", sans-serif';
      const label = tile.title.slice(0, 16);
      const pillW = Math.min(TILE_W - 140, ctx.measureText(label).width + 36);
      ctx.fillStyle = 'rgba(232, 234, 239, 0.86)';
      ctx.beginPath();
      ctx.roundRect(x + 20, y + TILE_H - 58, pillW, 38, 19);
      ctx.fill();
      ctx.fillStyle = '#090c12';
      ctx.fillText(label, x + 38, y + TILE_H - 32);

      // Bottom-right circular play badge (clearly visible on LEFT & TOP-LEFT racks)
      const bx = x + TILE_W - 42;
      const by = y + TILE_H - 39;
      ctx.fillStyle = 'rgba(232, 234, 239, 0.82)';
      ctx.beginPath();
      ctx.arc(bx, by, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090c12';
      ctx.beginPath();
      ctx.moveTo(bx - 4, by - 6);
      ctx.lineTo(bx + 7, by);
      ctx.lineTo(bx - 4, by + 6);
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
