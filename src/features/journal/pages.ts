/**
 * The journal's pages, drawn on canvases at runtime (no image assets): a leather cover with a gold quill,
 * marbled endpapers, and parchment pages written in the room's display face. Content comes from the
 * reader's saved stories plus the clearly marked sample playthroughs and moments (mock data).
 */
import * as THREE from 'three';
import type { BookFaces } from './flipbook/flipbook';
import { msg, translate } from '../../i18n';
import { splitWords } from '../reader/paginate';

export interface JournalContent {
  readerName: string;
  saved: { title: string; as: string; lastRead: string }[];
  playthroughs: { title: string; as: string; ending: string }[];
  moments: { title: string; detail: string; workTitle: string }[];
}

const W = 768, H = 1086;
const DISPLAY = '"Young Serif", Georgia, serif';
const BODY = 'Georgia, "Times New Roman", serif';
const INK = '#3a2617', INK_SOFT = 'rgba(58,38,23,0.72)', GOLD = '#c9a24a', RED = '#7a2a1c';

/** Small seeded random so the paper grain is the same every time. */
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  return [c, c.getContext('2d')!];
}

function parchment(g: CanvasRenderingContext2D, seed: number, side: 'left' | 'right') {
  const grad = g.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, H * 0.75);
  grad.addColorStop(0, '#f3e6c8'); grad.addColorStop(1, '#ddc79a');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const r = rng(seed);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(120,85,40,${r() * 0.05})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
  // Foxing near the edges, and the gutter's shade.
  for (let i = 0; i < 14; i++) {
    const x = r() < 0.5 ? r() * 90 : W - r() * 90; const y = r() * H; const rad = 10 + r() * 40;
    const f = g.createRadialGradient(x, y, 0, x, y, rad); f.addColorStop(0, 'rgba(150,100,45,0.10)'); f.addColorStop(1, 'rgba(150,100,45,0)');
    g.fillStyle = f; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const gx = side === 'right' ? 0 : W;
  const gut = g.createLinearGradient(gx, 0, side === 'right' ? 70 : W - 70, 0);
  gut.addColorStop(0, 'rgba(90,60,25,0.22)'); gut.addColorStop(1, 'rgba(90,60,25,0)');
  g.fillStyle = gut; g.fillRect(0, 0, W, H);
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 3): number {
  // The language's own word breaks (Japanese has no spaces), each piece keeping its trailing space.
  const words = splitWords(text); let line = ''; let lines = 0;
  for (const [i, w] of words.entries()) {
    const t = line + w;
    if (g.measureText(t.trimEnd()).width > maxW && line) {
      g.fillText(line.trimEnd(), x, y); y += lh; line = w; lines++;
      if (lines >= maxLines - 1) { const rest = words.slice(i).join('').trim(); line = [...rest].length > 60 ? `${[...rest].slice(0, 57).join('')}…` : rest; break; }
    } else line = t;
  }
  line = line.trimEnd();
  if (line) { g.fillText(line, x, y); y += lh; }
  return y;
}

