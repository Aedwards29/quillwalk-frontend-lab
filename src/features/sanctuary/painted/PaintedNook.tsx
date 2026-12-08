import { useEffect, useRef, useState } from 'react';
import { useEnvironment, type TimeOfDay, type Weather } from '../../../state/environment';
import { useNook } from '../../../state/nook';
import type { HotspotId } from '../rooms';
import { nookArtFor } from './art';
import { ART, HOTSPOT_RECTS, spineAt, touchAt, viewFor, type Rect } from './regions';
import { FIRE_CLIP, FIRE_HUE, windowClip } from './media';
import { FRAG, VERT } from './shader';
import { isSoftwareRenderer } from '../webgl';

const SKY: Record<TimeOfDay, { tint: [number, number, number]; night: number; light: number }> = {
  morning: { tint: [0.86, 0.98, 1.12], night: 0, light: 1 },
  afternoon: { tint: [1.02, 1.04, 1.08], night: 0, light: 1.1 },
  sunset: { tint: [1, 1, 1], night: 0, light: 0.8 },
  night: { tint: [0.22, 0.27, 0.46], night: 1, light: 0.15 },
};
const CLOUD: Record<Weather, number> = { clear: 0, cloudy: 0.7, rain: 0.85, snow: 0.6, storm: 1 };

/**
 * Arriving from the entrance: the doorway has already dissolved into this exact view, so carry on the
 * same move. Walk towards the desk, stop, then sit: the eye dips as you settle and you lean back into
 * the chair's view. One continuous curve, no cut. `a` runs 0..1 over ARRIVAL_S.
 */
const ARRIVAL_S = 2.6;
function arrival(a: number): { dolly: number; eye: number; smear: number } {
  const c = (v: number) => Math.max(0, Math.min(1, v));
  const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const f = ease(c(a / 0.6));                 // walking in
  const sit = ease(c((a - 0.6) / 0.4));       // stopping and sitting
  return { dolly: 0.24 * f * (1 - sit), eye: 0.3 * Math.sin(Math.PI * sit) * (a < 1 ? 1 : 0), smear: 0.35 * f * (1 - sit) };
}

