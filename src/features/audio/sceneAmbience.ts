/**
 * The sound of what is outside the window, synthesised like the rest of the room: each scene has a bed
 * (wind, water, a hum) and things that happen in it now and then (birdsong, a gull, a trebuchet's
 * crash, a dragon's roar, a beep from the base, a laser). Heard faintly, as through glass.
 */
import type { Ambience } from '../sanctuary/windowScenes';

/** Each bed's overall level, measured so that every scene sits at about the same loudness. */
const LEVEL: Record<Ambience, number> = { country: 5.5, battle: 2.8, dragon: 4.2, harbour: 4.4, waterfall: 2.5, alpine: 6.5, moonbase: 1.9, starship: 2.8, spacebattle: 3.2 };

export class SceneBed {
  private ctx: AudioContext;
  private out: GainNode;
  private noise: AudioBuffer;
  private timers: number[] = [];
  private nodes: AudioScheduledSourceNode[] = [];
  private alive = true;
  night: boolean;

  constructor(ctx: AudioContext, dest: AudioNode, noise: AudioBuffer, kind: Ambience, night: boolean) {
    this.ctx = ctx; this.noise = noise; this.night = night;
    this.out = ctx.createGain(); this.out.gain.value = 0; this.out.connect(dest);
    this.out.gain.setTargetAtTime(LEVEL[kind], ctx.currentTime, 0.8);
    this.build(kind);
  }

  stop() {
    this.alive = false;
    this.timers.forEach((t) => window.clearTimeout(t));
    const t = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(0, t, 0.6);
    window.setTimeout(() => { this.nodes.forEach((n) => { try { n.stop(); } catch { /* stopped */ } }); this.out.disconnect(); }, 3000);
  }

  // —— building blocks ——