function heading(g: CanvasRenderingContext2D, text: string, note?: string): number {
  g.fillStyle = INK; g.textAlign = 'center'; g.font = `600 52px ${DISPLAY}`;
  g.fillText(text, W / 2, 150);
  g.strokeStyle = GOLD; g.lineWidth = 2;
  g.beginPath(); g.moveTo(W / 2 - 120, 178); g.lineTo(W / 2 + 120, 178); g.stroke();
  g.beginPath(); g.arc(W / 2, 178, 5, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill();
  let y = 225;
  if (note) { g.fillStyle = INK_SOFT; g.font = `italic 24px ${BODY}`; y = wrap(g, note, W / 2, y, W - 200, 32, 2) + 10; }
  g.textAlign = 'left';
  return y + 20;
}

function folio(g: CanvasRenderingContext2D, n: number) {
  g.fillStyle = INK_SOFT; g.font = `22px ${DISPLAY}`; g.textAlign = 'center'; g.fillText(`~ ${n} ~`, W / 2, H - 70); g.textAlign = 'left';
}

function entries<T>(g: CanvasRenderingContext2D, y: number, items: T[], draw: (it: T, y: number) => number, empty: string): void {
  if (!items.length) { g.fillStyle = INK_SOFT; g.font = `italic 28px ${BODY}`; wrap(g, empty, 110, y + 20, W - 220, 38, 4); return; }
  for (const it of items.slice(0, 4)) { y = draw(it, y); if (y > H - 170) break; }
}

function quill(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string) {
  g.save(); g.translate(cx, cy); g.rotate(-0.6); g.scale(s, s);
  g.fillStyle = color; g.beginPath();
  g.moveTo(0, -120); g.bezierCurveTo(46, -80, 40, 30, 6, 110); g.lineTo(-2, 110); g.bezierCurveTo(-34, 20, -40, -70, 0, -120); g.fill();
  g.strokeStyle = 'rgba(40,20,10,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -110); g.lineTo(2, 130); g.stroke();
  g.restore();
}

function leather(seed: number, outside: boolean): HTMLCanvasElement {
  const [c, g] = canvas();
  const grad = g.createRadialGradient(W * 0.45, H * 0.4, 60, W / 2, H / 2, H * 0.8);
  grad.addColorStop(0, '#6b2a1c'); grad.addColorStop(1, '#3a140d');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const r = rng(seed);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,220,190'},${r() * 0.06})`; g.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 2.5); }
  if (outside) {
    g.strokeStyle = GOLD; g.lineWidth = 4; g.strokeRect(44, 44, W - 88, H - 88);
    g.lineWidth = 1.5; g.strokeRect(58, 58, W - 116, H - 116);
    for (const [x, y] of [[58, 58], [W - 58, 58], [58, H - 58], [W - 58, H - 58]] as const) { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill(); }
  }
  return c;
}

function marbled(seed: number): HTMLCanvasElement {
  const [c, g] = canvas();
  g.fillStyle = '#2d3b33'; g.fillRect(0, 0, W, H);
  const r = rng(seed);
  for (let i = 0; i < 90; i++) {
    const x = r() * W, y = r() * H, rad = 20 + r() * 90;
    const f = g.createRadialGradient(x, y, 0, x, y, rad);
    const col = ['201,162,74', '120,40,30', '230,214,180', '40,70,60'][Math.floor(r() * 4)];
    f.addColorStop(0, `rgba(${col},0.35)`); f.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rad * 1.6, rad * 0.5, r() * Math.PI, 0, Math.PI * 2); g.fill();
  }
  return c;
}

