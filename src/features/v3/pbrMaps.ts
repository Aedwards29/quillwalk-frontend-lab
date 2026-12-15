import * as THREE from 'three';

export interface PBRMapSet {
  map: THREE.Texture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

const pbrCache = new Map<string, PBRMapSet>();
let bookClothNormalCache: THREE.DataTexture | null = null;
let pageDeckleNormalCache: THREE.DataTexture | null = null;

/**
 * Generates real tangent-space Normal + Roughness maps from a photographic HTMLImageElement
 * via Sobel luminance gradients so wood pores, limewash trowel marks, stone, and velvet
 * catch light physically instead of looking like flat video-game boxes.
 */
function buildNormalAndRoughness(
  img: HTMLImageElement,
  size = 512,
  strength = 1.6,
  baseRoughness = 0.72,
): { normal: Uint8Array; rough: Uint8Array; size: number } {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, size, size);
  const src = ctx.getImageData(0, 0, size, size).data;

  const lum = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    lum[i] = (src[i * 4]! * 0.299 + src[i * 4 + 1]! * 0.587 + src[i * 4 + 2]! * 0.114) / 255;
  }

  const normal = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const sample = (x: number, y: number) => lum[((y + size) % size) * size + ((x + size) % size)]!;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const m = sample(x, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      normal[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      normal[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      normal[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      normal[idx + 3] = 255;

      // Darker pores/crevices stay rougher; raised fibers catch soft satin speculars
      const rv = Math.max(0.22, Math.min(0.98, baseRoughness + (0.5 - m) * 0.34));
      const rb = Math.round(rv * 255);
      rough[idx] = rb;
      rough[idx + 1] = rb;
      rough[idx + 2] = rb;
      rough[idx + 3] = 255;
    }
  }
  return { normal, rough, size };
}

/**
 * Loads a photographic surface texture and lazily populates real Sobel normal + roughness PBR maps.
 */
export function getPhotographicPBR(
  url: string,
  repeatX = 1,
  repeatY = 1,
  strength = 1.5,
  baseRoughness = 0.72,
): PBRMapSet {
  const key = `${url}|${repeatX}|${repeatY}|${strength}|${baseRoughness}`;
  const hit = pbrCache.get(key);
  if (hit) return hit;

  const size = 256;
  const map = new THREE.Texture();
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = 8;

  // Pre-allocate exact size×size GPU storage so WebGL2 glTexSubImage2D updates cleanly in-place
  const normalBuf = new Uint8Array(size * size * 4);
  const roughBuf = new Uint8Array(size * size * 4);
  const rInit = Math.round(baseRoughness * 255);
  for (let i = 0; i < size * size; i++) {
    const o = i * 4;
    normalBuf[o] = 128;
    normalBuf[o + 1] = 128;
    normalBuf[o + 2] = 255;
    normalBuf[o + 3] = 255;
    roughBuf[o] = rInit;
    roughBuf[o + 1] = rInit;
    roughBuf[o + 2] = rInit;
    roughBuf[o + 3] = 255;
  }

  const normalMap = new THREE.DataTexture(normalBuf, size, size);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, repeatY);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughBuf, size, size);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.needsUpdate = true;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    map.image = img;
    map.needsUpdate = true;

    const { normal, rough } = buildNormalAndRoughness(img, size, strength, baseRoughness);
    normalBuf.set(normal);
    normalMap.needsUpdate = true;

    roughBuf.set(rough);
    roughnessMap.needsUpdate = true;
  };
  img.src = url;

  const set: PBRMapSet = { map, normalMap, roughnessMap };
  pbrCache.set(key, set);
  return set;
}

/** Fine woven linen / morocco leather micro-grain tangent normal map for tactile 3D book covers & spines. */
export function getBookClothNormalMap(): THREE.DataTexture {
  if (bookClothNormalCache) return bookClothNormalCache;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Cross-hatched woven buckram linen thread relief + subtle organic morocco leather grain
      const warp = Math.sin(x * 1.18) * 0.55;
      const weft = Math.sin(y * 1.18) * 0.55;
      const grain = Math.sin(x * 0.27 + y * 0.31) * Math.cos(x * 0.19 - y * 0.23) * 0.35;
      const nx = Math.max(-1, Math.min(1, (warp + grain) * 0.42));
      const ny = Math.max(-1, Math.min(1, (weft - grain) * 0.42));
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = 240;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 5);
  tex.needsUpdate = true;
  bookClothNormalCache = tex;
  return tex;
}

/** Striated paper-leaf deckle normal map so book page edges look like hundreds of real paper sheets. */
export function getPageDeckleNormalMap(): THREE.DataTexture {
  if (pageDeckleNormalCache) return pageDeckleNormalCache;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Fine parallel paper signatures along X with slight organic flutter along Y
      const sheet = Math.sin(x * 1.85 + Math.sin(y * 0.08) * 0.6) * 0.65;
      const micro = Math.sin(x * 4.3 + y * 0.2) * 0.22;
      const nx = Math.max(-1, Math.min(1, (sheet + micro) * 0.55));
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = 128;
      data[idx + 2] = 236;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.needsUpdate = true;
  pageDeckleNormalCache = tex;
  return tex;
}