  /** A looping band of noise, its level and centre optionally swaying. */
  private bed(type: BiquadFilterType, f: number, q: number, level: number, sway?: { rate: number; depth: number; freq?: number }) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true; src.loopStart = Math.random();
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ctx.createGain(); g.gain.value = level;
    src.connect(fl).connect(g).connect(this.out); src.start(ctx.currentTime, Math.random() * 1.5);
    this.nodes.push(src);
    if (sway) {
      const lfo = ctx.createOscillator(); lfo.frequency.value = sway.rate;
      const d = ctx.createGain(); d.gain.value = level * sway.depth; lfo.connect(d).connect(g.gain); lfo.start(); this.nodes.push(lfo);
      if (sway.freq) { const fd = ctx.createGain(); fd.gain.value = sway.freq; lfo.connect(fd).connect(fl.frequency); }
    }
    return g;
  }

  /** A held tone (a hum, an engine). */
  private tone(type: OscillatorType, f: number, level: number, lp = 2000) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp;
    const g = ctx.createGain(); g.gain.value = level;
    o.connect(fl).connect(g).connect(this.out); o.start(); this.nodes.push(o);
    return o;
  }

  /** Calls `fn` again and again, a random while apart, as long as the bed is playing and sound is on. */
  private every(min: number, max: number, fn: (t: number) => void, first = Math.random() * max) {
    const go = () => {
      if (!this.alive) return;
      if (this.ctx.state === 'running') fn(this.ctx.currentTime + 0.05);
      this.timers.push(window.setTimeout(go, (min + Math.random() * (max - min)) * 1000));
    };
    this.timers.push(window.setTimeout(go, first * 1000));
  }

  private gain(t: number, a: number, peak: number, d: number, dest: AudioNode = this.out) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(dest); return g;
  }

  private chirp(t: number, f0: number, f1: number, dur: number, peak: number, type: OscillatorType = 'sine') {
    const o = this.ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(this.gain(t, Math.min(0.02, dur * 0.3), peak, dur)); o.start(t); o.stop(t + dur + 0.05);
  }

  private burst(t: number, type: BiquadFilterType, f: number, q: number, a: number, peak: number, d: number, sweepTo?: number) {
    const src = this.ctx.createBufferSource(); src.buffer = this.noise;
    const fl = this.ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (sweepTo) fl.frequency.exponentialRampToValueAtTime(sweepTo, t + a + d);
    src.connect(fl).connect(this.gain(t, a, peak, d)); src.start(t, Math.random()); src.stop(t + a + d + 0.05);
  }

  // —— the things that happen ——

  private birdsong(t: number) {
    const base = 2400 + Math.random() * 2200, n = 2 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) {
      const s = t + i * (0.09 + Math.random() * 0.08);
      this.chirp(s, base * (0.9 + Math.random() * 0.3), base * (1.15 + Math.random() * 0.4), 0.05 + Math.random() * 0.06, 0.035);
    }
  }
  private crickets(t: number) {
    const f = 4200 + Math.random() * 600;
    for (let i = 0; i < 3; i++) this.chirp(t + i * 0.055, f, f * 1.01, 0.03, 0.012, 'triangle');
  }
  private owl(t: number) {
    this.chirp(t, 420, 380, 0.35, 0.04, 'sine');
    this.chirp(t + 0.6, 440, 360, 0.6, 0.035, 'sine');
  }
  private gull(t: number) {
    const f = 1500 + Math.random() * 500;
    for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
      const s = t + i * 0.28;
      this.chirp(s, f * 1.3, f * 0.75, 0.22, 0.03, 'sawtooth');
    }
  }
  private bell(t: number, f: number, peak: number) {
    for (const [k, d] of [[1, 3], [2.76, 1.4], [5.4, 0.6]] as const) {
      const o = this.ctx.createOscillator(); o.frequency.value = f * k; o.connect(this.gain(t, 0.003, peak / k, d)); o.start(t); o.stop(t + d + 0.1);
    }
  }
  private boom(t: number, peak: number) {
    this.burst(t, 'lowpass', 220, 0.8, 0.02, peak, 1.6, 60);
    const o = this.ctx.createOscillator(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.8);
    o.connect(this.gain(t, 0.01, peak * 0.8, 0.9)); o.start(t); o.stop(t + 1);
  }
  private roar(t: number) {
    // A dragon: a low growl through a throat-like filter, swelling and falling.
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(110, t); o.frequency.linearRampToValueAtTime(150, t + 0.5); o.frequency.exponentialRampToValueAtTime(55, t + 2.4);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 500; f1.Q.value = 2.5;
    const g = this.gain(t, 0.35, 0.09, 2.1);
    o.connect(f1).connect(g); o.start(t); o.stop(t + 2.6);
    this.burst(t, 'bandpass', 700, 1.2, 0.3, 0.05, 2, 250);
  }
  private laser(t: number) {
    const f = 1400 + Math.random() * 900;
    this.chirp(t, f, f * 0.25, 0.18, 0.025, 'square');
  }
  private beeps(t: number) {
    const f = [880, 1320, 1175, 990][Math.floor(Math.random() * 4)]!;
    this.chirp(t, f, f, 0.08, 0.015); if (Math.random() < 0.5) this.chirp(t + 0.14, f * 1.25, f * 1.25, 0.08, 0.012);
  }
  private creak(t: number) {
    const o = this.ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(70 + Math.random() * 40, t); o.frequency.linearRampToValueAtTime(110 + Math.random() * 50, t + 0.5);
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 800; f.Q.value = 6;
    o.connect(f).connect(this.gain(t, 0.1, 0.02, 0.5)); o.start(t); o.stop(t + 0.7);
  }
  private horn(t: number) {
    const o = this.ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(165, t + 0.3); o.frequency.setValueAtTime(165, t + 1.8);
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    o.connect(f).connect(this.gain(t, 0.25, 0.03, 2)); o.start(t); o.stop(t + 2.4);
  }

  private build(kind: Ambience) {
    const day = (fn: (t: number) => void) => (t: number) => { if (!this.night) fn(t); };
    const night = (fn: (t: number) => void) => (t: number) => { if (this.night) fn(t); };
    switch (kind) {
      case 'country':
        this.bed('lowpass', 500, 0.5, 0.05, { rate: 0.07, depth: 0.6 });
        this.bed('bandpass', 900, 0.6, 0.015);
        this.every(1.5, 6, day((t) => this.birdsong(t)));
        this.every(0.4, 1.4, night((t) => this.crickets(t)));
        this.every(14, 40, night((t) => this.owl(t)));
        break;
      case 'battle':
        this.bed('bandpass', 600, 0.5, 0.035, { rate: 0.13, depth: 0.7 });
        this.bed('lowpass', 320, 0.7, 0.04);
        this.every(4.5, 9, (t) => { this.burst(t, 'bandpass', 900, 0.8, 0.25, 0.03, 0.6, 400); this.boom(t + 2.1, 0.18); });
        this.every(1.6, 3.2, (t) => this.boom(t, 0.05));
        this.every(18, 40, (t) => this.horn(t));
        break;
      case 'dragon':
        this.bed('lowpass', 420, 0.6, 0.05, { rate: 0.09, depth: 0.6 });
        this.bed('lowpass', 300, 0.7, 0.03);
        this.every(9, 16, (t) => this.roar(t), 3);
        this.every(6, 14, (t) => { for (let i = 0; i < 4; i++) this.bell(t + i * 0.7, 620, 0.025); });
        break;
      case 'harbour':
        this.bed('lowpass', 600, 0.6, 0.07, { rate: 0.11, depth: 0.85, freq: 200 });
        this.bed('bandpass', 2500, 0.5, 0.012, { rate: 0.11, depth: 0.8 });
        this.every(5, 14, day((t) => this.gull(t)));
        this.every(3, 9, (t) => this.creak(t));
        this.every(25, 60, (t) => this.bell(t, 980, 0.02));
        this.every(0.5, 1.6, night((t) => this.crickets(t)));
        break;
      case 'waterfall':
        this.bed('bandpass', 1100, 0.35, 0.07);
        this.bed('lowpass', 260, 0.6, 0.05);
        this.every(2, 7, day((t) => this.birdsong(t)));
        this.every(0.4, 1.3, night((t) => this.crickets(t)));
        break;
      case 'alpine':
        this.bed('bandpass', 520, 3, 0.05, { rate: 0.05, depth: 0.8, freq: 260 });
        this.bed('bandpass', 900, 5, 0.02, { rate: 0.031, depth: 0.9, freq: 400 });
        this.every(7, 16, (t) => this.burst(t, 'bandpass', 500, 2, 1.2, 0.05, 2.4, 900));
        break;
      case 'moonbase':
        this.tone('sine', 60, 0.03); this.tone('sine', 120, 0.012); this.tone('sawtooth', 180, 0.004, 400);
        this.bed('lowpass', 700, 0.5, 0.025);
        this.every(3, 9, (t) => this.beeps(t));
        this.every(40, 50, (t) => this.burst(t, 'lowpass', 180, 0.7, 1.5, 0.08, 5, 60), 2.5);
        break;
      case 'starship':
        this.tone('sawtooth', 41, 0.02, 160); this.tone('sawtooth', 41.4, 0.02, 160);
        this.bed('lowpass', 900, 0.5, 0.03, { rate: 0.04, depth: 0.4 });
        this.every(6, 14, (t) => this.beeps(t));
        break;
      case 'spacebattle':
        this.tone('sawtooth', 45, 0.018, 180);
        this.bed('lowpass', 600, 0.5, 0.025);
        this.every(0.3, 1.4, (t) => this.laser(t));
        this.every(2.5, 6, (t) => this.boom(t, 0.1));
        this.every(12, 30, (t) => this.beeps(t));
        break;
    }
  }
}
