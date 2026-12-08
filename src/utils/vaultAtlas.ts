import * as THREE from 'three';

export interface AtlasTileMeta {
  title: string;
  tag: string;
  image: string;
}

const ATLAS_COLS = 4;
const ATLAS_ROWS = 3;
const TILE_W = 512;
const TILE_H = 320; // 16:10 landscape matching sleek Blender vault_card.glb

// Deep dark moody archival surface tones (matching skhiladze.com's dark velvet-obsidian & warm bronze cards)
const CARD_TINTS = [
  '#0d1017',
  '#1b130f',
  '#11151d',
  '#181412',
  '#0f131b',
  '#201612',
  '#0e1418',
  '#16121c',
  '#10141c',
  '#1d1511',
  '#0c1118',
  '#15171e',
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
    ctx.fillStyle = '#06080c';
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
      ctx.roundRect(x + 3, y + 3, TILE_W - 6, TILE_H - 6, 18);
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
        ctx.globalAlpha = 0.42;
        ctx.drawImage(img, x + (TILE_W - dw) * 0.5, y + (TILE_H - dh) * 0.5, dw, dh);
        ctx.globalAlpha = 1;
      }

      // Deep cinematic vignette so surrounding rack cards never overpower the active center screen
      const grad = ctx.createLinearGradient(0, y, 0, y + TILE_H);
      grad.addColorStop(0, 'rgba(6, 8, 12, 0.62)');
      grad.addColorStop(0.5, 'rgba(8, 10, 16, 0.36)');
      grad.addColorStop(1, 'rgba(5, 7, 11, 0.86)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, TILE_W, TILE_H);

      // Subtle hairline inner rim
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 8, TILE_W - 16, TILE_H - 16, 15);
      ctx.stroke();

      // Subtle muted top tag
      ctx.font = '600 12px "Martian Mono", monospace';
      ctx.fillStyle = 'rgba(230, 234, 242, 0.32)';
      ctx.fillText(tile.tag.slice(0, 18).toUpperCase(), x + 22, y + 32);

      // Bottom-left muted archival capsule pill (visible on RIGHT & TOP-RIGHT racks)
      ctx.font = '600 18px "Space Grotesk", sans-serif';
      const label = tile.title.slice(0, 15);
      const pillW = Math.min(TILE_W - 150, ctx.measureText(label).width + 34);
      ctx.fillStyle = 'rgba(195, 200, 210, 0.46)';
      ctx.beginPath();
      ctx.roundRect(x + 20, y + TILE_H - 56, pillW, 36, 18);
      ctx.fill();
      ctx.fillStyle = '#080a0f';
      ctx.fillText(label, x + 36, y + TILE_H - 32);

      // Bottom-right muted circular play badge (visible on LEFT & TOP-LEFT racks)
      const bx = x + TILE_W - 40;
      const by = y + TILE_H - 38;
      ctx.fillStyle = 'rgba(195, 200, 210, 0.42)';
      ctx.beginPath();
      ctx.arc(bx, by, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#080a0f';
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
