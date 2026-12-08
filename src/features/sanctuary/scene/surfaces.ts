import * as THREE from 'three';

/**
 * Physically based surfaces for the room shell, painted here (no texture downloads):
 * oak with grain, floor planks with seams and staggered joints, and lime plaster. They are
 * mapped triplanar in world space, so any box of any size gets correctly scaled grain without UVs.
 */
export type SurfaceKind = 'wood' | 'planks' | 'plaster';

function rng(seed: number) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, rnd: () => number) => void, seed: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (g) draw(g, rng(seed));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function grain(g: CanvasRenderingContext2D, rnd: () => number, x: number, y: number, w: number, h: number, density = 1) {
  // Long streaks with slow waviness, darker late-wood lines and a few knots.
  for (let i = 0; i < 90 * density; i++) {
    const yy = y + rnd() * h; const a = 0.04 + rnd() * 0.12; const wav = rnd() * 6; const ph = rnd() * 6;
    g.strokeStyle = `rgba(40,22,10,${a})`; g.lineWidth = 0.6 + rnd() * 1.8;
    g.beginPath();
    for (let xx = x; xx <= x + w; xx += 8) g.lineTo(xx, yy + Math.sin(xx / w * wav + ph) * 3);
    g.stroke();
  }
  for (let k = 0; k < 2 * density; k++) {
    if (rnd() > 0.5) continue;
    const kx = x + rnd() * w; const ky = y + rnd() * h;
    const r = g.createRadialGradient(kx, ky, 0, kx, ky, 10 + rnd() * 8);
    r.addColorStop(0, 'rgba(60,34,16,0.22)'); r.addColorStop(1, 'rgba(45,25,12,0)');
    g.fillStyle = r; g.beginPath(); g.ellipse(kx, ky, 30, 7, 0, 0, Math.PI * 2); g.fill();
  }
}

const textures: Partial<Record<SurfaceKind, THREE.Texture>> = {};
function texture(kind: SurfaceKind): THREE.Texture {
  if (textures[kind]) return textures[kind]!;
  let t: THREE.Texture;
  if (kind === 'wood') {
    t = canvasTex(1024, 512, (g, rnd) => { g.fillStyle = '#f4efe8'; g.fillRect(0, 0, 1024, 512); grain(g, rnd, 0, 0, 1024, 512, 3); }, 3);
  } else if (kind === 'planks') {
    t = canvasTex(1024, 1024, (g, rnd) => {
      g.fillStyle = '#f2ece4'; g.fillRect(0, 0, 1024, 1024);
      const rows = 8; const ph = 1024 / rows;
      for (let r = 0; r < rows; r++) {
        let x = -rnd() * 400;
        while (x < 1024) {
          const len = 380 + rnd() * 420; const shade = 0.86 + rnd() * 0.16;
          g.fillStyle = `rgba(255,250,244,${1 - shade})`; g.fillRect(x, r * ph, len, ph);
          g.fillStyle = `rgba(30,16,8,${(1 - shade) * 0.8})`; g.fillRect(x, r * ph, len, ph);
          grain(g, rnd, x, r * ph + 2, len, ph - 4, 0.5);
          g.fillStyle = 'rgba(25,12,5,0.55)'; g.fillRect(x, r * ph, 2, ph);   // butt joint
          x += len;
        }
        g.fillStyle = 'rgba(20,10,4,0.6)'; g.fillRect(0, r * ph, 1024, 2);  // seam between rows
      }
    }, 7);
  } else {
    t = canvasTex(512, 512, (g, rnd) => {
      g.fillStyle = '#f3efe9'; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 1400; i++) {
        const x = rnd() * 512; const y = rnd() * 512; const r = 4 + rnd() * 26;
        const d = g.createRadialGradient(x, y, 0, x, y, r);
        const dark = rnd() > 0.5;
        d.addColorStop(0, dark ? 'rgba(60,40,25,0.05)' : 'rgba(255,255,255,0.06)'); d.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }, 11);
  }
  textures[kind] = t;
  return t;
}

const SCALE: Record<SurfaceKind, number> = { wood: 0.9, planks: 0.42, plaster: 0.6 };
const cache = new Map<string, THREE.MeshStandardMaterial>();

/** A shared PBR material for a shell surface, tinted by `color`. */
let lite = false;
/** The lowest detail level (no shadows) skips the textured surfaces: plain colours are far cheaper to draw. */
export function setSurfaceLite(on: boolean) { lite = on; }

export function surface(kind: SurfaceKind, color: string, roughness = 0.75, metalness = 0): THREE.MeshStandardMaterial {
  const key = `${kind}|${color}|${roughness}|${metalness}|${lite ? 'lite' : 'rich'}`;
  const hit = cache.get(key); if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  if (lite) { cache.set(key, m); return m; }
  const map = texture(kind);
  m.customProgramCacheKey = () => `tri-${kind}`;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.triMap = { value: map };
    shader.uniforms.triScale = { value: SCALE[kind] };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTriPos;\nvarying vec3 vTriNormal;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvTriPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvTriNormal = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D triMap;\nuniform float triScale;\nvarying vec3 vTriPos;\nvarying vec3 vTriNormal;\nvec3 triSample;')
      .replace('#include <map_fragment>', `
        vec3 tw = pow(abs(normalize(vTriNormal)), vec3(4.0)); tw /= (tw.x + tw.y + tw.z);
        // Grain runs along the longer horizontal axis of each face.
        vec3 sx = texture2D(triMap, vec2(vTriPos.z, vTriPos.y) * triScale).rgb;
        vec3 sy = texture2D(triMap, vec2(vTriPos.x, vTriPos.z) * triScale).rgb;
        vec3 sz = texture2D(triMap, vec2(vTriPos.x, vTriPos.y) * triScale).rgb;
        triSample = sx * tw.x + sy * tw.y + sz * tw.z;
        diffuseColor.rgb *= triSample;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * (0.82 + 0.36 * (1.0 - triSample.r));');
  };
  cache.set(key, m);
  return m;
}
