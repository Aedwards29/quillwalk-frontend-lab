/**
 * The hourglass's glass and sand. The Meshy model painted its bulbs as milky white porcelain, so the
 * bulbs are given clear glass here (a faint body, brighter at the rims where glass catches the room)
 * and real sand inside: a heap in the lower bulb, the rest settled into the neck of the upper one,
 * and a thread of sand falling between. The sand runs down over a few minutes; turn the glass over
 * and it runs back. The bulbs' shape is read from the model, so the sand fits inside them.
 */
import * as THREE from 'three';

const RUN_SECONDS = 150;
const BINS = 40;

type Bulbs = { cx: number; cz: number; y0: number; y1: number; neck: number; r: (y: number) => number };

/** The glass's radius at each height, about its own axis, in the holder's space. */
function measure(glass: THREE.Mesh, holder: THREE.Object3D): Bulbs {
  holder.updateMatrixWorld(true);
  const toHolder = new THREE.Matrix4().copy(holder.matrixWorld).invert().multiply(glass.matrixWorld);
  const pos = glass.geometry.getAttribute('position');
  const v = new THREE.Vector3();
  const pts: THREE.Vector3[] = [];
  const box = new THREE.Box3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(toHolder); pts.push(v.clone()); box.expandByPoint(v); }
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  const y0 = box.min.y, y1 = box.max.y, span = y1 - y0;
  const rad = new Float32Array(BINS);
  for (const p of pts) {
    const b = Math.min(BINS - 1, Math.max(0, Math.floor(((p.y - y0) / span) * BINS)));
    rad[b] = Math.max(rad[b]!, Math.hypot(p.x - cx, p.z - cz));
  }
  // Fill empty bins from their neighbours, then find the neck (the narrowest middle bin).
  for (let i = 0; i < BINS; i++) if (!rad[i]) rad[i] = rad[i - 1] ?? rad[i + 1] ?? 0;
  let neckBin = BINS / 2;
  for (let i = Math.floor(BINS * 0.3); i < BINS * 0.7; i++) if (rad[i]! < rad[neckBin]!) neckBin = i;
  const r = (y: number) => {
    const f = Math.min(BINS - 1, Math.max(0, ((y - y0) / span) * BINS - 0.5));
    const i = Math.floor(f), t = f - i;
    return rad[i]! * (1 - t) + rad[Math.min(BINS - 1, i + 1)]! * t;
  };
  return { cx, cz, y0, y1, neck: y0 + ((neckBin + 0.5) / BINS) * span, r };
}

/** Sand in one bulb, as a lathe profile. `end` is the bulb's far end; `onTop` says whether the bulb
 *  is the upper one (sand settled into its neck) or the lower one (a heap on its floor). */
function profile(b: Bulbs, end: number, amount: number, onTop: boolean) {
  const d = Math.sign(end - b.neck), H = Math.abs(end - b.neck) * 0.86;
  const L = H * Math.pow(Math.max(0, amount), 0.75);
  const pts: THREE.Vector2[] = [];
  const inner = (y: number) => b.r(y) * 0.86;
  if (L < H * 0.01) return null;
  const N = 14;
  if (onTop) {
    // From the neck up to the level, filling the bulb; the surface dips a little towards the hole.
    const base = b.neck + d * H * 0.04;
    pts.push(new THREE.Vector2(0, base));
    for (let k = 0; k <= N; k++) { const y = base + d * L * (k / N); pts.push(new THREE.Vector2(inner(y), y)); }
    const top = base + d * L;
    pts.push(new THREE.Vector2(inner(top) * 0.5, top - d * L * 0.06));
    pts.push(new THREE.Vector2(0, top - d * L * 0.14));
  } else {
    // A heap on the far end, as wide as the bulb at its foot and coming to a soft peak.
    const foot = end - d * H * 0.02;
    const peak = L * 1.35;
    pts.push(new THREE.Vector2(0, foot));
    for (let k = 0; k <= N; k++) {
      const s = peak * (k / N), y = foot - d * s;
      const cone = (peak - s) / (peak * 0.55);
      pts.push(new THREE.Vector2(inner(y) * Math.min(1, Math.max(0, cone)), y));
    }
  }
  // The lathe turns about Y and wants its profile ordered along it.
  if (pts[0]!.y > pts[pts.length - 1]!.y) pts.reverse();
  return pts;
}

export function dressHourglass(holder: THREE.Object3D) {
  let glass: THREE.Mesh | null = null;
  holder.traverse((o) => { if (o.name === 'glass') o.traverse((m) => { if ((m as THREE.Mesh).isMesh) glass = m as THREE.Mesh; }); });
  if (!glass) return null;
  const g = glass as THREE.Mesh;
  const b = measure(g, holder);

  const mat = new THREE.MeshPhysicalMaterial({
    color: '#f3efe6', metalness: 0, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05,
    transparent: true, depthWrite: false, envMapIntensity: 1.6,
  });
  // Glass is nearly invisible face-on and bright at its rims.
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2);
      diffuseColor.a = mix(0.07, 0.62, rim);
      #include <opaque_fragment>`);
  };
  g.material = mat;
  g.renderOrder = 5;
  g.castShadow = false;

  const sandMat = new THREE.MeshStandardMaterial({ color: '#c8a26a', roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const upper = new THREE.Mesh(new THREE.BufferGeometry(), sandMat);
  const lower = new THREE.Mesh(new THREE.BufferGeometry(), sandMat);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), sandMat);
  for (const m of [upper, lower, thread]) { m.position.set(b.cx, 0, b.cz); m.castShadow = false; holder.add(m); }

  const state = { a: 0.62, built: -1, wasUp: true };
  const build = (aUp: boolean) => {
    // `a` is the sand in the end that is up when the glass stands as modelled (y1).
    const top = aUp ? b.y1 : b.y0, bottom = aUp ? b.y0 : b.y1;
    const inTop = aUp ? state.a : 1 - state.a;
    const p1 = profile(b, top, inTop, true), p2 = profile(b, bottom, 1 - inTop, false);
    upper.geometry.dispose(); lower.geometry.dispose();
    upper.geometry = p1 ? new THREE.LatheGeometry(p1, 20) : new THREE.BufferGeometry();
    lower.geometry = p2 ? new THREE.LatheGeometry(p2, 20) : new THREE.BufferGeometry();
    // The falling thread: from the neck to the top of the heap below.
    const heapTop = p2 ? (aUp ? Math.max(...p2.map((p) => p.y)) : Math.min(...p2.map((p) => p.y))) : bottom;
    const len = Math.abs(b.neck - heapTop);
    thread.visible = inTop > 0.005 && len > 0;
    thread.scale.set(b.r(b.neck) * 0.22, len, b.r(b.neck) * 0.22);
    thread.position.y = (b.neck + heapTop) / 2;
  };

  /** Called each frame with the glass's current turn (radians about its middle). */
  return (dt: number, turn: number, still: boolean) => {
    const up = Math.cos(turn);
    const aUp = up > 0;
    // While it is being turned over (on its side) the sand holds still.
    if (Math.abs(up) > 0.9 && !still) {
      state.a = Math.min(1, Math.max(0, state.a + (aUp ? -1 : 1) * (dt / RUN_SECONDS)));
    }
    // Rebuild a few times a second (the sand moves slowly), and at once when turned over.
    const step = Math.round(state.a * 400);
    if (step !== state.built || aUp !== state.wasUp) { state.built = step; state.wasUp = aUp; build(aUp); }
    thread.visible = thread.visible && Math.abs(up) > 0.9;
  };
}
