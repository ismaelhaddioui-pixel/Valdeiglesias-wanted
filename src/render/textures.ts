import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Scene } from '@babylonjs/core/scene';
import type { Facade } from '../world/catastro';

type Ctx = CanvasRenderingContext2D;

/** Textura dibujada en un canvas que se repite (fachadas, asfalto, tejas…). */
export function canvasTexture(scene: Scene, name: string, w: number, h: number, draw: (g: Ctx, w: number, h: number) => void): DynamicTexture {
  const t = new DynamicTexture(name, { width: w, height: h }, scene, true);
  const g = t.getContext() as unknown as Ctx;
  draw(g, w, h);
  t.update(true);
  t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 8;
  return t;
}

const rnd = Math.random;
export function noise(g: Ctx, w: number, h: number, n: number, a: number, sz = 3): void {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, sz, sz); }
}

export function stoneWall(g: Ctx, w: number, h: number, base: [number, number, number]): void {
  g.fillStyle = '#8b8478'; g.fillRect(0, 0, w, h);
  let y = 0;
  while (y < h) {
    const rh = 10 + rnd() * 12; let x = -rnd() * 20;
    while (x < w) {
      const rw = 16 + rnd() * 26, v = rnd() * 40 - 20, c = base.map((q) => Math.max(0, Math.min(255, q + v)));
      g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(x + 1, y + 1, rw - 2, rh - 2); x += rw;
    }
    y += rh;
  }
  noise(g, w, h, 400, 0.12, 2);
}

interface WinOpt { surround?: string; shutter?: string; frame?: string; reja?: boolean; sill?: string }
function windowDraw(g: Ctx, x: number, y: number, w: number, h: number, o: WinOpt): void {
  if (o.surround) { g.fillStyle = o.surround; g.fillRect(x - 5, y - 5, w + 10, h + 9); }
  if (o.shutter) {
    g.fillStyle = o.shutter; g.fillRect(x - 13, y, 12, h); g.fillRect(x + w + 1, y, 12, h);
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 4; k < h; k += 6) { g.fillRect(x - 13, y + k, 12, 1); g.fillRect(x + w + 1, y + k, 12, 1); }
  }
  g.fillStyle = o.frame ?? '#efefea'; g.fillRect(x, y, w, h);
  g.fillStyle = '#26303a'; g.fillRect(x + 3, y + 3, w - 6, h - 6);
  g.fillStyle = 'rgba(160,190,215,.35)'; g.fillRect(x + 3, y + 3, (w - 6) / 2 - 1, h - 6);
  g.fillStyle = o.frame ?? '#efefea'; g.fillRect(x + w / 2 - 1, y + 3, 2, h - 6);
  if (o.reja) { g.fillStyle = '#1d1d1d'; for (let k = x + 4; k < x + w - 2; k += 6) g.fillRect(k, y, 2, h); g.fillRect(x, y + h * 0.3, w, 2); g.fillRect(x, y + h * 0.7, w, 2); }
  g.fillStyle = o.sill ?? 'rgba(0,0,0,.18)'; g.fillRect(x - 4, y + h, w + 8, 4);
}

interface FacadeStyle { bg: (g: Ctx) => void; zoc: string | null; shutter: string[] | null; frame: string; surround?: string; wall: string }
export const FACADES: Record<Facade, FacadeStyle> = {
  cal: { bg: (g) => { g.fillStyle = '#f5f2ea'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 900, 0.05, 4); }, zoc: '#9e978c', shutter: ['#2f5233', '#5b3a22', '#6b6f73'], frame: '#f2f2ee', wall: '#f3efe6' },
  ocre: { bg: (g) => { g.fillStyle = '#e4c591'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 900, 0.06, 4); }, zoc: '#8d7a62', shutter: ['#5b3a22', '#3a2a1c'], frame: '#f4eee0', surround: '#f2ead8', wall: '#e2c38e' },
  granito: { bg: (g) => stoneWall(g, 256, 256, [178, 170, 156]), zoc: null, shutter: ['#4b3322', '#2f2a26'], frame: '#d8d1c3', surround: '#cfc6b4', wall: '#b3ab9d' },
  ladrillo: {
    bg: (g) => {
      g.fillStyle = '#d8cbb5'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 8) for (let x = ((y / 8) % 2) * 10; x < 256; x += 20) { const v = rnd() * 30 - 15; g.fillStyle = `rgb(${165 + v},${88 + v * 0.6},${60 + v * 0.4})`; g.fillRect(x, y, 18, 6); }
      noise(g, 256, 256, 400, 0.08, 2);
    }, zoc: '#6f6a62', shutter: null, frame: '#cfd3d6', wall: '#b06244',
  },
};

