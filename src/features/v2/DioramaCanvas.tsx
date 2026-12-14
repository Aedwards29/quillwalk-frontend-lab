import { useEffect, useRef } from 'react';
import { FIRE_COLOURS, LAMP_COLOURS, useEnvironment } from '../../state/environment';

export type VignetteId = 'study' | 'bookshelf' | 'desk' | 'window' | 'mantel';

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  kind: 'dust' | 'ember' | 'rain' | 'snow' | 'steam';
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Real-time Canvas atmospheric overlay for Variation 2's painterly 2.5D vignettes:
 * volumetric hearth flicker, rising embers, lamp glow, floating golden dust motes,
 * teacup steam, rain/snow across Gothic panes, and gentle starlight in shelf alcoves.
 */
export function DioramaCanvas({ vignette, reduced }: { vignette: VignetteId; reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth || window.innerWidth;
      h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const dust: Mote[] = Array.from({ length: 46 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.012,
      vy: -0.004 - Math.random() * 0.012,
      r: 0.9 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      kind: 'dust',
    }));

    const embers: Mote[] = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.025,
      vy: -0.04 - Math.random() * 0.065,
      r: 1.0 + Math.random() * 2.0,
      phase: Math.random() * Math.PI * 2,
      kind: 'ember',
    }));

    const weatherDrops: Mote[] = Array.from({ length: 85 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: -0.08,
      vy: 0.55 + Math.random() * 0.45,
      r: 1.0 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      kind: 'rain',
    }));

    const steam: Mote[] = Array.from({ length: 14 }, (_, i) => ({
      x: 0.57 + (Math.random() - 0.5) * 0.04,
      y: 0.44 - (i / 14) * 0.22,
      vx: (Math.random() - 0.5) * 0.006,
      vy: -0.024 - Math.random() * 0.016,
      r: 8 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      kind: 'steam',
    }));

    let last = performance.now();
    const start = last;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - start) / 1000;
      const env = useEnvironment.getState();
      const activeMotion = !reduced && env.animateAtmosphere;

      ctx.clearRect(0, 0, w, h);

      const fireColor = FIRE_COLOURS[env.fireColour] ?? FIRE_COLOURS.natural;
      const [fr, fg, fb] = hexToRgb(fireColor.light);
      const lampColor = LAMP_COLOURS[env.lampColour] ?? LAMP_COLOURS.warm;
      const [lr, lg, lb] = hexToRgb(lampColor.hex);

      // 1. Volumetric hearth flicker & embers
      if (env.fireOn && (vignette === 'study' || vignette === 'mantel' || vignette === 'desk')) {
        const fx = vignette === 'study' ? 0.87 : vignette === 'mantel' ? 0.48 : 0.90;
        const fy = vignette === 'study' ? 0.72 : vignette === 'mantel' ? 0.77 : 0.34;
        const flicker = activeMotion ? 0.82 + 0.16 * Math.sin(t * 6.4) + 0.08 * Math.sin(t * 14.2) : 0.9;
        const radius = w * (vignette === 'mantel' ? 0.42 : 0.28);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const grad = ctx.createRadialGradient(fx * w, fy * h, 4, fx * w, fy * h, radius);
        grad.addColorStop(0, `rgba(${fr},${fg},${fb},${0.32 * flicker})`);
        grad.addColorStop(0.45, `rgba(${fr},${Math.round(fg * 0.72)},${Math.round(fb * 0.45)},${0.14 * flicker})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Rising hearth embers
        const spreadX = vignette === 'mantel' ? 0.18 : 0.08;
        const baseY = vignette === 'mantel' ? 0.86 : vignette === 'desk' ? 0.44 : 0.78;
        const riseH = vignette === 'mantel' ? 0.34 : 0.22;
        for (const e of embers) {
          if (activeMotion) {
            e.y += e.vy * dt;
            e.x += (e.vx + Math.sin(t * 2.5 + e.phase) * 0.015) * dt;
            if (e.y < 0) {
              e.y = 1;
              e.x = Math.random();
            }
          }
          const px = (fx + (e.x - 0.5) * spreadX) * w;
          const py = (baseY - (1 - e.y) * riseH) * h;
          const alpha = Math.sin(e.y * Math.PI) * 0.85;
          ctx.fillStyle = `rgba(${fr},${Math.min(255, fg + 45)},${Math.min(255, fb + 30)},${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, e.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Lamp glow pool (Study & Desk)
      if (env.lampLevel > 0.05 && (vignette === 'study' || vignette === 'desk')) {
        const lx = vignette === 'study' ? 0.37 : 0.24;
        const ly = vignette === 'study' ? 0.56 : 0.28;
        const r = w * (vignette === 'desk' ? 0.38 : 0.22);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const g = ctx.createRadialGradient(lx * w, ly * h, 4, lx * w, ly * h, r);
        g.addColorStop(0, `rgba(${lr},${lg},${lb},${0.28 * env.lampLevel})`);
        g.addColorStop(0.55, `rgba(${lr},${lg},${lb},${0.09 * env.lampLevel})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // 3. Bookshelf sconce breathing halos + recessed world sparkle
      if (vignette === 'bookshelf') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const sconces = [0.022, 0.34, 0.658, 0.978];
        for (let i = 0; i < sconces.length; i++) {
          const pulse = activeMotion ? 0.86 + 0.14 * Math.sin(t * 1.8 + i * 1.9) : 0.92;
          const gx = sconces[i]! * w;
          const gy = 0.35 * h;
          const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, w * 0.11);
          g.addColorStop(0, `rgba(255,204,112,${0.26 * pulse})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
        // Subtle living shimmer inside the 5 recessed alcoves
        const alcoves = [
          { x: 0.145, y: 0.24, c: '160,185,255' },
          { x: 0.228, y: 0.58, c: '180,235,235' },
          { x: 0.498, y: 0.52, c: '255,198,118' },
          { x: 0.770, y: 0.35, c: '110,225,245' },
          { x: 0.812, y: 0.80, c: '175,200,255' },
        ];
        for (let i = 0; i < alcoves.length; i++) {
          const a = alcoves[i]!;
          const pulse = activeMotion ? 0.65 + 0.35 * Math.sin(t * 1.3 + i * 1.4) : 0.8;
          const g = ctx.createRadialGradient(a.x * w, a.y * h, 2, a.x * w, a.y * h, w * 0.08);
          g.addColorStop(0, `rgba(${a.c},${0.16 * pulse})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();
      }

      // 4. Subtle teacup steam on Desk vignette
      if (vignette === 'desk') {
        ctx.save();
        for (const s of steam) {
          if (activeMotion) {
            s.y += s.vy * dt;
            s.x += (s.vx + Math.sin(t * 1.2 + s.phase) * 0.008) * dt;
            if (s.y < 0.22) {
              s.y = 0.41;
              s.x = 0.58 + (Math.random() - 0.5) * 0.03;
            }
          }
          const progress = 1 - (s.y - 0.22) / 0.19;
          const alpha = Math.max(0, Math.sin(progress * Math.PI)) * 0.09;
          const g = ctx.createRadialGradient(s.x * w, s.y * h, 1, s.x * w, s.y * h, s.r * (0.8 + progress));
          g.addColorStop(0, `rgba(244,232,208,${alpha})`);
          g.addColorStop(1, 'rgba(244,232,208,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r * (0.8 + progress), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Weather particles (Rain / Snow / Lightning) on Window & Study
      if ((vignette === 'window' || vignette === 'study') && (env.weather === 'rain' || env.weather === 'storm' || env.weather === 'snow')) {
        ctx.save();
        // Clip weather cleanly inside the window bounds
        if (vignette === 'study') {
          ctx.beginPath();
          ctx.rect(w * 0.36, h * 0.06, w * 0.28, h * 0.52);
          ctx.clip();
        } else {
          ctx.beginPath();
          ctx.rect(w * 0.30, h * 0.02, w * 0.44, h * 0.76);
          ctx.clip();
        }
        const isSnow = env.weather === 'snow';
        for (const p of weatherDrops) {
          if (activeMotion) {
            p.y += (isSnow ? p.vy * 0.14 : p.vy * 1.15) * dt;
            p.x += (isSnow ? Math.sin(t * 1.1 + p.phase) * 0.03 : p.vx) * dt;
            if (p.y > 1) { p.y = 0; p.x = Math.random(); }
            if (p.x < 0) p.x = 1;
            if (p.x > 1) p.x = 0;
          }
          const px = (vignette === 'study' ? 0.36 + p.x * 0.28 : 0.30 + p.x * 0.44) * w;
          const py = (vignette === 'study' ? 0.06 + p.y * 0.52 : 0.02 + p.y * 0.76) * h;
          if (isSnow) {
            ctx.fillStyle = 'rgba(240,245,255,0.72)';
            ctx.beginPath();
            ctx.arc(px, py, p.r * 1.1, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.strokeStyle = 'rgba(205,222,242,0.34)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - 3, py + 15);
            ctx.stroke();
          }
        }
        // Soft distant lightning glow if explicitly enabled
        if (env.weather === 'storm' && env.lightning && activeMotion) {
          const flash = Math.pow(Math.max(0, Math.sin(t * 0.75) * Math.sin(t * 2.9 + 1.1)), 12);
          if (flash > 0.02) {
            ctx.fillStyle = `rgba(200,220,255,${flash * 0.22})`;
            ctx.fillRect(0, 0, w, h);
          }
        }
        ctx.restore();
      }

      // 6. Floating golden library dust motes across every vignette
      ctx.save();
      for (const m of dust) {
        if (activeMotion) {
          m.x += (m.vx + Math.sin(t * 0.5 + m.phase) * 0.005) * dt;
          m.y += m.vy * dt;
          if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
          if (m.x < -0.02) m.x = 1.02;
          if (m.x > 1.02) m.x = -0.02;
        }
        const twinkle = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(t * 1.4 + m.phase));
        ctx.fillStyle = `rgba(244,218,162,${twinkle})`;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (activeMotion) {
        raf = requestAnimationFrame(frame);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [vignette, reduced]);

  return <canvas ref={canvasRef} className="qw-diorama__fx" aria-hidden="true" />;
}
