import { useEffect, useRef } from 'react';
import { useEnvironment, type TimeOfDay, type Weather } from '../../../state/environment';
import { useNook } from '../../../state/nook';
import type { HotspotId } from '../rooms';
import { ART, HOTSPOT_RECTS, touchAt, viewFor, type Rect } from './regions';
import { FRAG, VERT } from './shader';
import { isSoftwareRenderer } from '../webgl';

const SKY: Record<TimeOfDay, { tint: [number, number, number]; night: number; light: number }> = {
  morning: { tint: [0.86, 0.98, 1.12], night: 0, light: 1 },
  afternoon: { tint: [1.02, 1.04, 1.08], night: 0, light: 1.1 },
  sunset: { tint: [1, 1, 1], night: 0, light: 0.8 },
  night: { tint: [0.22, 0.27, 0.46], night: 1, light: 0.15 },
};
const CLOUD: Record<Weather, number> = { clear: 0, cloudy: 0.7, rain: 0.85, snow: 0.6, storm: 1 };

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
export default function PaintedNook({ reduced, onOpen }: { reduced: boolean; onOpen: (id: Exclude<HotspotId, 'settings'>) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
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
    };
    gl.uniform1i(u('uArt'), 0);
    gl.uniform1i(u('uDepth'), 1);

    const texture = (unit: number, img: HTMLImageElement) => {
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

    // Look state: target from input, shown eases towards it.
    const look = { x: 0, y: 0, tx: 0, ty: 0 };
    const cam = { cx: 0.5, cy: 0.5, w: 1, h: 1, ready: false };
    const anim = { curtain: useEnvironment.getState().curtains === 'closed' ? 1 : 0, lamp: useEnvironment.getState().lampLevel, spin: 0, boost: 0, flash: 0, nextFlash: 4, hover: 0 };
    let hoverRect: Rect = [0, 0, 0, 0];
    let last = performance.now();
    let clock = 0;
    // Without a graphics card the painting still answers every change, but doesn't animate on its own.
    const software = isSoftwareRenderer();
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
      const zoom = focus ? (wide ? 1.6 : 1.15) : 1;
      const v = viewFor(el.clientWidth / Math.max(1, el.clientHeight), focus ? { x: 0, y: 0 } : look, zoom, focus, focus && wide ? 0.22 : 0);
      if (!cam.ready) { Object.assign(cam, v, { ready: true }); }
      const ke = reduced ? 1 : 1 - Math.exp(-dt * 3.2);
      cam.cx += (v.cx - cam.cx) * ke; cam.cy += (v.cy - cam.cy) * ke; cam.w += (v.w - cam.w) * ke; cam.h += (v.h - cam.h) * ke;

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

      const sky = SKY[env.time];
      gl.uniform2f(U.center, cam.cx, cam.cy);
      gl.uniform2f(U.size, cam.w, cam.h);
      gl.uniform2f(U.look, focus || reduced ? 0 : look.x, focus || reduced ? 0 : look.y);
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
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const settling = Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) + Math.abs(v.cx - cam.cx) + Math.abs(v.w - cam.w)
        + Math.abs(curtainTarget - anim.curtain) + Math.abs(env.lampLevel - anim.lamp) + anim.boost + anim.flash + Math.abs((hovered ? 1 : 0) - anim.hover) > 0.002;
      if (!document.hidden && (moving || settling)) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && !disposed) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    // Input: drag or swipe to look; click a place to visit it.
    let drag: { id: number; x: number; y: number; sx: number; sy: number; moved: boolean } | null = null;
    const onDown = (e: PointerEvent) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false }; };
    const onMove = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) {
        if (e.pointerType === 'mouse') el.style.cursor = touchAt(...toArt(e)) ? 'pointer' : 'grab';
        return;
      }
      const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
      if (useNook.getState().view.kind !== 'seated') return;
      // Dragging pulls the painting with the finger, the way a photo pans.
      const span = Math.max(0.15, 1 - cam.w);
      look.tx = Math.max(-1, Math.min(1, look.tx - (dx / el.clientWidth) * cam.w / span * 2));
      look.ty = Math.max(-1, Math.min(1, look.ty - (dy / el.clientHeight) * 1.2));
      kick();
    };
    const toArt = (e: { clientX: number; clientY: number }): [number, number] => {
      const r = el.getBoundingClientRect();
      const ux = cam.cx + ((e.clientX - r.left) / r.width - 0.5) * cam.w;
      const uy = cam.cy + ((e.clientY - r.top) / r.height - 0.5) * cam.h;
      return [ux * ART.w, uy * ART.h];
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const tap = !drag.moved; drag = null;
      if (!tap) return;
      const t = touchAt(...toArt(e));
      if (!t) return;
      const env = useEnvironment.getState();
      if (t.kind === 'lamp') env.toggleLamps();
      else if (t.kind === 'curtain') env.setCurtains(env.curtains === 'closed' ? 'open' : 'closed');
      else if (t.kind === 'globe') { if (reduced) anim.spin += Math.PI / 2; else anim.boost = 7; }
      else onOpenRef.current(t.id);
      kick();
    };
    const onKey = (e: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || useNook.getState().view.kind !== 'seated') return;
      const step = 0.25;
      if (e.key === 'ArrowLeft') look.tx = Math.max(-1, look.tx - step);
      if (e.key === 'ArrowRight') look.tx = Math.min(1, look.tx + step);
      if (e.key === 'ArrowUp') look.ty = Math.max(-1, look.ty - step);
      if (e.key === 'ArrowDown') look.ty = Math.min(1, look.ty + step);
      kick();
    };

    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', () => { drag = null; });
    window.addEventListener('keydown', onKey);
    const ro = new ResizeObserver(() => { resize(); kick(); });
    ro.observe(el);
    const unsubEnv = useEnvironment.subscribe(kick);
    const unsubNook = useNook.subscribe(kick);
    const onVis = () => { if (!document.hidden) kick(); };
    document.addEventListener('visibilitychange', onVis);

    Promise.all([loadImage('/art/nook-master.webp'), loadImage('/art/nook-depth.png')]).then(([artImg, depthImg]) => {
      if (disposed) return;
      texture(0, artImg); texture(1, depthImg);
      resize();
      el.dataset.ready = 'true';
      kick();
    }).catch(() => { /* the plain painting underneath stays */ });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); unsubEnv(); unsubNook();
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [reduced]);

  return <canvas ref={canvas} aria-hidden="true" data-painted-nook className="fixed inset-0 z-0 h-full w-full touch-none cursor-grab opacity-0 transition-opacity duration-700 data-[ready=true]:opacity-100" />;
}