/** Planta de piso: una ventana con contraventanas por tramo de 3,2 m × 3,1 m. */
export function facadeUpper(scene: Scene, f: Facade): DynamicTexture {
  const F = FACADES[f];
  return canvasTexture(scene, 'fac-' + f + '-up', 256, 256, (g) => {
    F.bg(g); windowDraw(g, 92, 52, 72, 126, { shutter: F.shutter?.[0], frame: F.frame, surround: F.surround });
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 248, 256, 8);
  });
}

/** Planta baja: puerta de madera y ventana con reja por tramo de 6,4 m. */
export function facadeGround(scene: Scene, f: Facade): DynamicTexture {
  const F = FACADES[f];
  return canvasTexture(scene, 'fac-' + f + '-gr', 512, 256, (g) => {
    F.bg(g); g.save(); g.translate(256, 0); F.bg(g); g.restore();
    if (F.zoc) { g.fillStyle = F.zoc; g.fillRect(0, 214, 512, 42); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 214, 512, 3); }
    g.fillStyle = F.surround ?? '#d9d2c4'; g.fillRect(84, 34, 92, 222);
    g.fillStyle = '#5a3a22'; g.fillRect(92, 42, 76, 214);
    g.fillStyle = '#4a2f1b'; g.fillRect(96, 50, 32, 90); g.fillRect(132, 50, 32, 90); g.fillRect(96, 148, 32, 100); g.fillRect(132, 148, 32, 100);
    g.fillStyle = '#c9a54a'; g.fillRect(150, 150, 6, 6);
    windowDraw(g, 330, 64, 92, 116, { reja: true, shutter: F.shutter?.[1 % F.shutter.length], frame: F.frame, surround: F.surround });
  });
}

export function roofTiles(scene: Scene): DynamicTexture {
  return canvasTexture(scene, 'tejas', 128, 128, (g) => {
    g.fillStyle = '#a8543a'; g.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 16) for (let y = 0; y < 128; y += 16) {
      const v = rnd() * 40 - 20; g.fillStyle = `rgb(${172 + v},${88 + v * 0.6},${60 + v * 0.4})`; g.fillRect(x + 1, y, 14, 15);
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y, 2, 16); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + 13, 16, 3);
      if (rnd() < 0.12) { g.fillStyle = 'rgba(60,70,40,.35)'; g.fillRect(x + 2, y + 2, 10, 10); }
    }
  });
}

export function asphalt(scene: Scene): DynamicTexture {
  return canvasTexture(scene, 'asfalto', 256, 256, (g) => {
    g.fillStyle = '#55565a'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 5000, 0.12, 2);
    for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(20,20,20,.25)'; g.lineWidth = 1; g.beginPath(); let x = rnd() * 256, y = rnd() * 256; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd() * 40 - 20; y += rnd() * 40 - 20; g.lineTo(x, y); } g.stroke(); }
  });
}
export function sidewalk(scene: Scene): DynamicTexture {
  return canvasTexture(scene, 'acera', 128, 128, (g) => {
    g.fillStyle = '#bab4a8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(70,65,55,.35)'; g.lineWidth = 2;
    for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
    noise(g, 128, 128, 800, 0.08, 2);
  });
}
export function cobbles(scene: Scene): DynamicTexture {
  return canvasTexture(scene, 'adoquin', 128, 128, (g) => {
    g.fillStyle = '#6e685f'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) for (let x = ((y / 16) % 2) * 8; x < 136; x += 16) { const v = rnd() * 40 - 20; g.fillStyle = `rgb(${150 + v},${144 + v},${134 + v})`; g.beginPath(); g.ellipse(x, y + 8, 7, 7, 0, 0, 7); g.fill(); }
  });
}
export function groundNoise(scene: Scene): DynamicTexture {
  return canvasTexture(scene, 'suelo', 256, 256, (g) => {
    g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3000; i++) { const k = rnd(); g.fillStyle = k < 0.4 ? 'rgba(70,70,70,.22)' : k < 0.75 ? 'rgba(120,130,90,.2)' : 'rgba(255,250,235,.25)'; g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 5, 2 + rnd() * 5); }
  });
}
