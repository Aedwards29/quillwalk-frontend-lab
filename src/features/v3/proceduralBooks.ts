import * as THREE from 'three';
import type { WorkSummary } from '../../adapters/contracts';
import { GENRE_COLOUR, GENRE_SHORT, SPINE_TITLE, seriesNumber } from '../book/series';

export interface BookTexSet {
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
  spine: THREE.CanvasTexture;
  pages: THREE.CanvasTexture;
}

const texCache = new Map<string, BookTexSet>();
let sharedPagesTex: THREE.CanvasTexture | null = null;
const fillerSpineCache = new Map<string, THREE.CanvasTexture>();

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawClothGrain(ctx: CanvasRenderingContext2D, w: number, h: number, baseHex: string, seed = 1) {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);
  // Fine woven bookcloth cross-hatch
  ctx.fillStyle = 'rgba(255,248,232,0.035)';
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.045)';
  for (let x = 0; x < w; x += 3) ctx.fillRect(x, 0, 1, h);
  // Subtle organic cloth mottling (deterministic)
  let s = (seed * 9301 + 49297) % 233280;
  const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,244,220,0.025)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 5, 2 + rand() * 5);
  }
}

export function getPagesTexture(): THREE.CanvasTexture {
  if (sharedPagesTex) return sharedPagesTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#E8DBBE';
  ctx.fillRect(0, 0, 128, 512);
  // Fine vertical paper leaf striations
  for (let x = 0; x < 128; x += 2) {
    const shade = 0.05 + ((x * 37) % 10) * 0.012;
    ctx.fillStyle = `rgba(92,68,38,${shade})`;
    ctx.fillRect(x, 0, 1, 512);
  }
  // Soft inner edge shadow
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(30,20,10,0.22)');
  grad.addColorStop(0.14, 'rgba(30,20,10,0)');
  grad.addColorStop(0.86, 'rgba(30,20,10,0)');
  grad.addColorStop(1, 'rgba(30,20,10,0.24)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  sharedPagesTex = t;
  return t;
}

export function getWorkTextures(work: WorkSummary): BookTexSet {
  const cached = texCache.get(work.id);
  if (cached) return cached;

  const band = GENRE_COLOUR[work.genre] ?? '#6E1A2B';
  const foil = '#E3BE6A';
  const parchment = '#F4E8D0';
  const ink = '#120E0C';
  const num = seriesNumber(work.id);
  const genreLabel = GENRE_SHORT[work.genre] ?? 'Classic';
  const seed = work.id.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);

  // 1. FRONT COVER (512 x 768) — Quillwalk Library Clothbound Edition
  const fc = document.createElement('canvas');
  fc.width = 512;
  fc.height = 768;
  const fg = fc.getContext('2d')!;
  drawClothGrain(fg, 512, 768, band, seed);

  // Subtle spine hinge crease on left
  const hinge = fg.createLinearGradient(0, 0, 34, 0);
  hinge.addColorStop(0, 'rgba(0,0,0,0.34)');
  hinge.addColorStop(0.55, 'rgba(0,0,0,0.08)');
  hinge.addColorStop(0.7, 'rgba(255,255,255,0.07)');
  hinge.addColorStop(1, 'rgba(0,0,0,0)');
  fg.fillStyle = hinge;
  fg.fillRect(0, 0, 34, 768);

  // Debossed antique-gold outer frame
  fg.strokeStyle = 'rgba(227,190,106,0.45)';
  fg.lineWidth = 2;
  fg.strokeRect(24, 24, 464, 720);

  // Top header metadata
  fg.fillStyle = parchment;
  fg.font = '700 22px "Schibsted Grotesk", system-ui, sans-serif';
  fg.fillText(`No. ${num}`, 48, 72);
  fg.fillStyle = foil;
  fg.font = '600 18px "Schibsted Grotesk", system-ui, sans-serif';
  fg.fillText(genreLabel.toUpperCase(), 48, 178);

  // Center parchment jacket band
  fg.fillStyle = parchment;
  fg.fillRect(0, 214, 512, 316);
  fg.fillStyle = band;
  fg.fillRect(0, 226, 512, 3);
  fg.fillRect(0, 515, 512, 3);

  // Crisp title & author inside band
  fg.fillStyle = ink;
  const titleSize = work.title.length > 26 ? 38 : work.title.length > 16 ? 44 : 54;
  fg.font = `400 ${titleSize}px "Young Serif", Georgia, serif`;
  const titleLines = wrapLines(fg, work.title, 412).slice(0, 3);
  const blockH = titleLines.length * (titleSize * 1.12);
  const startY = 342 - blockH / 2 + titleSize * 0.4;
  titleLines.forEach((l, i) => fg.fillText(l, 48, startY + i * (titleSize * 1.12)));

  fg.fillStyle = '#4B3A2C';
  fg.font = '600 23px "Schibsted Grotesk", system-ui, sans-serif';
  fg.fillText(work.author, 48, 476);

  // Bottom decorative medallion + imprint
  fg.strokeStyle = foil;
  fg.lineWidth = 2;
  fg.beginPath();
  fg.moveTo(48, 636);
  fg.lineTo(132, 636);
  fg.stroke();
  fg.fillStyle = foil;
  fg.beginPath();
  fg.moveTo(156, 626);
  fg.lineTo(166, 636);
  fg.lineTo(156, 646);
  fg.lineTo(146, 636);
  fg.closePath();
  fg.fill();

  fg.fillStyle = parchment;
  fg.font = '400 26px "Young Serif", Georgia, serif';
  fg.textAlign = 'right';
  fg.fillText('Quillwalk', 464, 646);
  fg.fillStyle = 'rgba(244,232,208,0.68)';
  fg.font = '500 15px "Schibsted Grotesk", system-ui, sans-serif';
  fg.fillText(`LIVING EDITION · ${work.year}`, 464, 678);

  const front = new THREE.CanvasTexture(fc);
  front.colorSpace = THREE.SRGBColorSpace;
  front.anisotropy = 8;

  // 2. SPINE (128 x 768) — Raised leather ribs + crisp real title
  const sc = document.createElement('canvas');
  sc.width = 128;
  sc.height = 768;
  const sg = sc.getContext('2d')!;
  drawClothGrain(sg, 128, 768, band, seed + 7);
  // Cylindrical shading across spine width
  const sGrad = sg.createLinearGradient(0, 0, 128, 0);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.42)');
  sGrad.addColorStop(0.22, 'rgba(255,244,220,0.08)');
  sGrad.addColorStop(0.5, 'rgba(255,244,220,0.03)');
  sGrad.addColorStop(0.82, 'rgba(0,0,0,0.16)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0.46)');
  sg.fillStyle = sGrad;
  sg.fillRect(0, 0, 128, 768);

  // Raised gilded horizontal bands
  sg.fillStyle = foil;
  for (const y of [44, 58, 126, 636, 704, 718]) {
    sg.fillRect(10, y, 108, 4);
  }
  // Volume number at head
  sg.fillStyle = parchment;
  sg.textAlign = 'center';
  sg.textBaseline = 'middle';
  sg.font = '700 22px "Schibsted Grotesk", system-ui, sans-serif';
  sg.fillText(num, 64, 92);

  // Vertical title down spine
  const shortTitle = SPINE_TITLE[work.id] ?? work.title;
  sg.save();
  sg.translate(64, 382);
  sg.rotate(Math.PI / 2);
  sg.fillStyle = parchment;
  let spSize = 42;
  sg.font = `400 ${spSize}px "Young Serif", Georgia, serif`;
  while (sg.measureText(shortTitle).width > 450 && spSize > 22) {
    spSize -= 2;
    sg.font = `400 ${spSize}px "Young Serif", Georgia, serif`;
  }
  sg.fillText(shortTitle, 0, 0);
  sg.restore();

  // Bottom diamond colophon
  sg.fillStyle = foil;
  sg.beginPath();
  sg.moveTo(64, 658);
  sg.lineTo(74, 670);
  sg.lineTo(64, 682);
  sg.lineTo(54, 670);
  sg.closePath();
  sg.fill();

  const spine = new THREE.CanvasTexture(sc);
  spine.colorSpace = THREE.SRGBColorSpace;
  spine.anisotropy = 8;

  // 3. BACK COVER (512 x 768)
  const bc = document.createElement('canvas');
  bc.width = 512;
  bc.height = 768;
  const bg = bc.getContext('2d')!;
  drawClothGrain(bg, 512, 768, band, seed + 19);
  bg.strokeStyle = 'rgba(227,190,106,0.38)';
  bg.lineWidth = 2;
  bg.strokeRect(24, 24, 464, 720);

  bg.fillStyle = foil;
  bg.font = '600 17px "Schibsted Grotesk", system-ui, sans-serif';
  bg.textAlign = 'center';
  bg.fillText(`QUILLWALK LIBRARY · NO. ${num}`, 256, 128);

  bg.fillStyle = parchment;
  bg.font = '400 24px Georgia, serif';
  const blurbLines = wrapLines(bg, work.blurb, 360);
  blurbLines.forEach((l, i) => bg.fillText(l, 256, 260 + i * 38));

  bg.fillStyle = 'rgba(244,232,208,0.65)';
  bg.font = '500 16px "Schibsted Grotesk", system-ui, sans-serif';
  bg.fillText(`After ${work.author} (${work.year})`, 256, 620);
  bg.fillText('A living novel edition', 256, 652);

  const back = new THREE.CanvasTexture(bc);
  back.colorSpace = THREE.SRGBColorSpace;
  back.anisotropy = 8;

  const set: BookTexSet = { front, back, spine, pages: getPagesTexture() };
  texCache.set(work.id, set);
  return set;
}

