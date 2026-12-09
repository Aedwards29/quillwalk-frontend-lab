/**
 * The view through the window: one of the scene paintings (windowScenes.ts), far behind the glass so it
 * slides against the frame as you look, and brought to life in place.
 *
 * - The painting cross-fades when the hour or the scene changes (each Earth scene is painted at four hours).
 * - A mask painted for each scene says where its water ripples and glints, where its fires flicker and
 *   smoke, where its waterfall runs and which lamps blink (scripts/make-window-scenes.py).
 * - Each scene has its own life: trebuchets loose fire at the castle, a dragon circles and breathes on
 *   the town, tall ships sail out past the lighthouse, wind tears snow off the peak, a lander lifts off
 *   the moon, a planet falls away behind the station, fleets trade fire.
 * - The weather is drawn over Earth scenes: a cloud deck, rain, snow, and in storms a slow soft glow of
 *   lightning (only if the reader allows it). Space has no weather.
 *
 * Reduced motion, or the reader turning animated weather off, holds everything still.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useEnvironment, type SceneId, type TimeOfDay, type Weather } from '../../../state/environment';
import { LIGHTNING_EVENT } from '../../audio/AudioSync';
import { SCENES, sceneById, sceneImage } from '../windowScenes';
import { CAMERA, WINDOW } from './scene';

const { cx: CX, cy: CY, f: F } = CAMERA;
/** The painting's quad, in plate pixels: the glass plus a margin all round, for looking around. */
const R = { x: WINDOW.x0 - WINDOW.pad[0], y: WINDOW.y0 - WINDOW.pad[1], w: WINDOW.x1 - WINDOW.x0 + 2 * WINDOW.pad[0], h: WINDOW.y1 - WINDOW.y0 + 2 * WINDOW.pad[1] };
/** The paintings are 2:3; the quad is a little wider, so a sliver is trimmed top and bottom. */
const HF = (1024 / 1536) / (R.w / R.h);
const BG_Z = 14;
const SPRITE_Z = 13;
/** A painting pixel (1024 x 1536, origin top left) → a point at distance z behind it. */
function at(ix: number, iy: number, z: number, out = new THREE.Vector3()) {
  const u = R.x + (ix / 1024) * R.w;
  const v = R.y + ((iy / 1536 - (1 - HF) / 2) / HF) * R.h;
  return out.set(((u - CX) / F) * z, (-(v - CY) / F) * z, -z);
}
/** World units per painting pixel at distance z. */
const pxAt = (z: number) => ((R.w / 1024) * z) / F;

const SCENE_INDEX: Record<SceneId, number> = Object.fromEntries(SCENES.map((s, i) => [s.id, i])) as Record<SceneId, number>;
const NIGHT: Record<TimeOfDay, number> = { morning: 0.1, afternoon: 0, sunset: 0.45, night: 1 };
const TINT: Record<TimeOfDay, [number, number, number]> = { morning: [1, 0.93, 0.86], afternoon: [1, 1, 1], sunset: [1, 0.76, 0.6], night: [0.4, 0.46, 0.66] };
const WX: Record<Weather, [number, number, number]> = { clear: [0, 0, 0], cloudy: [0.75, 0, 0], rain: [0.85, 0.7, 0], snow: [0.55, 0, 0.8], storm: [1, 1, 0] };
const WX_DIM: Record<Weather, number> = { clear: 1, cloudy: 0.86, rain: 0.76, snow: 0.92, storm: 0.6 };

const cache = new Map<string, THREE.Texture>();
function tex(url: string, srgb = true, onLoad?: () => void) {
  const hit = cache.get(url);
  if (hit) { if (onLoad) (hit.image ? queueMicrotask(onLoad) : hit.userData.waiting?.push(onLoad)); return hit; }
  const waiting: (() => void)[] = onLoad ? [onLoad] : [];
  const t = new THREE.TextureLoader().load(url, () => { waiting.splice(0).forEach((f) => f()); });
  t.userData.waiting = waiting;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(url, t);
  return t;
}

