import * as THREE from 'three';
import type { WorkSummary } from '../../adapters/contracts';
import { EMBLEM, GENRE_COLOUR, GENRE_SHORT, seriesNumber } from '../book/series';
import { getStoreEdition } from '../../fixtures/storeCatalogue';

interface BookTextureSet {
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
  spine: THREE.CanvasTexture;
}

const workCache = new Map<string, BookTextureSet>();
const fillerSpineCache = new Map<string, THREE.CanvasTexture>();
let pagesCache: THREE.CanvasTexture | null = null;

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Subtle woven cloth/leather texture grain + soft spine curvature shading. */
function drawBindingTexture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  base: string,
  curved = false,
) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical + horizontal linen / morocco grain
  ctx.fillStyle = 'rgba(255, 245, 224, 0.032)';
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.055)';
  for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);

  if (curved) {
    // Cylindrical spine highlight & deep edge shadow so every volume feels genuinely rounded
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
    grad.addColorStop(0.16, 'rgba(255, 236, 200, 0.14)');
    grad.addColorStop(0.36, 'rgba(255, 242, 214, 0.06)');
    grad.addColorStop(0.74, 'rgba(0, 0, 0, 0.05)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.48)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}

/** Raised Victorian leather hub band with bright top bevel & crisp dark drop shadow. */
function drawRaisedHub(ctx: CanvasRenderingContext2D, w: number, y: number, foil: string) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(4, y + 6, w - 8, 5);
  ctx.fillStyle = 'rgba(255, 235, 200, 0.16)';
  ctx.fillRect(4, y - 4, w - 8, 4);
  ctx.fillStyle = 'rgba(20, 10, 6, 0.32)';
  ctx.fillRect(4, y, w - 8, 6);
  ctx.fillStyle = foil;
  ctx.fillRect(10, y - 8, w - 20, 2);
  ctx.fillRect(10, y + 11, w - 20, 2);
}

/** Draw ornate gilt diamond/rosette filigree medallion. */
function drawFiligreeMedallion(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, foil: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = foil;
  ctx.fillStyle = foil;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.72, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.72, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  for (const [dx, dy] of [[0, -r * 0.6], [0, r * 0.6], [-r * 0.44, 0], [r * 0.44, 0]] as [number, number][]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function makeCanvasTex(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** High-DPI realistic collector hardcover front, back, and raised-hub gilt spine textures. */
export function getWorkTextures(work: WorkSummary): BookTextureSet {
  const cached = workCache.get(work.id);
  if (cached) return cached;

  const edition = getStoreEdition(work.id);
  const cloth = edition?.cover.cloth ?? GENRE_COLOUR[work.genre];
  const foil = edition?.cover.foil ?? '#E2BA65';
  const labelBg = edition?.spineLabelBg ?? '#19110E';
  const cream = '#F4E8D0';
  const ink = '#1B1410';
  const num = seriesNumber(work.id);
  const genreName = GENRE_SHORT[work.genre].toUpperCase();

  // ---- 1. FRONT COVER (512 x 768) ----
  const fc = document.createElement('canvas');
  fc.width = 512;
  fc.height = 768;
  const f = fc.getContext('2d')!;
  drawBindingTexture(f, 512, 768, cloth, false);

  // Subtle book hinge crease on left edge
  const hinge = f.createLinearGradient(0, 0, 28, 0);
  hinge.addColorStop(0, 'rgba(0,0,0,0.4)');
  hinge.addColorStop(0.5, 'rgba(255,240,210,0.12)');
  hinge.addColorStop(1, 'rgba(0,0,0,0)');
  f.fillStyle = hinge;
  f.fillRect(0, 0, 28, 768);

  // Double gold-foil outer border + corner brackets
  f.strokeStyle = foil;
  f.lineWidth = 3;
  f.strokeRect(24, 24, 464, 720);
  f.lineWidth = 1.2;
  f.strokeRect(33, 33, 446, 702);

  // Header band metadata
  f.fillStyle = foil;
  f.font = '600 22px Georgia, serif';
  f.textAlign = 'left';
  f.fillText(`No. ${num}`, 52, 76);
  f.font = '600 17px system-ui, sans-serif';
  f.textAlign = 'right';
  f.fillText(genreName, 460, 74);

  // Cream collector title plaque
  f.fillStyle = cream;
  f.fillRect(46, 168, 420, 316);
  f.strokeStyle = foil;
  f.lineWidth = 2.5;
  f.strokeRect(46, 168, 420, 316);
  f.lineWidth = 1;
  f.strokeRect(54, 176, 404, 300);

  // Crisp serif title inside plaque
  f.fillStyle = ink;
  f.textAlign = 'center';
  const titleSize = work.title.length > 26 ? 34 : work.title.length > 16 ? 42 : 52;
  f.font = `700 ${titleSize}px Georgia, "Times New Roman", serif`;
  const lines = wrapLines(f, work.title, 360);
  const lh = titleSize * 1.18;
  const startY = 300 - ((lines.length - 1) * lh) / 2;
  lines.forEach((ln, i) => f.fillText(ln, 256, startY + i * lh));

  // Decorative gold divider + Author
  f.fillStyle = foil;
  f.fillRect(204, startY + lines.length * lh - 10, 104, 2);
  f.fillStyle = '#4A3A2E';
  f.font = 'italic 24px Georgia, serif';
  f.fillText(work.author, 256, startY + lines.length * lh + 32);

  // Emblem & Imprint
  const emblemPath = EMBLEM[work.id];
  if (emblemPath) {
    f.save();
    f.translate(226, 540);
    f.scale(2.5, 2.5);
    f.fillStyle = foil;
    f.fill(new Path2D(emblemPath));
    f.restore();
  }
  f.fillStyle = cream;
  f.font = '600 20px Georgia, serif';
  f.textAlign = 'center';
  f.fillText('QUILLWALK EDITION', 256, 686);

  // ---- 2. BACK COVER (512 x 768) ----
  const bc = document.createElement('canvas');
  bc.width = 512;
  bc.height = 768;
  const b = bc.getContext('2d')!;
  drawBindingTexture(b, 512, 768, cloth, false);
  b.strokeStyle = foil;
  b.lineWidth = 2;
  b.strokeRect(28, 28, 456, 712);
  b.fillStyle = cream;
  b.textAlign = 'center';
  b.font = 'italic 24px Georgia, serif';
  const blurbLines = wrapLines(b, work.blurb, 360);
  blurbLines.forEach((ln, i) => b.fillText(ln, 256, 300 + i * 36));
  b.fillStyle = foil;
  b.font = '600 18px system-ui, sans-serif';
  b.fillText(`FIRST PUBLISHED ${work.year} · LIVING NOVEL`, 256, 646);

  // ---- 3. ORNATE COLLECTOR SPINE (160 x 768) ----
  const sc = document.createElement('canvas');
  sc.width = 160;
  sc.height = 768;
  const s = sc.getContext('2d')!;
  drawBindingTexture(s, 160, 768, cloth, true);

  // Top & bottom woven silk head/tailbands
  s.fillStyle = foil;
  s.fillRect(0, 0, 160, 10);
  s.fillRect(0, 758, 160, 10);

  // Raised leather hubs at top & bottom compartments
  drawRaisedHub(s, 160, 96, foil);
  drawRaisedHub(s, 160, 628, foil);
  drawRaisedHub(s, 160, 692, foil);

  // Series medallion at top compartment
  s.fillStyle = foil;
  s.font = '700 24px Georgia, serif';
  s.textAlign = 'center';
  s.fillText(num, 80, 64);

  // Contrasting inlaid title plaque in central spine panel
  s.fillStyle = labelBg;
  s.fillRect(18, 126, 124, 476);
  s.strokeStyle = foil;
  s.lineWidth = 2.5;
  s.strokeRect(18, 126, 124, 476);
  s.lineWidth = 1;
  s.strokeRect(24, 132, 112, 464);

  // Crisp rotated vertical title + author inside inlaid leather label
  s.save();
  s.translate(80, 364);
  s.rotate(Math.PI / 2);
  s.fillStyle = cream;
  s.textAlign = 'center';
  s.textBaseline = 'middle';
  const shortTitle = work.title.replace(/^The Adventures of /, '').replace(/^The Wonderful /, '').replace(/^Alice's Adventures in /, 'Alice in ');
  const spSize = shortTitle.length > 22 ? 24 : shortTitle.length > 15 ? 28 : 34;
  s.font = `700 ${spSize}px Georgia, serif`;
  s.fillText(shortTitle, 0, -14);
  s.fillStyle = foil;
  s.font = 'italic 18px Georgia, serif';
  s.fillText(work.author.split(' ').at(-1) ?? work.author, 0, 22);
  s.restore();

  // Ornate bottom gilded medallion
  drawFiligreeMedallion(s, 80, 660, 17, foil);
  s.fillStyle = foil;
  s.font = '700 13px system-ui, sans-serif';
  s.textAlign = 'center';
  s.fillText('QUILLWALK', 80, 734);

  const set: BookTextureSet = {
    front: makeCanvasTex(fc),
    back: makeCanvasTex(bc),
    spine: makeCanvasTex(sc),
  };
  workCache.set(work.id, set);
  return set;
}

/** Rich antique collector filler spine textures — varied leather hubs, contrasting inlaid title bands & gilt tooling! */
const LABEL_TINTS = ['#5E1622', '#173629', '#162844', '#5A3A18', '#3B1E42', '#261812'];

export function getFillerSpineTexture(cloth: string, foil: string, variant: number): THREE.CanvasTexture {
  const key = `${cloth}-${foil}-${variant % 6}`;
  const hit = fillerSpineCache.get(key);
  if (hit) return hit;

  const sc = document.createElement('canvas');
  sc.width = 128;
  sc.height = 640;
  const s = sc.getContext('2d')!;
  drawBindingTexture(s, 128, 640, cloth, true);

  const v = variant % 6;
  const accentLabel = LABEL_TINTS[(variant * 2 + 1) % LABEL_TINTS.length]!;

  // Head/tail gilt trim
  s.fillStyle = foil;
  s.fillRect(0, 0, 128, 8);
  s.fillRect(0, 632, 128, 8);

  // Raised hubs
  const hubYs = v % 2 === 0 ? [92, 232, 428, 552] : [112, 300, 496];
  for (const hy of hubYs) drawRaisedHub(s, 128, hy, foil);

  // Contrasting inlaid leather spine label (realistic antique library richness!)
  if (v === 0 || v === 2 || v === 4) {
    s.fillStyle = accentLabel;
    s.fillRect(14, 118, 100, 96);
    s.strokeStyle = foil;
    s.lineWidth = 2;
    s.strokeRect(14, 118, 100, 96);
    // Decorative gold bars inside label (zero gibberish letters!)
    s.fillStyle = foil;
    s.fillRect(32, 152, 64, 5);
    s.fillRect(42, 166, 44, 3);
    s.fillRect(36, 178, 56, 3);
  } else {
    // Ornate full-height gilded frame
    s.strokeStyle = foil;
    s.lineWidth = 1.6;
    s.strokeRect(16, 126, 96, 360);
    drawFiligreeMedallion(s, 64, 210, 20, foil);
  }

  // Lower decorative filigree medallion
  drawFiligreeMedallion(s, 64, 486, 18, foil);

  const tex = makeCanvasTex(sc);
  fillerSpineCache.set(key, tex);
  return tex;
}

/** Warm cream deckle page-block texture with subtle gold-gilt top edge. */
export function getPagesTexture(): THREE.CanvasTexture {
  if (pagesCache) return pagesCache;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#EFE4CC';
  ctx.fillRect(0, 0, 128, 512);
  for (let x = 0; x < 128; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? 'rgba(92, 66, 38, 0.16)' : 'rgba(255, 252, 240, 0.35)';
    ctx.fillRect(x, 0, 1, 512);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(180, 140, 75, 0.25)');
  grad.addColorStop(0.08, 'rgba(0,0,0,0)');
  grad.addColorStop(0.92, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(60,40,20,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 512);
  pagesCache = makeCanvasTex(c);
  return pagesCache;
}