/** Clean antique clothbound filler spine (ONLY raised bands & geometric diamonds — strictly zero text!). */
export function getFillerSpineTexture(clothHex: string, foilHex: string, variant: number): THREE.CanvasTexture {
  const key = `${clothHex}:${foilHex}:${variant}`;
  const hit = fillerSpineCache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 512;
  const g = c.getContext('2d')!;
  drawClothGrain(g, 96, 512, clothHex, variant * 13 + 3);

  const grad = g.createLinearGradient(0, 0, 96, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0.45)');
  grad.addColorStop(0.25, 'rgba(255,244,220,0.07)');
  grad.addColorStop(0.75, 'rgba(0,0,0,0.14)');
  grad.addColorStop(1, 'rgba(0,0,0,0.48)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 512);

  g.fillStyle = foilHex;
  const bands = variant % 2 === 0 ? [48, 60, 148, 364, 452, 464] : [36, 128, 252, 384, 474];
  for (const y of bands) g.fillRect(10, y, 76, 3);

  // Subtle decorative blind-tooled lozenge in center (no letters!)
  g.strokeStyle = foilHex;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(48, 224);
  g.lineTo(64, 256);
  g.lineTo(48, 288);
  g.lineTo(32, 256);
  g.closePath();
  g.stroke();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  fillerSpineCache.set(key, t);
  return t;
}
