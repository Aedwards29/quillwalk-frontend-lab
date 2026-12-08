/*
 * One sheet of the journal: a bendable box whose spine-side edge is fixed and whose far edge follows a
 * Bézier curve as it turns. Adapted from The Book of Qbject (src/page.ts), MIT, Copyright (c) 2025
 * Qbject. See NOTICE.md. Textures are our own canvases.
 */
import * as THREE from 'three';

export const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1);
const cosineInterpolate = (a: number, b: number, t: number) => a + (b - a) * ((1 - Math.cos(Math.PI * t)) / 2);
const angleOf = (v: THREE.Vector2) => Math.atan2(v.y, v.x);
export function approach(v: number, target: number, speed: number, dt: number) {
  const d = target - v;
  return Math.abs(d) < 0.0001 ? target : v + d * (1 - Math.exp(-speed * dt));
}

export interface SheetFaces { front: THREE.Texture; back: THREE.Texture; edge?: THREE.Texture }
export interface SheetParams {
  faces: SheetFaces; width: number; height: number; thickness: number; rootThickness: number;
  isCover: boolean; isFrontCover: boolean; edgeColor: number;
}

export class Sheet {
  readonly width: number; readonly height: number; readonly thickness: number; readonly rootThickness: number;
  readonly isCover: boolean; private readonly isFrontCover: boolean;
  elevationLeft = 0; elevationRight = 0;
  readonly mesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial[]>;
  readonly pivot = new THREE.Group();
  turnProgress = 0; turnProgressLag = 0;
  bendingEnabled = true;
  private readonly rel: THREE.Vector3[] = [];
  private updated = false;

  constructor(p: SheetParams) {
    this.width = p.width; this.height = p.height; this.thickness = p.thickness; this.rootThickness = p.rootThickness;
    this.isCover = p.isCover; this.isFrontCover = p.isFrontCover;
    const face = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, vertexColors: !this.isCover, roughness: this.isCover ? 0.55 : 0.92, metalness: 0 });
    const edge = p.faces.edge;
    const side = () => new THREE.MeshStandardMaterial(edge ? { map: edge, roughness: 0.6 } : { color: new THREE.Color(p.edgeColor), roughness: 0.95 });
    const materials = [face(p.faces.back), face(p.faces.front), side(), side(), side(), side()];
    const geometry = new THREE.BoxGeometry(this.thickness, this.height, this.width, 1, 1, this.isCover ? 1 : 20);
    this.mesh = new THREE.Mesh(geometry, materials);
    this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.pivot.add(this.mesh);

    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const uv = geometry.attributes.uv as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const c = new THREE.Vector3(pos.getX(i) / this.thickness + 0.5, pos.getY(i) / this.height + 0.5, pos.getZ(i) / this.width + 0.5);
      if (!this.isCover) {
        // More vertices near the spine, where the page bends most.
        c.z = cosineInterpolate(0, 2, c.z / 2);
        uv.setXY(i, c.x > 0.5 ? 1 - c.z : c.z, c.y);
      }
      this.rel[i] = c;
      // A little shade into the gutter, by vertex colour.
      const darken = clamp((1 - c.z) ** 4 - 0.6, 0, 1);
      colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = 1 - darken;
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    uv.needsUpdate = true;
  }

  curve(): THREE.Curve<THREE.Vector2> {
    if (this.isCover) {
      const back = this.rootThickness;
      const leftShift = (this.rootThickness / 2) * (this.isFrontCover ? 1 : -1);
      const a = (-this.turnProgress + 1) * (Math.PI / 2);
      const dir = new THREE.Vector2(Math.cos(a), Math.sin(a));
      const perp = new THREE.Vector2(-dir.y, dir.x);
      const p0 = new THREE.Vector2().addScaledVector(dir, -back).addScaledVector(perp, leftShift);
      const p2 = new THREE.Vector2().addScaledVector(dir, this.width - back).addScaledVector(perp, leftShift);
      return new THREE.QuadraticBezierCurve(p0, new THREE.Vector2().addVectors(p0, p2).multiplyScalar(0.5), p2);
    }
    const pp = Math.abs(this.turnProgress) * (Math.PI / 2);
    const maxH = this.turnProgress > 0 ? this.elevationRight : this.elevationLeft;
    const p2elev = Math.sin(pp) * (maxH + 30) * 2;
    const p34elev = (1 - Math.cos(pp)) * maxH;
    const at = (tp: number, dist: number) => new THREE.Vector2(Math.sin(tp * (Math.PI / 2)) * dist, Math.cos(tp * (Math.PI / 2)) * dist + p34elev);
    return new THREE.CubicBezierCurve(new THREE.Vector2(), new THREE.Vector2(0, p2elev), at(this.turnProgress, this.width * 0.5), at(this.turnProgressLag, this.width));
  }

  update(dt: number) {
    // The free edge trails the turn a little (paper has weight), then straightens.
    const target = this.bendingEnabled ? clamp(this.turnProgress * 1.1, -1, 1) : this.turnProgress;
    this.turnProgressLag = approach(this.turnProgressLag, target, this.bendingEnabled ? 5 : 25, dt);
    const curve = this.curve();
    const stretch = Math.max(curve.getLength() / this.width, 1);
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const r = this.rel[i]!;
      const p = curve.getPointAt(r.z / stretch);
      const dir = angleOf(curve.getTangentAt(r.z)) + Math.PI / 2;
      const th = lerp(this.rootThickness, this.thickness, r.z);
      const sign = -Math.sign(r.x - 0.5);
      pos.setX(i, p.x + Math.cos(dir) * (th / 2) * sign);
      pos.setZ(i, p.y + Math.sin(dir) * (th / 2) * sign);
    }
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this.mesh.geometry.computeBoundingSphere();
    this.updated = true;
  }

  needsUpdate() {
    if (!this.updated) return true;
    return (this.turnProgress !== 1 && this.turnProgress !== -1 && this.turnProgress !== 0) || this.turnProgress !== this.turnProgressLag;
  }

  setTurnProgress(tp: number) {
    if (tp === this.turnProgress) return;
    if (!this.bendingEnabled) this.turnProgressLag += tp - this.turnProgress;
    this.turnProgress = tp; this.updated = false;
  }

  setElevation(left: number, right: number) {
    if (this.isCover) return;
    this.elevationLeft = left; this.elevationRight = right;
  }

  dispose() {
    this.mesh.geometry.dispose();
    for (const m of this.mesh.material) m.dispose();
  }
}