export async function drawJournal(content: JournalContent): Promise<BookFaces> {
  try { await document.fonts.load(`600 52px ${DISPLAY}`); } catch { /* the serif fallback is fine */ }
  const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  // Cover.
  const cover = leather(11, true); {
    const g = cover.getContext('2d')!;
    g.textAlign = 'center'; g.fillStyle = GOLD;
    g.font = `600 30px ${DISPLAY}`; g.fillText('THE', W / 2, 330);
    g.font = `600 84px ${DISPLAY}`; g.fillText(translate('Journal'), W / 2, 420);
    g.font = `italic 30px ${DISPLAY}`; g.fillText(`of ${content.readerName}`, W / 2, 480);
    quill(g, W / 2, 690, 1.3, GOLD);
  }
  const back = leather(12, true); { const g = back.getContext('2d')!; quill(g, W / 2, H / 2, 0.7, 'rgba(201,162,74,0.7)'); }

  // Title page.
  const [title, tg] = canvas(); parchment(tg, 1, 'right'); {
    tg.textAlign = 'center'; tg.fillStyle = INK; tg.font = `italic 30px ${DISPLAY}`; tg.fillText(translate('This journal belongs to'), W / 2, 360);
    tg.font = `600 64px ${DISPLAY}`; tg.fillText(content.readerName, W / 2, 450);
    tg.strokeStyle = GOLD; tg.lineWidth = 2; tg.beginPath(); tg.moveTo(W / 2 - 160, 485); tg.lineTo(W / 2 + 160, 485); tg.stroke();
    tg.fillStyle = INK_SOFT; tg.font = `italic 26px ${BODY}`;
    wrap(tg, translate('Every story you begin, every ending you reach and every moment that mattered is written here.'), W / 2, 560, W - 220, 36, 4);
    quill(tg, W / 2, 820, 0.55, 'rgba(122,42,28,0.8)');
  }

  // Saved stories.
  const [saved, sg] = canvas(); parchment(sg, 2, 'left');
  entries(sg, heading(sg, translate('Saved stories')), content.saved, (s, y) => {
    sg.fillStyle = INK; sg.font = `600 32px ${DISPLAY}`; y = wrap(sg, s.title, 100, y + 10, W - 200, 40, 2);
    sg.fillStyle = INK_SOFT; sg.font = `24px ${BODY}`; sg.fillText(translate('as {name} · last read {date}', { name: s.as, date: s.lastRead }), 100, y + 2);
    sg.strokeStyle = 'rgba(58,38,23,0.18)'; sg.beginPath(); sg.moveTo(100, y + 28); sg.lineTo(W - 100, y + 28); sg.stroke();
    return y + 70;
  }, translate('Stories you begin are saved here automatically, open at your page.'));
  folio(sg, 1);

  // Finished playthroughs.
  const [play, pg] = canvas(); parchment(pg, 3, 'right');
  entries(pg, heading(pg, translate('Finished playthroughs'), translate('Examples until your own endings are recorded.')), content.playthroughs, (p, y) => {
    pg.fillStyle = INK; pg.font = `600 32px ${DISPLAY}`; y = wrap(pg, p.title, 100, y + 10, W - 200, 40, 2);
    pg.fillStyle = INK_SOFT; pg.font = `24px ${BODY}`; pg.fillText(translate('as {name}', { name: p.as }), 100, y + 2);
    pg.fillStyle = RED; pg.font = `italic 26px ${BODY}`; y = wrap(pg, p.ending, 100, y + 40, W - 200, 34, 2);
    return y + 50;
  }, translate('Your endings will be written here.'));
  folio(pg, 2);

  // Moments that mattered.
  const [mom, mg] = canvas(); parchment(mg, 4, 'left');
  entries(mg, heading(mg, translate('Moments that mattered'), translate('Examples. Your major choices and feats are written here until trophies arrive on the mantel.')), content.moments, (m, y) => {
    mg.fillStyle = GOLD; mg.beginPath(); mg.arc(108, y + 2, 7, 0, Math.PI * 2); mg.fill();
    mg.fillStyle = INK; mg.font = `600 30px ${DISPLAY}`; y = wrap(mg, m.title, 130, y + 12, W - 230, 38, 2);
    mg.fillStyle = INK_SOFT; mg.font = `24px ${BODY}`; y = wrap(mg, `${m.detail} (${m.workTitle})`, 130, y + 2, W - 230, 32, 3);
    return y + 34;
  }, translate('Your first great moment is still ahead.'));
  folio(mg, 3);

  // Trophies to come.
  const [tro, trg] = canvas(); parchment(trg, 5, 'right');
  heading(trg, translate('Trophies'));
  trg.textAlign = 'center'; trg.fillStyle = INK_SOFT; trg.font = `italic 28px ${BODY}`;
  wrap(trg, translate('Coming soon. When trophies arrive they will stand on the mantelpiece, and this page will keep the record of how you earned them.'), W / 2, 320, W - 220, 40, 5);
  trg.strokeStyle = 'rgba(201,162,74,0.7)'; trg.lineWidth = 3;
  trg.beginPath(); trg.moveTo(W / 2 - 60, 600); trg.quadraticCurveTo(W / 2 - 70, 700, W / 2, 720); trg.quadraticCurveTo(W / 2 + 70, 700, W / 2 + 60, 600); trg.closePath(); trg.stroke();
  trg.beginPath(); trg.moveTo(W / 2, 720); trg.lineTo(W / 2, 780); trg.moveTo(W / 2 - 50, 790); trg.lineTo(W / 2 + 50, 790); trg.stroke();
  folio(trg, 4);

  // A ruled page for what comes next.
  const [next, ng] = canvas(); parchment(ng, 6, 'left');
  ng.fillStyle = INK_SOFT; ng.font = `italic 30px ${DISPLAY}`; ng.textAlign = 'center'; ng.fillText(translate('Your next entry…'), W / 2, 160); ng.textAlign = 'left';
  ng.strokeStyle = 'rgba(90,110,140,0.25)'; ng.lineWidth = 1.5;
  for (let y = 230; y < H - 120; y += 46) { ng.beginPath(); ng.moveTo(90, y); ng.lineTo(W - 90, y); ng.stroke(); }
  folio(ng, 5);

  const edge = document.createElement('canvas'); edge.width = 64; edge.height = 64;
  { const g = edge.getContext('2d')!; g.fillStyle = '#4a1a10'; g.fillRect(0, 0, 64, 64); g.fillStyle = GOLD; g.fillRect(0, 28, 64, 8); }
  const spine = leather(13, false); {
    const g = spine.getContext('2d')!; g.fillStyle = GOLD;
    for (const y of [120, 160, H - 160, H - 120]) g.fillRect(0, y, W, 6);
  }

  return {
    faces: [cover, marbled(21), title, saved, play, mom, tro, next, marbled(22), back].map(tex),
    coverEdge: tex(edge), spine: tex(spine),
  };
}

/** Spreads after opening: what each shows, for the screen-reader text and the page buttons. */
export const SPREADS = [
  msg('The cover'),
  msg('Title page'),
  msg('Saved stories and finished playthroughs'),
  msg('Moments that mattered and trophies'),
  msg('Your next entry'),
  msg('The back cover'),
];
