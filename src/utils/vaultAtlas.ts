import * as THREE from 'three';

export interface AtlasTileMeta {
  title: string;
  tag: string;
  image: string;
}

const ATLAS_COLS = 4;
const ATLAS_ROWS = 3;
const TILE_W = 512;
const TILE_H = 320; // 16:10 landscape matching Blender vault_card.glb (2.46 x 1.56)

// Varied dark archival surface tints so stacked cards separate crisply like skhiladze.com
const CARD_TINTS = [
  '#131822',
  '#1f1714',
  '#11181f',
  '#1c1b20',
  '#181c24',
  '#231a16',
  '#131a1c',
  '#1b1722',
  '#161b23',
  '#211915',
  '#121920',
  '#1a1c22',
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
      ctx.roundRect(x + 6, y + 6, TILE_W - 12, TILE_H - 12, 24);
      ctx.clip();

      // Base surface tint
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
        ctx.globalAlpha = 0.78;
        ctx.drawImage(img, x + (TILE_W - dw) * 0.5, y + (TILE_H - dh) * 0.5, dw, dh);
        ctx.globalAlpha = 1;
      }

      // Moody vertical archival gradient for crisp pill & play contrast
      const grad = ctx.createLinearGradient(0, y, 0, y + TILE_H);
      grad.addColorStop(0, 'rgba(10, 13, 20, 0.55)');
      grad.addColorStop(0.5, 'rgba(12, 16, 24, 0.25)');
      grad.addColorStop(1, 'rgba(7, 10, 15, 0.82)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, TILE_W, TILE_H);

      // Subtle inner bevel hairline matching rounded tablet frame
      ctx.strokeStyle = 'rgba(242, 242, 239, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 12, y + 12, TILE_W - 24, TILE_H - 24, 20);
      ctx.stroke();

      // Top-left subtle telemetry label
      ctx.font = '600 13px "Martian Mono", monospace';
      ctx.fillStyle = 'rgba(242, 242, 239, 0.42)';
      ctx.fillText(tile.tag.slice(0, 18).toUpperCase(), x + 26, y + 36);

      // Bottom-left white/light-grey capsule title pill (visible on RIGHT & TOP-RIGHT racks!)
      ctx.font = '600 20px "Space Grotesk", sans-serif';
      const label = tile.title.slice(0, 17);
      const pillW = Math.min(TILE_W - 140, ctx.measureText(label).width + 38);
      ctx.fillStyle = 'rgba(232, 234, 239, 0.82)';
      ctx.beginPath();
      ctx.roundRect(x + 24, y + TILE_H - 64, pillW, 40, 20);
      ctx.fill();
      ctx.fillStyle = '#090c12';
      ctx.fillText(label, x + 43, y + TILE_H - 37);

      // Bottom-right circular play badge (visible on LEFT & TOP-LEFT racks!)
      const bx = x + TILE_W - 48;
      const by = y + TILE_H - 44;
      ctx.fillStyle = 'rgba(232, 234, 239, 0.78)';
      ctx.beginPath();
      ctx.arc(bx, by, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090c12';
      ctx.beginPath();
      ctx.moveTo(bx - 4, by - 7);
      ctx.lineTo(bx + 8, by);
      ctx.lineTo(bx - 4, by + 7);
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