/** Fetches an image while reporting how much has arrived (0..1), then decodes it. */
async function loadWithProgress(src: string, onProgress: (f: number) => void): Promise<HTMLImageElement> {
  try {
    const res = await fetch(src);
    const total = Number(res.headers.get('content-length')) || 0;
    if (!res.body || !total) { onProgress(1); return loadImage(src); }
    const reader = res.body.getReader();
    const parts: Uint8Array[] = []; let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value); got += value.length; onProgress(Math.min(1, got / total));
    }
    const url = URL.createObjectURL(new Blob(parts as BlobPart[], { type: res.headers.get('content-type') ?? 'image/webp' }));
    try { return await loadImage(url); } finally { URL.revokeObjectURL(url); }
  } catch {
    return loadImage(src);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * The illustrated room, brought to life: the owner's master painting drawn through a small WebGL
 * shader (no 3D engine). Drag, swipe or use the arrow keys to look around; near things move more
 * than far ones. Fire, window, globe, curtains and lamps are animated in the painting itself.
 * Falls back to the plain painting underneath if WebGL can't start.
 */
export default function PaintedNook({ reduced, onOpen, onJournal, onGiveUp }: { reduced: boolean; onOpen: (id: Exclude<HotspotId, 'settings' | 'journal'>) => void; onJournal: () => void; onGiveUp: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;
  const onJournalRef = useRef(onJournal);
  onJournalRef.current = onJournal;
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  // A slow or failed load says so and offers a way out, instead of leaving you staring at it.
  const [stuck, setStuck] = useState<false | 'slow' | 'failed'>(false);
  const [attempt, setAttempt] = useState(0);
  // Tilt to look: iPhones ask permission once, from a tap; other phones just start.
  const [tiltAsk, setTiltAsk] = useState(false);
  const tiltOn = useRef<(() => void) | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let artW: number = ART.w;
    const gl = el.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
    if (!gl) return;
    let disposed = false;
    let raf = 0;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = {
      center: u('uCenter'), size: u('uSize'), look: u('uLook'), time: u('uTime'), lamp: u('uLamp'), curtain: u('uCurtain'),
      spin: u('uSpin'), cloud: u('uCloud'), rain: u('uRain'), snow: u('uSnow'), flash: u('uFlash'), night: u('uNight'),
      skyTint: u('uSkyTint'), skyLight: u('uSkyLight'), hover: u('uHover'), hoverOn: u('uHoverOn'),
      winVidOn: u('uWinVidOn'), fireVidOn: u('uFireVidOn'), winVidAspect: u('uWinVidAspect'), fireVidAspect: u('uFireVidAspect'),
      fireHue: u('uFireHue'), sharp: u('uSharp'), dolly: u('uDolly'), reveal: u('uReveal'), smear: u('uSmear'), spine: u('uSpine'), pull: u('uPull'), flip: u('uFlip'), quill: u('uQuill'), steam: u('uSteam'),
    };
    gl.uniform1i(u('uArt'), 0);
    gl.uniform1i(u('uMaps'), 1);
    gl.uniform1i(u('uWinVid'), 2);
    gl.uniform1i(u('uFireVid'), 3);
    gl.uniform1i(u('uBack'), 4);
    gl.uniform1i(u('uObj'), 5);

    const texture = (unit: number, img: TexImageSource) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    // Placeholders so the video samplers are always complete.
    const blank = document.createElement('canvas'); blank.width = blank.height = 2;
    texture(2, blank); texture(3, blank); texture(4, blank); texture(5, blank);

    // Window and fire clips: muted, looping, inline; uploaded to the GPU each frame they play.
    type Clip = { el: HTMLVideoElement; src: string | null; ready: boolean };
    const makeClip = (): Clip => {
      const el = document.createElement('video');
      el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'auto'; el.crossOrigin = 'anonymous';
      el.setAttribute('aria-hidden', 'true');
      return { el, src: null, ready: false };
    };
    const winClip = makeClip(); const fireClip = makeClip();
    const setClip = (c: Clip, src: string | null) => {
      if (c.src === src) return;
      c.src = src; c.ready = false;
      if (!src) { c.el.removeAttribute('src'); c.el.load(); return; }
      c.el.src = src;
      c.el.oncanplay = () => { c.ready = true; void c.el.play().catch(() => {}); kick(); };
    };
    const uploadClip = (c: Clip, unit: number) => {
      if (!c.ready || c.el.readyState < 2) return false;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c.el);
      return true;
    };

    // Spines pulled out by a finger or the mouse, each easing in and out on its own.
    const pulls: { r: Rect; a: number; t: number }[] = [];
    let flip = 0; let flipTarget = 0; let quill = 0; let quillV = 0;
    // Arrival: walk in through the doorway and let the painting appear in strokes.
    let arrive = 0; let arriving = false;

    // Look state: target from input, shown eases towards it.
    const look = { x: 0, y: 0, tx: 0, ty: 0 };
    // Leaning in: scroll or pinch to come a little closer; hovering a place in the menu turns you towards it.
    const lean = { x: 0, y: 0, z: 0, zoom: 1, tzoom: 1 };
    let explored = false;
    const explore = () => { if (!explored) { explored = true; window.dispatchEvent(new Event('qw:explored')); } };
    const cam = { cx: 0.5, cy: 0.5, w: 1, h: 1, ready: false };
    const anim = { curtain: useEnvironment.getState().curtains === 'closed' ? 1 : 0, lamp: useEnvironment.getState().lampLevel, spin: 0, boost: 0, flash: 0, nextFlash: 4, hover: 0 };
    let hoverRect: Rect = [0, 0, 0, 0];
    let last = performance.now();
    let clock = 0;
    // Without a graphics card the painting still answers every change, but doesn't animate on its own.
    const software = isSoftwareRenderer();
    if (reduced || software) arrive = 1;
    const live = () => useEnvironment.getState().animateAtmosphere && !reduced && !software;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(el.clientWidth * dpr); const h = Math.round(el.clientHeight * dpr);
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; gl.viewport(0, 0, w, h); }
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed) return;
      const dt = Math.min((now - last) / 1000, 0.1); last = now;
      const env = useEnvironment.getState();
      const nook = useNook.getState();
      const moving = live();
      if (moving) clock += dt;
      const ease = reduced ? 1 : 1 - Math.exp(-dt * 6);

      look.x += (look.tx - look.x) * ease; look.y += (look.ty - look.y) * ease;
      const focus = nook.view.kind === 'focus' && nook.view.hotspot !== 'settings' ? HOTSPOT_RECTS[nook.view.hotspot] : null;
      const wide = el.clientWidth >= 640;
      const toward = !focus && !drag && nook.view.kind === 'seated' && nook.hovered && nook.hovered !== 'settings' ? HOTSPOT_RECTS[nook.hovered] : null;
      const le = reduced ? 1 : 1 - Math.exp(-dt * 2.5);
      lean.x += ((toward ? Math.max(-1, Math.min(1, ((toward[0] + toward[2]) / ART.w - 1) * 1.6)) - look.x : 0) * 0.45 - lean.x) * le;
      lean.y += ((toward ? Math.max(-1, Math.min(1, ((toward[1] + toward[3]) / ART.h - 1) * 1.6)) - look.y : 0) * 0.45 - lean.y) * le;
      lean.z += ((toward ? 1 : 0) - lean.z) * le;
      lean.zoom += (lean.tzoom - lean.zoom) * ease;
      const seen = { x: Math.max(-1, Math.min(1, look.x + lean.x)), y: Math.max(-1, Math.min(1, look.y + lean.y)) };
      const zoom = focus ? (wide ? 1.6 : 1.15) : lean.zoom * (1 + 0.06 * lean.z);
      const v = viewFor(el.clientWidth / Math.max(1, el.clientHeight), focus ? { x: 0, y: 0 } : seen, zoom, focus, focus && wide ? 0.22 : 0);
      if (!cam.ready) { Object.assign(cam, v, { ready: true }); }
      const ke = reduced ? 1 : 1 - Math.exp(-dt * 3.2);
      cam.cx += (v.cx - cam.cx) * ke; cam.cy += (v.cy - cam.cy) * ke; cam.w += (v.w - cam.w) * ke; cam.h += (v.h - cam.h) * ke;
      // Exposed for tests and tooling: the view has come to rest (no glide to or from a place).
      el.dataset.settled = String(!focus && Math.abs(v.cx - cam.cx) < 0.002 && Math.abs(v.cy - cam.cy) < 0.002 && Math.abs(v.w - cam.w) < 0.002);

      const curtainTarget = env.curtains === 'closed' ? 1 : 0;
      anim.curtain += (curtainTarget - anim.curtain) * (reduced ? 1 : 1 - Math.exp(-dt * 1.6));
      anim.lamp += (env.lampLevel - anim.lamp) * (reduced ? 1 : 1 - Math.exp(-dt * 3));
      anim.boost *= Math.exp(-dt * 0.9);
      anim.spin += reduced ? 0 : dt * ((moving ? 0.5 : 0) + anim.boost);
      // Lightning only in a storm, only when allowed, never with reduced motion.
      if (moving && env.weather === 'storm' && env.lightning) {
        anim.nextFlash -= dt;
        if (anim.nextFlash <= 0) { anim.flash = 1; anim.nextFlash = 5 + Math.random() * 9; window.dispatchEvent(new Event('qw:lightning')); }
      }
      anim.flash *= Math.exp(-dt * 7);
      const hovered = nook.hovered && nook.hovered !== 'settings' ? HOTSPOT_RECTS[nook.hovered] : null;
      if (hovered) hoverRect = hovered;
      anim.hover += ((hovered ? 1 : 0) - anim.hover) * (reduced ? 1 : 1 - Math.exp(-dt * 8));

      setClip(winClip, moving ? windowClip(env.time, env.weather) : null);
      setClip(fireClip, moving ? FIRE_CLIP : null);
      const winOn = uploadClip(winClip, 2);
      const fireOn = uploadClip(fireClip, 3);

      const pe = reduced ? 1 : 1 - Math.exp(-dt * 9);
      for (const sp of pulls) sp.a += (sp.t - sp.a) * pe;
      for (let i = pulls.length - 1; i >= 0; i--) { const sp = pulls[i]!; if (sp.t === 0 && sp.a < 0.01) pulls.splice(i, 1); }
      flip += (flipTarget - flip) * (reduced ? 1 : 1 - Math.exp(-dt * 5));
      if (Math.abs(flipTarget - flip) < 0.002) { flip = flipTarget = flipTarget % (Math.PI * 2); }
      quillV += (-quill * 60 - quillV * 4) * dt; quill += quillV * dt;
      if (Math.abs(quill) < 0.0005 && Math.abs(quillV) < 0.001) { quill = 0; quillV = 0; }

      if (arriving) { arrive = Math.min(1, arrive + dt / ARRIVAL_S); if (arrive >= 1) arriving = false; }
      const walk = arrival(arrive);
      const camSpeed = Math.min(1, (Math.abs(v.cx - cam.cx) + Math.abs(v.w - cam.w)) * 8);

      const sky = SKY[env.time];
      gl.uniform1f(U.dolly, walk.dolly);
      gl.uniform1f(U.reveal, 1);
      gl.uniform1f(U.smear, reduced ? 0 : Math.max(camSpeed, walk.smear));
      gl.uniform2f(U.center, cam.cx, cam.cy);
      gl.uniform2f(U.size, cam.w, cam.h);
      // How much the painting is enlarged on this screen (device pixels per painting pixel).
      gl.uniform1f(U.sharp, Math.max(0, Math.min(0.45, (el.width / (cam.w * artW) - 1.1) * 0.5)));
      gl.uniform2f(U.look, focus || reduced ? 0 : seen.x, focus || reduced ? 0 : seen.y + walk.eye);
      gl.uniform1f(U.time, clock);
      gl.uniform1f(U.lamp, anim.lamp);
      gl.uniform1f(U.curtain, anim.curtain);
      gl.uniform1f(U.spin, anim.spin);
      gl.uniform1f(U.cloud, CLOUD[env.weather]);
      gl.uniform1f(U.rain, env.weather === 'rain' ? 1 : env.weather === 'storm' ? 1.4 : 0);
      gl.uniform1f(U.snow, env.weather === 'snow' ? 1 : 0);
      gl.uniform1f(U.flash, anim.flash);
      gl.uniform1f(U.night, sky.night);
      gl.uniform3f(U.skyTint, ...sky.tint);
      gl.uniform1f(U.skyLight, sky.light * (1 - CLOUD[env.weather] * 0.4));
      gl.uniform4f(U.hover, ...hoverRect);
      gl.uniform1f(U.hoverOn, anim.hover);
      gl.uniform1f(U.winVidOn, winOn ? 1 : 0);
      gl.uniform1f(U.fireVidOn, fireOn ? 1 : 0);
      gl.uniform2f(U.winVidAspect, winClip.el.videoWidth || 16, winClip.el.videoHeight || 9);
      gl.uniform2f(U.fireVidAspect, fireClip.el.videoWidth || 9, fireClip.el.videoHeight || 16);
      gl.uniform1f(U.fireHue, FIRE_HUE[env.fireColour]);
      const sv = new Float32Array(24); const pv = new Float32Array(6);
      pulls.slice(-6).forEach((sp, i) => { sv.set(sp.r, i * 4); pv[i] = sp.a; });
      gl.uniform4fv(U.spine, sv);
      gl.uniform1fv(U.pull, pv);
      gl.uniform1f(U.flip, flip % (Math.PI * 2));
      gl.uniform1f(U.quill, quill);
      gl.uniform1f(U.steam, reduced ? 0 : 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const settling = Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) + Math.abs(lean.tzoom - lean.zoom) + Math.abs((toward ? 1 : 0) - lean.z) * 0.5 + Math.abs(v.cx - cam.cx) + Math.abs(v.w - cam.w)
        + Math.abs(curtainTarget - anim.curtain) + Math.abs(env.lampLevel - anim.lamp) + anim.boost + anim.flash + Math.abs((hovered ? 1 : 0) - anim.hover)
        + pulls.reduce((n, sp) => n + Math.abs(sp.t - sp.a), 0) + Math.abs(flipTarget - flip) + Math.abs(quill) + Math.abs(quillV) + (arriving ? 1 : 0) > 0.002;
      if (winOn || fireOn) { if (!document.hidden) raf = requestAnimationFrame(frame); return; }
      if (!document.hidden && (moving || settling)) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && !disposed) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    // Input: drag or swipe to look; click a place to visit it.
    let drag: { id: number; x: number; y: number; sx: number; sy: number; moved: boolean } | null = null;
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const spread = () => { const [a, b] = [...pts.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
    const onDown = (e: PointerEvent) => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { pinch = spread(); if (drag) drag.moved = true; return; }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
    };
    const zoomBy = (f: number) => {
      if (useNook.getState().view.kind !== 'seated') return;
      lean.tzoom = Math.max(1, Math.min(1.35, lean.tzoom * f));
      explore(); kick();
    };
    const onWheel = (e: WheelEvent) => {
      if (useNook.getState().view.kind !== 'seated') return;
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * 0.0015));
    };
    const pullAt = (x: number, y: number) => {
      const r = spineAt(x, y);
      for (const sp of pulls) if (sp.r !== r) sp.t = 0;
      if (r && !pulls.some((sp) => sp.r === r)) pulls.push({ r, a: 0, t: 1 });
      else if (r) pulls.find((sp) => sp.r === r)!.t = 1;
      kick();
    };
    const onMove = (e: PointerEvent) => {
      if (e.target !== el && !drag) { if (pulls.some((sp) => sp.t > 0)) pullAt(-1, -1); return; }
      if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && pinch > 0) { const d = spread(); zoomBy(d / pinch); pinch = d; return; }
      if (!drag || drag.id !== e.pointerId) {
        if (e.pointerType === 'mouse') { const at = toArt(e); el.style.cursor = touchAt(...at) ? 'pointer' : 'grab'; pullAt(...at); }
        return;
      }
      pullAt(...toArt(e));
      const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
      if (useNook.getState().view.kind !== 'seated') return;
      // Dragging pulls the painting with the finger, the way a photo pans.
      const span = Math.max(0.15, 1 - cam.w);
      look.tx = Math.max(-1, Math.min(1, look.tx - (dx / el.clientWidth) * cam.w / span * 2));
      look.ty = Math.max(-1, Math.min(1, look.ty - (dy / el.clientHeight) * 1.2));
      if (drag.moved) explore();
      kick();
    };
    const toArt = (e: { clientX: number; clientY: number }): [number, number] => {
      const r = el.getBoundingClientRect();
      const ux = cam.cx + ((e.clientX - r.left) / r.width - 0.5) * cam.w;
      const uy = cam.cy + ((e.clientY - r.top) / r.height - 0.5) * cam.h;
      return [ux * ART.w, uy * ART.h];
    };
    const onUp = (e: PointerEvent) => {
      pts.delete(e.pointerId); if (pts.size < 2) pinch = 0;
      if (!drag || drag.id !== e.pointerId) return;
      const tap = !drag.moved; drag = null;
      if (e.pointerType !== 'mouse') pullAt(-1, -1);
      if (!tap) return;
      const t = touchAt(...toArt(e));
      if (!t) return;
      const env = useEnvironment.getState();
      if (t.kind === 'lamp') env.toggleLamps();
      else if (t.kind === 'curtain') env.setCurtains(env.curtains === 'closed' ? 'open' : 'closed');
      else if (t.kind === 'globe') { if (reduced) anim.spin += Math.PI / 2; else anim.boost = 7; }
      else if (t.kind === 'hourglass') flipTarget = Math.round(flipTarget / Math.PI) * Math.PI + Math.PI;
      else if (t.kind === 'quill') { if (!reduced) quillV += 0.9; }
      else if (t.kind === 'journal') onJournalRef.current();
      else if (t.kind === 'place') onOpenRef.current(t.id);
      kick();
    };
    const onKey = (e: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || useNook.getState().view.kind !== 'seated') return;
      const step = 0.25;
      explore();
      if (e.key === 'ArrowLeft') look.tx = Math.max(-1, look.tx - step);
      if (e.key === 'ArrowRight') look.tx = Math.min(1, look.tx + step);
      if (e.key === 'ArrowUp') look.ty = Math.max(-1, look.ty - step);
      if (e.key === 'ArrowDown') look.ty = Math.min(1, look.ty + step);
      kick();
    };

    // Device tilt adds to wherever the reader has dragged to.
    let base: { b: number; g: number } | null = null;
    const tilt = { x: 0, y: 0 };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null || reduced) return;
      if (!base) base = { b: e.beta, g: e.gamma };
      const nx = Math.max(-1, Math.min(1, (e.gamma - base.g) / 22));
      const ny = Math.max(-1, Math.min(1, (e.beta - base.b) / 28));
      look.tx = Math.max(-1, Math.min(1, look.tx + nx - tilt.x));
      look.ty = Math.max(-1, Math.min(1, look.ty + ny - tilt.y));
      tilt.x = nx; tilt.y = ny;
      kick();
    };
    const startTilt = () => window.addEventListener('deviceorientation', onTilt);
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
    if (touch && !reduced) {
      if (DOE?.requestPermission) {
        setTiltAsk(true);
        tiltOn.current = () => { void DOE.requestPermission!().then((r) => { if (r === 'granted') startTilt(); }).catch(() => {}); setTiltAsk(false); };
      } else startTilt();
    }

    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    const onCancel = (e: PointerEvent) => { drag = null; pts.delete(e.pointerId); pinch = 0; };
    window.addEventListener('pointercancel', onCancel);
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    const ro = new ResizeObserver(() => { resize(); kick(); });
    ro.observe(el);
    const unsubEnv = useEnvironment.subscribe(kick);
    const unsubNook = useNook.subscribe(kick);
    const onVis = () => { if (!document.hidden) kick(); };
    document.addEventListener('visibilitychange', onVis);

    setStuck(false);
    const slow = window.setTimeout(() => { if (!disposed && el.dataset.ready !== 'true') setStuck('slow'); }, 15000);
    Promise.all([loadWithProgress(nookArtFor(window.innerWidth, window.devicePixelRatio, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number), (f) => { if (!disposed) setProgress(f); }), loadImage('/art/nook-maps.png'), loadImage('/art/nook-back.webp'), loadImage('/art/nook-objects.png')]).then(([artImg, depthImg, backImg, objImg]) => {
      if (disposed) return;
      artW = artImg.naturalWidth || ART.w; texture(0, artImg); texture(1, depthImg); texture(4, backImg); texture(5, objImg);
      resize();
      el.dataset.ready = 'true';
      clearTimeout(slow); setStuck(false);
      setReady(true);
      arriving = arrive < 1; last = performance.now();
      kick();
    }).catch(() => { if (!disposed) { clearTimeout(slow); setStuck('failed'); } /* the plain painting underneath stays */ });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); unsubEnv(); unsubNook();
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      el.removeEventListener('wheel', onWheel);
      clearTimeout(slow);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('deviceorientation', onTilt);
      document.removeEventListener('visibilitychange', onVis);
      for (const c of [winClip, fireClip]) { c.el.pause(); c.el.removeAttribute('src'); c.el.load(); }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [reduced, attempt]);

  return (
    <>
      <canvas ref={canvas} aria-hidden="true" data-painted-nook className="fixed inset-0 z-0 h-full w-full touch-none cursor-grab opacity-0 transition-opacity duration-700 data-[ready=true]:opacity-100" />
      {!ready && !stuck && (
        <p role="status" className="pointer-events-none fixed inset-x-0 top-1/2 z-10 -translate-y-1/2 text-center font-display text-lg text-parchment-dim italic">
          Lighting the lamps&hellip; <span className="tabular-nums">{Math.round(progress * 100)}%</span>
        </p>
      )}
      {!ready && stuck && (
        <div role="alert" className="fixed inset-x-4 top-1/2 z-20 mx-auto max-w-sm -translate-y-1/2 rounded-2xl bg-night/85 p-5 text-center">
          <p className="font-display text-lg text-parchment">{stuck === 'slow' ? 'The room is taking longer than it should.' : 'The room couldn\u2019t finish loading.'}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" className="qw-btn qw-btn--ember min-h-11 rounded-full px-4" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
            <button type="button" className="qw-btn qw-btn--quiet min-h-11 rounded-full px-4" onClick={onGiveUp}>Use the still painting</button>
          </div>
        </div>
      )}
      {ready && tiltAsk && (
        <button type="button" className="qw-btn qw-btn--quiet fixed left-1/2 top-16 z-20 -translate-x-1/2 rounded-full bg-night/70 px-4 text-sm"
          onClick={() => tiltOn.current?.()}>
          Tilt your phone to look around
        </button>
      )}
    </>
  );
}