const NOISE = /* glsl */ `
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
`;

const BG_FRAG = /* glsl */ `
uniform sampler2D uA, uB, uMask;
uniform float uMix, uTime, uScene, uNight, uHorizon, uSpace, uBirds, uFxOn, uHF, uBreath;
uniform vec4 uFx;   // water, lights, fire, falling water
uniform vec4 uWx;   // cloud, rain, snow, lightning glow
varying vec2 vUv;
${NOISE}
vec3 look(sampler2D t, vec2 p) { return texture2D(t, vec2(p.x, 1.0 - p.y)).rgb; }

// The siege: three trebuchets loose burning shot at the castle, which bursts where it lands.
vec3 fireballs(vec2 P, float t) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 a = vec2(170.0 + fi * 205.0, 1070.0);
    vec2 b = vec2(650.0 + fi * 90.0, 790.0 + fi * 8.0);
    float per = 6.0 + fi * 1.3, ph = fract(t / per + fi * 0.37), fly = 0.42;
    if (ph < fly) {
      float s = ph / fly;
      for (int k = 0; k < 6; k++) {
        float sk = max(0.0, s - float(k) * 0.018), r = 5.5 - float(k) * 0.6;
        vec2 pos = mix(a, b, sk) + vec2(0.0, -1500.0 * sk * (1.0 - sk));
        float d = length(P - pos);
        acc += vec3(1.0, 0.55, 0.15) * exp(-d * d / (2.0 * r * r)) * (1.0 - float(k) * 0.15);
      }
    } else if (ph < fly + 0.12) {
      float e = (ph - fly) / 0.12, r = 16.0 + e * 44.0, d = length(P - b);
      acc += vec3(1.0, 0.6, 0.2) * exp(-d * d / (2.0 * r * r)) * (1.0 - e) * 1.5;
    }
  }
  return acc;
}

// The space battle: bolts crossing between the fleets, and ships bursting.
vec3 battle(vec2 P, float t) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float fi = float(i), per = 1.6 + h1(vec2(fi, 1.0)) * 1.8, off = fi * 0.31;
    float cyc = floor(t / per + off), ph = fract(t / per + off);
    vec2 a = vec2(60.0 + h1(vec2(fi, cyc)) * 320.0, 520.0 + h1(vec2(cyc, fi)) * 620.0);
    vec2 b = vec2(620.0 + h1(vec2(fi + 3.0, cyc)) * 380.0, 420.0 + h1(vec2(cyc, fi + 7.0)) * 520.0);
    bool red = mod(fi, 2.0) > 0.5;
    if (red) { vec2 s = a; a = b; b = s; }
    vec2 dir = normalize(b - a); float len = length(b - a), head = ph * len * 1.25;
    vec2 rel = P - a; float al = dot(rel, dir), pe = abs(dot(rel, vec2(-dir.y, dir.x)));
    float seg = smoothstep(head - 80.0, head - 12.0, al) * (1.0 - smoothstep(head - 12.0, head, al)) * step(al, len);
    vec3 col = red ? vec3(1.0, 0.32, 0.25) : vec3(0.4, 1.0, 0.55);
    acc += col * seg * (exp(-pe * pe / 3.0) * 1.6 + exp(-pe / 6.0) * 0.3);
  }
  for (int j = 0; j < 3; j++) {
    float fj = float(j), per = 3.4 + fj * 1.1, off = fj * 0.5;
    float cyc = floor(t / per + off), ph = fract(t / per + off);
    vec2 e = vec2(150.0 + h1(vec2(cyc, fj + 11.0)) * 720.0, 300.0 + h1(vec2(fj + 5.0, cyc)) * 880.0);
    float r = 6.0 + ph * 55.0, d = length(P - e), fade = 1.0 - ph;
    acc += vec3(1.0, 0.7, 0.35) * exp(-d * d / (2.0 * r * r)) * fade * fade * 1.4 + vec3(1.0, 0.95, 0.8) * exp(-d * d / 72.0) * smoothstep(0.25, 0.0, ph) * 2.0;
  }
  return acc;
}

// Birds: a few small dark Vs crossing the sky.
float birds(vec2 P, float t) {
  float a = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i), sp = 0.011 + 0.006 * h1(vec2(fi, 2.0));
    vec2 c = vec2((fract(t * sp + h1(vec2(fi, 9.0))) * 1.5 - 0.25) * 1024.0, 250.0 + fi * 52.0 + sin(t * 0.4 + fi) * 18.0);
    vec2 d = P - c; float sz = 6.0 + fi * 1.4, flap = sin(t * 7.0 + fi * 2.0);
    float wing = abs(d.y + abs(d.x) * (0.3 + flap * 0.35));
    a += (1.0 - smoothstep(0.5, 1.4, wing)) * step(abs(d.x), sz);
  }
  return clamp(a, 0.0, 1.0);
}

float rain(vec2 P, float t, float a) {
  vec2 q = vec2(P.x + P.y * 0.14, P.y);
  float col = floor(q.x / 5.0), sp = 900.0 + h1(vec2(col, 3.0)) * 500.0;
  float y = q.y - t * sp + h1(vec2(col, 1.0)) * 1536.0, seg = fract(y / 140.0);
  float on = step(0.86, h1(vec2(col, floor(y / 140.0)))), xin = abs(fract(q.x / 5.0) - 0.5);
  return on * smoothstep(0.0, 0.25, seg) * (1.0 - smoothstep(0.25, 0.45, seg)) * (1.0 - smoothstep(0.08, 0.22, xin)) * a;
}
float snow(vec2 P, float t, float a) {
  float s = 40.0;
  vec2 q = P + vec2(sin(t * 0.6 + P.y * 0.01) * 12.0, -t * 55.0);
  vec2 cell = floor(q / s), f = fract(q / s), c = vec2(h1(cell), h1(cell + 4.2)) * 0.8 + 0.1;
  float d = length(f - c) * s;
  return step(0.55, h1(cell + 9.0)) * (1.0 - smoothstep(1.0, 2.6, d)) * a;
}

void main() {
  vec2 p = vec2(vUv.x, 0.5 - (vUv.y - 0.5) * uHF);
  vec2 P = p * vec2(1024.0, 1536.0);
  float t = uTime;
  vec4 m = texture2D(uMask, vec2(p.x, 1.0 - p.y)) * uFxOn;
  vec2 q = p;
  // Leaving orbit: the whole sky slowly recedes and turns as the station pulls away.
  if (abs(uScene - 7.0) < 0.5) { float k = 1.03 + 0.025 * sin(t * 0.021); float a = t * 0.0015; q = vec2(0.5) + mat2(cos(a), -sin(a), sin(a), cos(a)) * (p - 0.5) / k; }

  // Water: ripples that bend what it reflects, and glints where it is bright.
  float w = m.r * uFx.x;
  vec2 rip = vec2(n2(P * vec2(0.05, 0.35) + vec2(0.0, t * 0.9)) - 0.5, n2(P * vec2(0.04, 0.3) - vec2(t * 0.7, 0.0)) - 0.5);
  q += w * rip * vec2(0.006, 0.0025);
  vec3 c = mix(look(uB, q), look(uA, q), uMix);
  float glint = pow(n2(P * vec2(0.09, 0.5) + vec2(t * 0.4, t * 0.2)), 14.0);
  c += w * glint * mix(vec3(1.0, 0.95, 0.85), vec3(0.75, 0.85, 1.0), uNight) * (0.9 - 0.5 * uNight) * smoothstep(0.25, 0.6, dot(c, vec3(0.33)));

  // Falling water: streaks running down.
  float f = m.a * uFx.w;
  float s1 = n2(vec2(P.x * 0.18, P.y * 0.025 - t * 6.0)), s2 = n2(vec2(P.x * 0.33 + 5.0, P.y * 0.05 - t * 9.0));
  c = mix(c, c * 0.8 + vec3(0.32) * (s1 * 0.6 + s2 * 0.5) * (1.0 - 0.6 * uNight), f * 0.75);

  // Fire: flicker, glow (stronger at night, and when the dragon breathes) and smoke rising from it.
  float b = m.b * uFx.z;
  float fl = n2(P * 0.06 + vec2(0.0, -t * 3.0)) * 0.6 + n2(vec2(t * 5.0, P.x * 0.01)) * 0.4;
  c *= 1.0 + b * (fl - 0.45) * 1.1;
  c += b * vec3(1.0, 0.42, 0.08) * (0.08 + 0.18 * uNight + uBreath * 0.4) * fl;
  if (uFx.z > 0.0) {
    float sm = 0.0;
    for (int i = 1; i <= 6; i++) {
      float d = float(i) * 0.022;
      vec2 o = vec2((n2(vec2(p.y * 12.0 + t * 0.2, float(i))) - 0.5) * 0.03 + d * 0.15, d);
      sm += texture2D(uMask, vec2(p.x - o.x, 1.0 - (p.y + o.y))).b * (1.0 - float(i) / 7.0);
    }
    float billow = fbm(P * vec2(0.012, 0.009) + vec2(-t * 0.03, t * 0.12));
    c = mix(c, mix(vec3(0.2, 0.18, 0.17), vec3(0.06, 0.06, 0.08), uNight), clamp(sm * 0.45, 0.0, 1.0) * smoothstep(0.35, 0.75, billow) * uFx.z * uFxOn * 0.6);
  }

  // Lamps that blink (the moon base's pad).
  c += m.g * uFx.y * vec3(1.0, 0.86, 0.6) * (0.5 + 0.5 * sin(t * 2.6 + P.x * 0.05)) * 0.8;

  if (abs(uScene - 1.0) < 0.5) c += fireballs(P, t) * (1.0 + uNight) * uFxOn;
  if (abs(uScene - 3.0) < 0.5 && uNight > 0.01) {
    // The lighthouse lamp turns; seen from above, its beam sweeps flat across the sea.
    vec2 v = P - vec2(890.0, 885.0); float ang = t * 0.7;
    vec2 dv = normalize(vec2(cos(ang), sin(ang) * 0.22));
    float al = dot(v, dv), pe = abs(dot(v, vec2(-dv.y, dv.x)));
    float beam = step(0.0, al) * exp(-pe / (6.0 + al * 0.08)) * exp(-al / 700.0);
    float lamp = exp(-dot(v, v) / 128.0) * (0.6 + 0.4 * max(0.0, cos(ang)));
    c += (beam * 0.35 + lamp) * vec3(1.0, 0.93, 0.75) * uNight * uFxOn;
  }
  if (abs(uScene - 5.0) < 0.5) {
    // Wind tears a plume of snow off the summit.
    vec2 d = P - vec2(560.0, 470.0);
    float off = d.y + d.x * 0.12;
    float plume = exp(-max(d.x, 0.0) / 260.0) * exp(-abs(off) / (10.0 + max(d.x, 0.0) * 0.18)) * smoothstep(-10.0, 20.0, d.x);
    float nn = fbm(vec2(d.x * 0.02 - t * 0.5, off * 0.04));
    c = mix(c, vec3(0.95, 0.97, 1.0) * (1.0 - 0.55 * uNight), clamp(plume * nn * 1.4, 0.0, 0.85) * uFxOn);
  }
  if (abs(uScene - 8.0) < 0.5) c += battle(P, t) * uFxOn;
  if (uBirds > 0.0) c = mix(c, vec3(0.08, 0.07, 0.08), birds(P, t) * uBirds * (1.0 - uNight));

  // Space: a few more stars, twinkling, wherever the sky is dark.
  if (uSpace > 0.0) {
    float lum = dot(c, vec3(0.3, 0.59, 0.11));
    vec2 cell = floor(P / 6.0); float r = h1(cell);
    if (r > 0.985) {
      vec2 sp = (cell + vec2(h1(cell + 1.3), h1(cell + 7.1))) * 6.0; float d = length(P - sp);
      c += vec3(0.9, 0.95, 1.0) * exp(-d * d / 1.2) * (0.5 + 0.5 * sin(t * (1.0 + r * 3.0) + r * 40.0)) * (1.0 - smoothstep(0.08, 0.25, lum)) * uSpace;
    }
  }

  // Weather. The sky is above the horizon; an overcast deck rolls across it and the light goes flat.
  float sky = 1.0 - smoothstep(uHorizon - 0.05, uHorizon + 0.03, p.y);
  float cl = uWx.x, L = dot(c, vec3(0.3, 0.59, 0.11));
  c = mix(c, vec3(L), cl * 0.4) * (1.0 - cl * 0.28);
  float deck = fbm(P * vec2(0.004, 0.008) + vec2(t * 0.012, 0.0));
  c = mix(c, mix(vec3(0.62, 0.64, 0.68), vec3(0.08, 0.09, 0.12), uNight) * (1.0 - 0.3 * uWx.y), cl * sky * smoothstep(0.35, 0.75, deck) * 0.75);
  c += uWx.w * vec3(0.75, 0.8, 1.0) * (0.25 + 0.6 * sky * deck);
  if (uWx.y > 0.0) { float r = rain(P, t, 1.0) + rain(P * 1.7 + vec2(31.0, 7.0), t * 1.25, 0.6); c = mix(c, vec3(0.8, 0.85, 0.9) * (1.0 - 0.6 * uNight), clamp(r * uWx.y, 0.0, 0.5)); }
  if (uWx.z > 0.0) { float s = snow(P, t, 1.0) + snow(P * 1.6 + vec2(11.0, 3.0), t * 0.8, 0.7) + snow(P * 2.6 + vec2(5.0, 19.0), t * 0.6, 0.5); c = mix(c, vec3(1.0) * (1.0 - 0.45 * uNight), clamp(s * uWx.z, 0.0, 0.9)); }

  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

const SPRITE_VERT = /* glsl */ `
uniform float uFlap;
varying vec2 vUv;
void main() {
  vUv = uv; vec3 p = position;
  // Wings: the outer parts of the quad rise and fall about the body, and draw in a little as they lift.
  float ax = abs(uv.x - 0.5), wing = smoothstep(0.08, 0.5, ax) * smoothstep(0.15, 0.45, uv.y);
  p.y += uFlap * wing * ax * 0.9;
  p.x *= 1.0 - abs(uFlap) * 0.12 * wing;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const SPRITE_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform float uOpacity, uGlow; uniform vec3 uTint;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(uMap, vUv);
  c.rgb *= uTint * (1.0 + uGlow);
  gl_FragColor = vec4(c.rgb, c.a * uOpacity);
  #include <colorspace_fragment>
}`;
const BREATH_FRAG = /* glsl */ `
uniform float uTime, uOn;
varying vec2 vUv;
${NOISE}
void main() {
  float y = 1.0 - vUv.y, x = (vUv.x - 0.5) / (0.06 + y * 0.44);
  float core = (1.0 - smoothstep(0.25, 1.0, abs(x))) * smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.55, 1.0, y));
  float nn = n2(vec2(vUv.x * 9.0, y * 7.0 - uTime * 10.0)) * 0.7 + 0.45;
  vec3 col = mix(vec3(1.0, 0.92, 0.6), vec3(1.0, 0.32, 0.05), smoothstep(0.0, 0.7, y));
  gl_FragColor = vec4(col * core * nn * uOn * 1.7, 1.0);
}`;

type SpriteName = 'dragon' | 'ship' | 'fighter' | 'shuttle' | 'earth' | 'gasgiant';
const SPRITE_ASPECT: Record<SpriteName, number> = { dragon: 446 / 512, ship: 512 / 381, fighter: 326 / 512, shuttle: 512 / 387, earth: 512 / 505, gasgiant: 500 / 512 };

function makeSprite(name: SpriteName, segments = 1) {
  const g = new THREE.PlaneGeometry(1, SPRITE_ASPECT[name], segments * 16, segments * 8);
  const mat = new THREE.ShaderMaterial({
    vertexShader: SPRITE_VERT, fragmentShader: SPRITE_FRAG, transparent: true, depthWrite: false,
    uniforms: { uMap: { value: tex(`/art/window/${name}.webp`) }, uOpacity: { value: 0 }, uGlow: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uFlap: { value: 0 } },
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.renderOrder = 0; mesh.visible = false; mesh.frustumCulled = false;
  return mesh;
}

/** Places a sprite at a painting pixel (its centre), `width` painting pixels wide. */
function place(m: THREE.Mesh, ix: number, iy: number, width: number, z = SPRITE_Z) {
  at(ix, iy, z, m.position);
  const s = width * pxAt(z);
  m.scale.set(s, s, 1);
}
const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export function WindowScene({ still }: { still: boolean }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const c = [[R.x, R.y + R.h], [R.x + R.w, R.y + R.h], [R.x + R.w, R.y], [R.x, R.y]].map(([u, v]) => new THREE.Vector3(((u! - CX) / F) * BG_Z, (-(v! - CY) / F) * BG_Z, -BG_Z));
    g.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap((v) => [v.x, v.y, v.z]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  }, []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: BG_FRAG,
    uniforms: {
      uA: { value: null }, uB: { value: null }, uMask: { value: null }, uMix: { value: 1 }, uTime: { value: 0 }, uScene: { value: 0 },
      uNight: { value: 0 }, uHorizon: { value: 0.5 }, uSpace: { value: 0 }, uBirds: { value: 0 }, uFxOn: { value: 0 }, uHF: { value: HF }, uBreath: { value: 0 },
      uFx: { value: new THREE.Vector4() }, uWx: { value: new THREE.Vector4() },
    },
  }), []);

  // Sprites and the dragon's fire, made once and shown by whichever scene needs them.
  const sprites = useMemo(() => ({
    dragon: makeSprite('dragon', 1), ship: [makeSprite('ship'), makeSprite('ship')], shuttle: makeSprite('shuttle'),
    planet: [makeSprite('earth'), makeSprite('gasgiant')], fighters: [makeSprite('fighter'), makeSprite('fighter'), makeSprite('fighter')],
  }), []);
  const breath = useMemo(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: BREATH_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uOn: { value: 0 } },
    }));
    m.renderOrder = 0; m.visible = false; m.frustumCulled = false;
    return m;
  }, []);
  const group = useRef<THREE.Group>(null);
  useEffect(() => {
    const g = group.current; if (!g) return;
    const all = [sprites.dragon, ...sprites.ship, sprites.shuttle, ...sprites.planet, ...sprites.fighters, breath];
    all.forEach((m) => g.add(m));
    return () => { all.forEach((m) => g.remove(m)); };
  }, [sprites, breath]);

  // The painting on show, and the one fading out. A new painting fades in once it has loaded.
  const shown = useRef<{ url: string; scene: SceneId } | null>(null);
  const fade = useRef({ v: 1, fx: 0 });
  const clock = useRef(0);
  const wx = useRef(new THREE.Vector4());
  const flash = useRef({ next: 8, t: -1 });
  const tint = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const env = useEnvironment.getState();
    const sc = sceneById(env.scene);
    const url = sceneImage(sc.id, env.time);
    const u = mat.uniforms;
    if (shown.current?.url !== url) {
      const first = !shown.current;
      const prevScene = shown.current?.scene;
      shown.current = { url, scene: sc.id };
      const next = tex(url, true, () => {
        if (shown.current?.url !== url) return;
        u.uB!.value = first ? next : (u.uA!.value ?? next);
        u.uA!.value = next;
        u.uMix!.value = first ? 1 : 0;
        if (prevScene !== sc.id) { u.uMask!.value = tex(`/art/window/${sc.id}-mask.png`, false); fade.current.fx = 0; }
      });
      if (first) u.uMask!.value = tex(`/art/window/${sc.id}-mask.png`, false);
    }
    const k = Math.min(1, dt / 1.2);
    u.uMix!.value = Math.min(1, (u.uMix!.value as number) + k);
    fade.current.fx = Math.min(1, fade.current.fx + dt / 1.5);
    u.uFxOn!.value = fade.current.fx;

    const run = !still && env.animateAtmosphere;
    if (run) clock.current += dt;
    const t = clock.current;
    u.uTime!.value = t;
    u.uScene!.value = SCENE_INDEX[sc.id];
    const space = sc.kind === 'space';
    const night = space ? 0 : NIGHT[env.time];
    u.uNight!.value += (night - (u.uNight!.value as number)) * Math.min(1, dt * 2);
    u.uHorizon!.value = sc.horizon;
    u.uSpace!.value = space ? 1 : 0;
    u.uBirds!.value = sc.birds && run ? 1 : 0;
    (u.uFx!.value as THREE.Vector4).set(1, 1, 1, 1);

    // Weather eases in and out; space has none. Lightning is a slow glow, and only if the reader allows it.
    const [cl, rn, sn] = space ? [0, 0, 0] : WX[env.weather];
    wx.current.x += (cl - wx.current.x) * Math.min(1, dt * 0.8);
    wx.current.y += (rn - wx.current.y) * Math.min(1, dt * 0.8);
    wx.current.z += (sn - wx.current.z) * Math.min(1, dt * 0.8);
    let glow = 0;
    if (!space && env.weather === 'storm' && env.lightning && run) {
      const fl = flash.current;
      if (fl.t < 0 && t > fl.next) { fl.t = 0; window.dispatchEvent(new Event(LIGHTNING_EVENT)); }
      if (fl.t >= 0) {
        fl.t += dt;
        glow = fl.t < 0.45 ? fl.t / 0.45 : Math.max(0, 1 - (fl.t - 0.45) / 1.3);
        if (fl.t > 1.8) { fl.t = -1; fl.next = t + 10 + Math.random() * 16; }
      }
    }
    (u.uWx!.value as THREE.Vector4).set(wx.current.x, wx.current.y, wx.current.z, glow * 0.45);

    // Sprites take the hour's light and the weather's gloom.
    const [tr, tg, tb] = space ? [1, 1, 1] : TINT[env.time];
    const dim = space ? 1 : WX_DIM[env.weather];
    tint.set(tr * dim, tg * dim, tb * dim);
    const hideAll = () => { [sprites.dragon, ...sprites.ship, sprites.shuttle, ...sprites.planet, ...sprites.fighters, breath].forEach((m) => { m.visible = false; }); };
    hideAll();
    const show = (m: THREE.Mesh, opacity: number) => {
      const mu = (m.material as THREE.ShaderMaterial).uniforms;
      mu.uOpacity!.value = opacity * fade.current.fx; (mu.uTint!.value as THREE.Vector3).copy(tint);
      m.visible = opacity > 0.001;
      return mu;
    };
    u.uBreath!.value = 0;

    if (sc.id === 'dragon') {
      // A figure of eight over the lake and the town, banking into its turns, wings beating.
      const s = (t / 30) * Math.PI * 2;
      const x = 520 + 270 * Math.sin(s), y = 760 + 95 * Math.sin(2 * s);
      const near = 0.85 + 0.2 * Math.cos(s);
      const d = sprites.dragon; place(d, x, y, 300 * near);
      const vx = Math.cos(s);
      d.rotation.z = -vx * 0.18;
      const mu = show(d, 1); mu.uFlap!.value = Math.sin(t * 3.6) * 0.42;
      // Every so often it breathes fire down at the town.
      const cyc = t % 11; const on = smooth(0, 0.4, cyc) * (1 - smooth(2.2, 2.9, cyc));
      if (on > 0.01) {
        const headX = x + Math.sin(d.rotation.z) * 60 * near, headY = y - 70 * near;
        const tx = 650, ty = 960;
        const ang = Math.atan2(ty - headY, tx - headX);
        const len = 260 * near;
        at(headX + Math.cos(ang) * len * 0.5, headY + Math.sin(ang) * len * 0.5, SPRITE_Z - 0.05, breath.position);
        const w = pxAt(SPRITE_Z - 0.05);
        breath.scale.set(90 * near * w, len * w, 1);
        // The flame's quad points from its tip (bottom) up to the mouth (top): turn it to lie along the breath.
        breath.rotation.z = Math.PI / 2 - ang;
        breath.visible = true;
        const bu = (breath.material as THREE.ShaderMaterial).uniforms; bu.uTime!.value = t; bu.uOn!.value = on * fade.current.fx;
        u.uBreath!.value = on;
      }
    } else if (sc.id === 'harbour') {
      // Tall ships put out past the lighthouse and sail away to the horizon, one after another.
      sprites.ship.forEach((m, i) => {
        const ph = ((t + i * 42) % 84) / 84;
        const e = 1 - Math.pow(1 - ph, 1.6);
        const x = 640 + (i ? 180 : -150) * e, y = 905 - 128 * Math.pow(e, 0.7);
        const size = 150 * Math.pow(0.16, e);
        place(m, x, y - size * SPRITE_ASPECT.ship * 0.5, size);
        m.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.03;
        show(m, smooth(0, 0.04, ph) * (1 - smooth(0.9, 1, ph)));
      });
    } else if (sc.id === 'moonbase') {
      // A lander lifts off the pad, climbs and is gone; a while later another.
      const ph = (t % 46) / 46;
      const rise = Math.max(0, ph - 0.06) / 0.94;
      const x = 640 + 60 * rise * rise, y = 890 - 980 * rise * rise;
      const m = sprites.shuttle; place(m, x, y, 150 * (1 - 0.4 * rise));
      const mu = show(m, smooth(0, 0.05, ph) * (1 - smooth(0.85, 1, ph)));
      mu.uGlow!.value = 0.1 * Math.sin(t * 31) * Math.sin(t * 17);
    } else if (sc.id === 'departure') {
      // A planet falls away behind the station: first Earth, then a ringed giant, and so on.
      const per = 150, ph = (t % per) / per, which = Math.floor(t / per) % 2;
      const size = 1450 * Math.pow(0.075, ph);
      const m = sprites.planet[which]!; place(m, 520 + 60 * ph, 1300 - 470 * Math.pow(ph, 0.6), size, SPRITE_Z - 0.4);
      m.rotation.z = which ? 0.25 : -0.1 + t * 0.002;
      show(m, smooth(0, 0.04, ph) * (1 - smooth(0.93, 1, ph)));
    } else if (sc.id === 'spacebattle') {
      // Fighters streak across, some each way.
      sprites.fighters.forEach((m, i) => {
        const per = 9 + i * 2.7, ph = ((t + i * 3.1) % per) / per;
        if (ph > 0.55) return;
        const s = ph / 0.55, dir = i % 2 ? -1 : 1;
        const x = dir > 0 ? -150 + 1350 * s : 1200 - 1350 * s;
        const y = 420 + i * 260 + Math.sin(s * Math.PI) * -60;
        place(m, x, y, 120 + i * 30, SPRITE_Z - i * 0.3);
        m.scale.x *= dir; m.rotation.z = dir * Math.cos(s * Math.PI) * 0.12;
        show(m, smooth(0, 0.05, s) * (1 - smooth(0.95, 1, s)));
      });
    }
  });

  return (
    <group ref={group}>
      <mesh geometry={geo} material={mat} renderOrder={0} frustumCulled={false} />
    </group>
  );
}
