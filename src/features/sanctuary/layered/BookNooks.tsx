/**
 * Book nooks on the bookcase: carved arched niches between the books, each a doorway into the world of
 * one volume. Its little doors stand open, the far one ajar, with the world's light coming through; point at one and they
 * swing open, and the world comes up brighter. Inside, the world is alive: water falls and ripples,
 * lamps flicker, mist drifts, fireflies blink or dust turns in the light. Clicking steps into that book.
 *
 * Each nook is real geometry on the shelf, turned a little to the room: the frame (carved art, keyed
 * to alpha) at the front, two door leaves hung in its opening, and the world standing a little behind,
 * so moving your head looks further into it. Its light spills onto the neighbouring books.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CAMERA } from './scene';
import { DEPTH, FRAMES, REACH, type NookLayout, type WorldMotion } from './nooks';

const { cx: CX, cy: CY, f: F } = CAMERA;
const ART = '/art/room/nooks';
/** Door angles (radians, 0 shut). The near leaf (the side you see the nook from) stands well open so it
 *  never hides the world; the far leaf is the one left ajar, and both open wide when pointed at. */
const NEAR = { rest: 1.95, open: 2.45 }, FAR = { rest: 0.95, open: 1.75 };

const WORLD_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// The world: the painting, with what moves in it drawn over it. Rects are in the picture's fractions,
// y from the top; the plane's own uv is mapped onto the picture with "cover" (uCrop).
const WORLD_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform float uT; uniform float uOpen; uniform vec4 uCrop;
uniform vec4 uFlow; uniform vec4 uRipple; uniform vec4 uMist; uniform vec3 uLamps[3]; uniform int uLampN;
uniform float uMotes; uniform vec3 uLight;
varying vec2 vUv;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return 0.5 * n2(p) + 0.25 * n2(p * 2.1) + 0.125 * n2(p * 4.3); }
float inR(vec4 r, vec2 p, float soft) {
  return smoothstep(r.x, r.x + soft, p.x) * smoothstep(r.z, r.z - soft, p.x) * smoothstep(r.y, r.y + soft, p.y) * smoothstep(r.w, r.w - soft, p.y);
}
void main() {
  vec2 p = vec2(mix(uCrop.x, uCrop.z, vUv.x), mix(uCrop.y, uCrop.w, vUv.y));
  vec2 q = vec2(p.x, 1.0 - p.y); // y from the top
  float t = uT;
  // Falling water: the picture runs down in fine strands.
  float fl = uFlow.z > 0.0 ? inR(uFlow, q, 0.03) : 0.0;
  float strand = n2(vec2(q.x * 90.0, q.y * 7.0 - t * 2.6));
  p.x += fl * (n2(vec2(q.x * 50.0, q.y * 10.0 - t * 3.0)) - 0.5) * 0.006;
  p.y += fl * (strand - 0.5) * 0.01;
  // Ripples: water and wet stone waver sideways.
  float rp = uRipple.z > 0.0 ? inR(uRipple, q, 0.06) : 0.0;
  p.x += rp * sin(q.y * 260.0 + t * 2.4 + n2(q * 30.0) * 6.0) * 0.0022;
  vec3 c = texture2D(uMap, p).rgb;
  float lum = dot(c, vec3(0.3, 0.59, 0.11));
  c += fl * smoothstep(0.55, 1.0, strand) * lum * 0.45;
  c += rp * smoothstep(0.55, 0.9, lum) * smoothstep(0.6, 1.0, n2(vec2(q.x * 120.0 + t * 0.8, q.y * 300.0))) * 0.35;
  // Mist drifting across.
  float mi = uMist.z > 0.0 ? inR(uMist, q, 0.12) : 0.0;
  c += mi * smoothstep(0.35, 0.85, fbm(q * vec2(4.0, 7.0) + vec2(t * 0.06, t * 0.015))) * mix(vec3(0.5), uLight, 0.35) * 0.22;
  // Lamps: each breathes and flickers on its own, and lights its surroundings with it.
  for (int i = 0; i < 3; i++) {
    if (i >= uLampN) break;
    vec3 L = uLamps[i];
    float fk = 0.82 + 0.18 * n2(vec2(t * 5.0 + float(i) * 17.0, float(i))) + 0.06 * sin(t * 13.0 + float(i) * 2.0);
    vec2 d = (q - L.xy) / vec2(L.z, L.z * 0.667);
    float g = exp(-dot(d, d));
    c *= 1.0 + g * (fk - 0.9) * 1.4;
    c += uLight * g * fk * 0.16;
  }
  // Motes: fireflies blink in the dusk; dust turns slowly in the light.
  if (uMotes > 0.0) {
    for (int i = 0; i < 9; i++) {
      float fi = float(i);
      vec2 base = vec2(h21(vec2(fi, 1.0)), 0.25 + 0.7 * h21(vec2(fi, 2.0)));
      vec2 m = base + vec2(sin(t * (0.21 + 0.05 * fi) + fi * 1.7), cos(t * (0.17 + 0.04 * fi) + fi)) * vec2(0.05, 0.035);
      vec2 d = (q - m) * vec2(1.0, 1.5);
      float r = uMotes > 1.5 ? 0.012 : 0.007;
      float blink = uMotes > 1.5 ? smoothstep(0.3, 1.0, sin(t * (0.9 + 0.3 * h21(vec2(fi, 3.0))) + fi * 2.3)) : 0.55 + 0.45 * sin(t * 0.7 + fi);
      vec3 col = uMotes > 1.5 ? vec3(0.95, 1.0, 0.55) : uLight * 1.1;
      c += col * blink * smoothstep(r, 0.0, length(d)) * 0.9;
    }
  }
  // Ajar, the world is dimmer; open, it comes up.
  c *= mix(0.78, 1.08, uOpen);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

// The light spilling out onto the shelf: a soft pool, strongest at the doorway.
const GLOW_FRAG = /* glsl */ `
uniform vec3 uLight; uniform float uI; uniform vec2 uHole;
varying vec2 vUv;
void main() {
  vec2 d = (vUv - vec2(0.5, 0.45)) * vec2(1.0, 1.25);
  float g = exp(-dot(d, d) * 9.0);
  // Not on the nook itself: its light falls on what is around it.
  vec2 e = abs(vUv - 0.5) - uHole;
  g *= smoothstep(-0.01, 0.03, max(e.x, e.y));
  gl_FragColor = vec4(uLight * g * uI, 1.0);
  #include <colorspace_fragment>
}`;

const loader = new THREE.TextureLoader();
const frameTex: Partial<Record<string, THREE.Texture>> = {};
function frameMap(style: string) {
  let t = frameTex[style];
  if (!t) { t = loader.load(`${ART}/frame-${style}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; frameTex[style] = t; }
  return t;
}

/** A door leaf's face: dark walnut with grain, a moulded panel and the arch's line. */
let doorTex: THREE.Texture | null = null;
function doorMap() {
  if (doorTex) return doorTex;
  const W = 64, H = 192, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3a2214'; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 2) { g.fillStyle = `rgba(${x % 6 ? 20 : 90},${x % 6 ? 10 : 55},0,${0.12 + ((x * 37) % 11) / 60})`; g.fillRect(x, 0, 1, H); }
  g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 3; g.strokeRect(10, 40, W - 20, H - 56);
  g.strokeStyle = 'rgba(200,150,80,0.35)'; g.lineWidth = 1; g.strokeRect(12.5, 42.5, W - 25, H - 61);
  doorTex = new THREE.CanvasTexture(c); doorTex.colorSpace = THREE.SRGBColorSpace;
  return doorTex;
}

/** One door leaf's outline: straight sides and its half of the arch. `side` -1 hangs from the left
 *  edge of the doorway, +1 from the right; the hinge is at x = 0. */
function leafShape(a: number, hs: number, rise: number, side: -1 | 1) {
  const s = new THREE.Shape();
  const k = -side; // towards the middle of the doorway
  s.moveTo(0, 0); s.lineTo(k * a, 0); s.lineTo(k * a, hs + rise);
  const N = 16;
  for (let i = 1; i <= N; i++) {
    const th = (i / N) * (Math.PI / 2);
    s.lineTo(k * a - k * a * Math.sin(th), hs + rise * Math.cos(th));
  }
  s.lineTo(0, 0);
  return s;
}

function Nook({ n, hovered, index, still }: { n: NookLayout; hovered: React.MutableRefObject<number>; index: number; still: boolean }) {
  const fr = FRAMES[n.frame], o = fr.opening;
  const { w, h } = n;
  // The doorway in the frame's own coordinates (centre of the frame at 0, 0).
  const ox0 = (o.u0 - 0.5) * w, ox1 = (o.u1 - 0.5) * w;
  const oyB = (0.5 - o.v1) * h, oyS = (0.5 - o.spring) * h, oyT = (0.5 - o.v0) * h;
  const a = (ox1 - ox0) / 2;

  const parts = useMemo(() => {
    const m = n.motion as WorldMotion;
    const map = loader.load(`${ART}/${n.world}.webp`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    // The world plane: behind the doorway, reaching past the far side.
    const pw = (ox1 - ox0) + REACH + 0.012, ph = (oyT - oyB) + 0.02;
    const picAspect = 2 / 3, planeAspect = pw / ph;
    // Cover: show the picture's full height and the middle of its width (or the reverse).
    let crop = new THREE.Vector4(0, 0, 1, 1);
    if (planeAspect < picAspect) { const s = planeAspect / picAspect; crop = new THREE.Vector4(0.5 - s / 2, 0, 0.5 + s / 2, 1); }
    else { const s = picAspect / planeAspect; crop = new THREE.Vector4(0, 0.5 - s / 2, 1, 0.5 + s / 2); }
    const lamps = (m.lamps ?? []).slice(0, 3).map(([x, y, r]) => new THREE.Vector3(x, y, r));
    while (lamps.length < 3) lamps.push(new THREE.Vector3());
    const light = new THREE.Color(m.light);
    const world = new THREE.ShaderMaterial({
      vertexShader: WORLD_VERT, fragmentShader: WORLD_FRAG,
      uniforms: {
        uMap: { value: map }, uT: { value: index * 13.7 }, uOpen: { value: 0 }, uCrop: { value: crop },
        uFlow: { value: new THREE.Vector4(...(m.flow ?? [0, 0, 0, 0])) },
        uRipple: { value: new THREE.Vector4(...(m.ripple ?? [0, 0, 0, 0])) },
        uMist: { value: new THREE.Vector4(...(m.mist ?? [0, 0, 0, 0])) },
        uLamps: { value: lamps }, uLampN: { value: Math.min(3, m.lamps?.length ?? 0) },
        uMotes: { value: m.motes === 'fireflies' ? 2 : m.motes === 'dust' ? 1 : 0 },
        uLight: { value: new THREE.Vector3(light.r, light.g, light.b) },
      },
    });
    const glow = new THREE.ShaderMaterial({
      vertexShader: WORLD_VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uLight: { value: new THREE.Vector3(light.r, light.g, light.b) }, uI: { value: 0.3 }, uHole: { value: new THREE.Vector2(0.5 / 3.2, 0.5 / 1.35) } },
    });
    const frame = new THREE.MeshStandardMaterial({ map: frameMap(n.frame), alphaTest: 0.5, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide });
    const door = new THREE.MeshStandardMaterial({ map: doorMap(), color: '#8a7a70', roughness: 0.6 });
    const brass = new THREE.MeshStandardMaterial({ color: '#c79a4a', metalness: 0.8, roughness: 0.35 });
    // Door leaves, cut to the doorway (a hair narrower, so they clear each other and the frame).
    const hs = oyS - oyB, rise = oyT - oyS;
    const ex = { depth: 0.0035, bevelEnabled: false, curveSegments: 1 };
    const leafL = new THREE.ExtrudeGeometry(leafShape(a - 0.0008, hs, rise - 0.0006, -1), ex);
    const leafR = new THREE.ExtrudeGeometry(leafShape(a - 0.0008, hs, rise - 0.0006, 1), ex);
    // Map the panel texture across each leaf's face.
    for (const [g, s] of [[leafL, -1], [leafR, 1]] as const) {
      const pos = g.attributes.position!, uv = g.attributes.uv!;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) * -s) / a, pos.getY(i) / (hs + rise));
      uv.needsUpdate = true;
    }
    return { world, glow, frame, door, brass, leafL, leafR, pw, ph };
  }, [n, index, ox0, ox1, oyB, oyS, oyT, a]);

  const leafL = useRef<THREE.Group>(null), leafR = useRef<THREE.Group>(null);
  const state = useRef({ open: 0, t: index * 13.7 });
  useFrame((_, dt) => {
    const s = state.current;
    const want = hovered.current === index ? 1 : 0;
    s.open += (want - s.open) * (1 - Math.exp(-dt * (want ? 4.5 : 3)));
    if (!still) s.t += dt;
    // At rest the doors breathe a little on their hinges, as if a draught came through from the other side.
    const sway = still ? 0 : Math.sin(s.t * 0.9) * 0.05 + Math.sin(s.t * 2.3) * 0.015;
    if (leafL.current) leafL.current.rotation.y = -(NEAR.rest + (NEAR.open - NEAR.rest) * s.open + sway * 0.4);
    if (leafR.current) leafR.current.rotation.y = FAR.rest + (FAR.open - FAR.rest) * s.open - sway;
    parts.world.uniforms.uT!.value = s.t;
    parts.world.uniforms.uOpen!.value = s.open;
    const fk = still ? 1 : 0.9 + 0.1 * Math.sin(s.t * 7.1) * Math.sin(s.t * 3.3);
    parts.glow.uniforms.uI!.value = (0.16 + 0.3 * s.open) * fk;
  });

  return (
    <group position={n.pos} rotation={[0, n.rotY, 0]}>
      {/* The world, behind the doorway. */}
      <mesh position={[ox0 + parts.pw / 2 - 0.006, (oyB + oyT) / 2, -DEPTH]} material={parts.world} renderOrder={3}>
        <planeGeometry args={[parts.pw, parts.ph]} />
      </mesh>
      {/* The carved frame. */}
      <mesh position={[0, 0, 0.002]} material={parts.frame} renderOrder={4}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {/* The doors, hung at the sides of the doorway, ajar. */}
      <group ref={leafL} position={[ox0 + 0.0004, oyB, -0.002]}>
        <mesh geometry={parts.leafL} material={parts.door} renderOrder={4} />
        <mesh position={[a * 0.82, (oyS - oyB) * 0.5, 0.004]} material={parts.brass} renderOrder={4}><sphereGeometry args={[0.0018, 8, 6]} /></mesh>
      </group>
      <group ref={leafR} position={[ox1 - 0.0004, oyB, -0.002]}>
        <mesh geometry={parts.leafR} material={parts.door} renderOrder={4} />
        <mesh position={[-a * 0.82, (oyS - oyB) * 0.5, 0.004]} material={parts.brass} renderOrder={4}><sphereGeometry args={[0.0018, 8, 6]} /></mesh>
      </group>
      {/* Its light on the books either side and the shelf below. */}
      <mesh position={[0, 0, 0.012]} material={parts.glow} renderOrder={6}>
        <planeGeometry args={[w * 3.2, h * 1.35]} />
      </mesh>
    </group>
  );
}

/** All the nooks, and which one is under the pointer (`underRef`, an index into `nooks`, or -1). */
export function BookNooks({ nooks, hover, underRef, still }: { nooks: NookLayout[]; hover: React.MutableRefObject<THREE.Vector2 | null>; underRef: React.MutableRefObject<number>; still: boolean }) {
  // Each frame's face on the plate, for picking from the pointer.
  const rects = useMemo(() => nooks.map((n) => {
    const m = new THREE.Matrix4().makeRotationY(n.rotY).setPosition(n.pos);
    const pts = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => new THREE.Vector3((sx! * n.w) / 2, (sy! * n.h) / 2, 0).applyMatrix4(m))
      .map((p) => [CX + (F * p.x) / -p.z, CY - (F * p.y) / -p.z] as const);
    return { u0: Math.min(...pts.map((p) => p[0])), u1: Math.max(...pts.map((p) => p[0])), v0: Math.min(...pts.map((p) => p[1])), v1: Math.max(...pts.map((p) => p[1])) };
  }), [nooks]);
  useFrame(() => {
    const p = hover.current;
    underRef.current = p ? rects.findIndex((r) => p.x >= r.u0 && p.x <= r.u1 && p.y >= r.v0 && p.y <= r.v1) : -1;
  });
  return <>{nooks.map((n, i) => <Nook key={n.world} n={n} index={i} hovered={underRef} still={still} />)}</>;
}
