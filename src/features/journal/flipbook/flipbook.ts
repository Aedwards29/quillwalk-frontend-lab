/*
 * A real-feeling book on the desk: sheets that bend as they turn, a spine, covers, soft shadows.
 * The sheet layout, progress-to-turn mapping, closed-book rotation and camera framing are adapted from
 * The Book of Qbject (src/flipbook.ts), MIT, Copyright (c) 2025 Qbject. See NOTICE.md.
 * The sleeping / awake / opening intro and the light that spills from the pages are our own.
 */
import * as THREE from 'three';
import { Sheet, approach, clamp } from './page';
import { isSoftwareRenderer } from '../../sanctuary/webgl';

export interface BookFaces {
  /** Every face in order: cover outside, cover inside, then each inner sheet front/back, back cover inside, back cover outside. */
  faces: THREE.Texture[];
  coverEdge: THREE.Texture; spine: THREE.Texture;
}
export type BookPhase = 'asleep' | 'awake' | 'opening' | 'open';

const PAGE_W = 764, PAGE_H = 1080;
const COVER_T = 5, PAGE_ROOT_T = 5, PAGE_T = 1, MARGIN = 8;
const CAMERA_ANGLE = (Math.PI / 2) * 0.24;
const FOV = 14;

export class Flipbook {
  readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 1200, 12000);
  private readonly group = new THREE.Group();
  private readonly sheets: Sheet[] = [];
  private readonly spineWidth: number;
  private readonly spot = new THREE.SpotLight(0xffe2b0, 60, 0, 0.7, 0.6, 0.4);
  private readonly ambient = new THREE.AmbientLight(0xffe9cc, 0.32);
  private readonly spill: THREE.Sprite;
  private readonly motes: THREE.Points;
  private readonly moteSeed: Float32Array;
  private progress = 0;          // 0 closed .. sheets.length closed at the back
  private target = 0;
  private dragFrom: number | null = null;
  private vertical = false;
  private sideShift = 1;          // -1 looks at the left page, 1 the right (phones show one page at a time)
  private sideTarget = 1;
  private wake = 0;               // 0 asleep .. 1 awake
  private wakeTarget = 0;
  private flare = 0;
  private clock = 0;
  private lite = false;
  private openStart = 0;
  phase: BookPhase = 'asleep';
  onPhase: (p: BookPhase) => void = () => {};
  onSpread: (spread: number) => void = () => {};
  private lastSpread = -1;

  constructor(private readonly book: BookFaces, private readonly reduced: boolean) {
    this.canvas = document.createElement('canvas');
    // On a software renderer (no GPU) keep it light: no shadows, no antialiasing, one pixel per pixel.
    const lite = isSoftwareRenderer();
    this.lite = lite;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: !lite, alpha: true });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(lite ? 0.5 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !lite;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const n = book.faces.length / 2;
    for (let i = 0; i < n; i++) {
      const isCover = i === 0 || i === n - 1;
      const s = new Sheet({
        faces: { front: book.faces[i * 2]!, back: book.faces[i * 2 + 1]!, edge: isCover ? book.coverEdge : undefined },
        width: isCover ? PAGE_W + MARGIN + COVER_T : PAGE_W,
        height: isCover ? PAGE_H + MARGIN * 2 : PAGE_H,
        thickness: isCover ? COVER_T : PAGE_T, rootThickness: isCover ? COVER_T : PAGE_ROOT_T,
        isCover, isFrontCover: i === 0, edgeColor: 0xd8c7a0,
      });
      this.sheets.push(s);
    }
    this.scene.add(this.ambient);
    this.spot.position.set(250, 500, 1500);
    this.spot.castShadow = true;
    this.spot.shadow.bias = -0.0001;
    this.spot.shadow.mapSize.set(1024, 1024);
    this.spot.shadow.camera.near = 500; this.spot.shadow.camera.far = 3500;
    this.scene.add(this.spot, this.spot.target);
    this.scene.add(this.group);

    this.spineWidth = (this.sheets.length - 2) * PAGE_ROOT_T;
    const spineMat = new THREE.MeshStandardMaterial({ map: book.spine, roughness: 0.55 });
    const spine = new THREE.Mesh(new THREE.BoxGeometry(this.spineWidth, PAGE_H + MARGIN * 2, COVER_T), spineMat);
    spine.position.z = COVER_T / 2; spine.castShadow = true; spine.receiveShadow = true;
    this.group.add(spine);

    let shift = 0;
    this.sheets.forEach((s, i) => {
      this.group.add(s.pivot);
      if (s.isCover) {
        s.pivot.position.z = COVER_T;
        s.pivot.position.x = (this.spineWidth / 2) * (i ? 1 : -1);
      } else {
        const left = shift + s.rootThickness / 2;
        s.setElevation(left * 0.7, (this.spineWidth - left) * 0.7);
        s.pivot.position.z = COVER_T * 1.5;
        s.pivot.position.x = -this.spineWidth / 2 + shift + s.rootThickness / 2;
        shift += s.rootThickness;
      }
    });

    // A shadow-catcher under the book, so it sits on whatever is behind the canvas.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 4000), new THREE.ShadowMaterial({ opacity: 0.45 }));
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Light that spills from the pages as the cover lifts.
    const glow = document.createElement('canvas'); glow.width = glow.height = 256;
    const g = glow.getContext('2d')!;
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,236,190,1)'); grad.addColorStop(0.35, 'rgba(255,200,120,0.45)'); grad.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
    const glowTex = new THREE.CanvasTexture(glow); glowTex.colorSpace = THREE.SRGBColorSpace;
    this.spill = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    this.spill.position.set(0, 0, 300); this.spill.scale.set(2200, 2200, 1); this.spill.renderOrder = 200;
    this.scene.add(this.spill);

    // Motes of gold dust drifting up from the book while it is awake.
    const N = reduced ? 0 : 70;
    this.moteSeed = new Float32Array(N * 4);
    for (let i = 0; i < N * 4; i++) this.moteSeed[i] = Math.random();
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: 0xffd99a, size: 9, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.motes.renderOrder = 201;
    this.scene.add(this.motes);
  }

  get pageCount() { return this.sheets.length; }
  /** Which spread is showing: 0 closed, 1..n-1 open spreads, n closed at the back. */
  get spread() { return Math.round(this.progress); }

  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.vertical = (PAGE_W * 2) / PAGE_H > this.camera.aspect;
    if (!this.vertical) this.sideTarget = 0;
  }

  /** The pointer is near: the book stirs. */
  setNear(near: boolean) {
    if (this.phase === 'asleep' || this.phase === 'awake') {
      this.wakeTarget = near ? 1 : 0;
      this.setPhase(near ? 'awake' : 'asleep');
    }
  }

  open() {
    if (this.phase === 'open' || this.phase === 'opening') return;
    this.wakeTarget = 1;
    this.setPhase('opening');
    this.target = 1;
    this.openStart = performance.now();
    if (this.reduced) { this.progress = 1; this.setPhase('open'); this.announce(); }
  }

  turn(dir: 1 | -1) {
    if (this.phase !== 'open') return;
    if (this.vertical) {
      // One page at a time on a phone: look across the spread before turning.
      if (dir > 0 && this.sideTarget < 0) { this.sideTarget = 1; return; }
      if (dir < 0 && this.sideTarget > 0 && this.target > 1) { this.sideTarget = -1; return; }
    }
    // Stay open: never turn past the first or last spread from the buttons.
    this.target = clamp(Math.round(this.target) + dir, 1, this.sheets.length - 1);
    if (this.vertical) this.sideTarget = dir > 0 ? -1 : 1;
    if (this.reduced) this.progress = this.target;
    this.announce();
  }

  /** Dragging across the page turns it with your finger; let go and it finishes the turn. */
  dragStart() { if (this.phase === 'open') this.dragFrom = this.progress; }
  dragBy(dxPx: number) {
    if (this.dragFrom === null) return;
    const base = Math.round(this.dragFrom);
    const v = this.dragFrom - dxPx / (this.canvas.clientWidth * 0.45);
    this.progress = clamp(v, Math.max(1, base - 1), Math.min(this.sheets.length - 1, base + 1));
    this.target = this.progress;
  }
  dragEnd() {
    if (this.dragFrom === null) return;
    const from = this.dragFrom; this.dragFrom = null;
    const d = this.progress - from;
    this.target = clamp(Math.abs(d) > 0.18 ? Math.round(from) + Math.sign(d) : Math.round(from), 1, this.sheets.length - 1);
    if (this.vertical && this.target !== Math.round(from)) this.sideTarget = this.target > from ? -1 : 1;
    this.announce();
  }

  /** Says which spread is coming as soon as a turn is decided, not when the animation lands. */
  private announce() { const s = Math.round(this.target); if (s !== this.lastSpread) { this.lastSpread = s; this.onSpread(s); } }

  private setPhase(p: BookPhase) { if (p !== this.phase) { this.phase = p; this.onPhase(p); } }

  /** Advance and draw one frame. Returns true while anything is still moving. */
  frame(dt: number): boolean {
    this.clock += dt;
    const was = this.progress;
    if (this.phase === 'opening' && !this.reduced) {
      // The cover lifts on a set curve: a slow start as it unsticks, then it falls open.
      // Wall-clock timed, so a slow device opens it on time rather than in slow motion.
      const u = Math.min(1, (performance.now() - this.openStart) / 1700);
      this.progress = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    } else if (this.dragFrom === null) this.progress = this.reduced ? this.target : approach(this.progress, this.target, 4.5, dt);
    if (this.phase !== 'opening' && Math.abs(this.progress - this.target) < 0.0015 && this.dragFrom === null) this.progress = this.target;
    if (this.phase === 'opening' && this.progress >= 0.999) { this.progress = 1; this.setPhase('open'); this.announce(); }
    this.sideShift = this.reduced ? this.sideTarget : approach(this.sideShift, this.sideTarget, 5, dt);
    this.wake = this.reduced ? this.wakeTarget : approach(this.wake, this.wakeTarget, 3, dt);
    const opening = clamp(this.progress, 0, 1);
    // The flare rises as the cover lifts, then settles into a soft glow.
    const flareTarget = this.phase === 'asleep' ? 0 : this.phase === 'awake' ? 0.18 + 0.06 * Math.sin(this.clock * 2) : Math.sin(Math.PI * Math.min(1, opening * 1.15)) * 0.95 + (this.phase === 'open' ? 0.08 : 0);
    this.flare = this.reduced ? 0 : approach(this.flare, flareTarget, 4, dt);

    const n = this.sheets.length;
    const p = this.progress;
    const openFactor = Math.min(p, n - p, 1);
    this.sheets.forEach((s, i) => {
      let tp: number;
      if (i >= p) tp = openFactor;
      else if (i < Math.floor(p)) tp = -openFactor;
      else if (s.isCover) tp = i ? openFactor : -openFactor;
      else tp = (p % 1) * -2 + 1;
      s.setTurnProgress(tp);
      s.bendingEnabled = p >= 1 && p <= n - 1;
      s.mesh.renderOrder = Math.abs(p - 0.5 - i);
      if (s.needsUpdate()) s.update(dt);
    });

    // A closed book lies flat; as it opens it swings round its spine (the sheets stand up as they open).
    let angle = p < 1 ? 1 - p : p > n - 1 ? n - 1 - p : 0;
    angle *= Math.PI / 2;
    this.group.rotation.y = angle;
    const pivot = new THREE.Vector3((this.spineWidth / 2) * (angle < 0 ? -1 : 1), 0, COVER_T);
    const c = Math.cos(-angle), sn = Math.sin(-angle);
    this.group.position.x = -pivot.x * c + pivot.z * sn + pivot.x;
    this.group.position.z = -pivot.x * sn - pivot.z * c + pivot.z;
    // Asleep it breathes a little; awake it lifts towards you.
    this.group.position.z += this.wake * 18 * (1 - opening) + (this.reduced ? 0 : Math.sin(this.clock * 1.4) * 2 * (1 - opening));

    this.frameCamera(openFactor);
    this.spill.material.opacity = this.flare * 0.85;
    this.spill.position.x = (1 - opening) * PAGE_W * 0.5;
    this.spot.intensity = 60 * (0.75 + 0.25 * this.wake) + this.flare * 30;
    this.ambient.intensity = 0.28 + 0.08 * this.wake;
    this.updateMotes(dt);

    this.renderer.render(this.scene, this.camera);
    return was !== this.progress || Math.abs(this.sideShift - this.sideTarget) > 0.001 || Math.abs(this.wake - this.wakeTarget) > 0.001
      || this.phase === 'opening' || Math.abs(this.flare - flareTarget) > 0.002 || this.sheets.some((s) => s.needsUpdate())
      // Resting on the desk it breathes and the dust drifts; skipped where there is no GPU to spare.
      || ((this.phase === 'asleep' || this.phase === 'awake') && !this.lite && !this.reduced);
  }

  private frameCamera(openFactor: number) {
    // Frame the open spread (or one page on a phone), tilted a little as if you lean over the desk.
    const halfW = this.vertical ? PAGE_W * 0.6 : PAGE_W;
    const shift = this.vertical ? (PAGE_W * this.sideShift) / 2 : 0;
    const closedNudge = (1 - openFactor) * PAGE_W * 0.5;
    const cx = shift + closedNudge * (this.progress > 1 ? -1 : 1) * (this.vertical ? 0 : 1);
    const cy = -PAGE_H * 0.011;
    const fovY = THREE.MathUtils.degToRad(FOV);
    const hFov = 2 * Math.atan(Math.tan(fovY / 2) * this.camera.aspect);
    const margin = 1.1 + (0.22 - 0.06 * this.wake) * (1 - openFactor);
    const dist = Math.max((halfW * margin) / Math.tan(hFov / 2), ((PAGE_H / 2) * margin) / Math.tan(fovY / 2));
    const dir = new THREE.Vector3(0, -Math.sin(CAMERA_ANGLE), Math.cos(CAMERA_ANGLE));
    const center = new THREE.Vector3(cx, cy, 0);
    this.camera.position.copy(center).addScaledVector(dir, dist);
    this.camera.lookAt(center);
    this.spot.target.position.set(cx, 0, 0);
  }

  private updateMotes(dt: number) {
    const pos = this.motes.geometry.attributes.position as THREE.BufferAttribute;
    const N = pos.count;
    if (!N) return;
    const strength = clamp(this.wake * 0.5 + this.flare, 0, 1);
    (this.motes.material as THREE.PointsMaterial).opacity = strength * 0.9;
    for (let i = 0; i < N; i++) {
      const s = this.moteSeed;
      s[i * 4 + 3] = (s[i * 4 + 3]! + dt * (0.08 + s[i * 4 + 2]! * 0.12)) % 1;
      const life = s[i * 4 + 3]!;
      const x = (s[i * 4]! - 0.5) * PAGE_W * 1.6 + Math.sin(this.clock * 0.7 + i) * 20;
      const y = (s[i * 4 + 1]! - 0.5) * PAGE_H * 0.9;
      pos.setXYZ(i, x, y, 40 + life * 700);
    }
    pos.needsUpdate = true;
  }

  dispose() {
    for (const s of this.sheets) s.dispose();
    for (const t of this.book.faces) t.dispose();
    this.book.coverEdge.dispose(); this.book.spine.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
