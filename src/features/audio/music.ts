/**
 * Music for the gramophone, composed as it plays: each style is a small set of rules (a key, a chord
 * progression, a pulse, the instruments and how they play) and a seeded random melody that wanders the
 * scale, leaning on the chord's own notes on the strong beats. Every instrument is synthesised, so there
 * are no recordings to license, and no two evenings sound quite the same.
 */
import type { MusicStyle } from '../sanctuary/windowScenes';

type Inst = 'pluck' | 'piano' | 'pad' | 'flute' | 'reed' | 'drone' | 'accordion' | 'brass' | 'bell' | 'bass' | 'synthbass';
type Drum = 'kick' | 'taiko' | 'snare' | 'tamb' | 'hat' | 'bodhran';

interface Style {
  /** Seconds per step, and steps to the bar. */
  step: number; bar: number;
  /** MIDI note of the key's root, and the scale as semitones above it. */
  root: number; scale: number[];
  /** The chord under each bar, as scale degrees (0 = the root chord). */
  prog: number[];
  pad?: Inst;
  /** A broken chord: for each step, the chord tone to play (0, 1, 2 = root, third, fifth; 3 = octave), or -1 for none. */
  arp?: { inst: Inst; pattern: number[]; octave: number; vel: number };
  bass?: { inst: Inst; steps: number[]; vel: number };
  /** Chords struck on these steps (oom-pah, brass stabs). */
  chords?: { inst: Inst; steps: number[]; octave: number; vel: number; len: number };
  melody?: { inst: Inst; octave: number; density: number; every: number; vel: number; rest?: number };
  drums?: { kind: Drum; steps: number[]; vel: number }[];
  /** Notes held under everything (a bagpipe's drones), as semitones above the root. */
  drone?: number[];
  reverb: number;
  level: number;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10];
const MIXO = [0, 2, 4, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11];

const STYLES: Record<MusicStyle, Style> = {
  hearth: {
    step: 0.39, bar: 8, root: 50, scale: MAJOR, prog: [0, 5, 3, 4, 0, 5, 1, 4], pad: 'pad',
    arp: { inst: 'pluck', pattern: [0, 1, 2, 3, 2, 1, 2, 1], octave: 1, vel: 0.5 },
    bass: { inst: 'bass', steps: [0, 4], vel: 0.55 },
    melody: { inst: 'flute', octave: 2, density: 0.45, every: 2, vel: 0.42, rest: 0.35 },
    reverb: 0.45, level: 2.4,
  },
  nocturne: {
    step: 0.34, bar: 12, root: 45, scale: MINOR, prog: [0, 5, 2, 6, 0, 3, 4, 4],
    arp: { inst: 'piano', pattern: [0, 2, 3, 1, 2, 3, 0, 2, 3, 1, 2, 3], octave: 0, vel: 0.42 },
    melody: { inst: 'piano', octave: 2, density: 0.5, every: 3, vel: 0.5, rest: 0.4 },
    reverb: 0.6, level: 2.8,
  },
  minstrel: {
    step: 0.2, bar: 6, root: 55, scale: MIXO, prog: [0, 6, 0, 4, 0, 3, 6, 4],
    arp: { inst: 'pluck', pattern: [0, -1, 2, 1, -1, 2], octave: 0, vel: 0.5 },
    bass: { inst: 'bass', steps: [0, 3], vel: 0.4 },
    melody: { inst: 'reed', octave: 1, density: 0.8, every: 1, vel: 0.33, rest: 0.15 },
    drums: [{ kind: 'tamb', steps: [0, 3], vel: 0.3 }, { kind: 'bodhran', steps: [0], vel: 0.4 }],
    reverb: 0.3, level: 2.4,
  },
  highlands: {
    step: 0.3, bar: 8, root: 57, scale: [0, 2, 4, 7, 9], prog: [0, 0, 3, 4, 0, 0, 3, 0],
    arp: { inst: 'pluck', pattern: [0, -1, 1, -1, 2, -1, 3, -1], octave: -1, vel: 0.35 },
    melody: { inst: 'flute', octave: 1, density: 0.75, every: 1, vel: 0.45, rest: 0.2 },
    drums: [{ kind: 'bodhran', steps: [0, 3, 6], vel: 0.32 }],
    drone: [-12, -5], reverb: 0.5, level: 2.4,
  },
  sea: {
    step: 0.22, bar: 6, root: 52, scale: DORIAN, prog: [0, 6, 0, 4, 0, 6, 3, 4],
    bass: { inst: 'bass', steps: [0], vel: 0.55 },
    chords: { inst: 'accordion', steps: [2, 4], octave: 0, vel: 0.28, len: 1.6 },
    melody: { inst: 'reed', octave: 1, density: 0.65, every: 1, vel: 0.34, rest: 0.25 },
    drums: [{ kind: 'bodhran', steps: [0], vel: 0.3 }],
    reverb: 0.4, level: 3.0,
  },
  wardrums: {
    step: 0.16, bar: 16, root: 38, scale: MINOR, prog: [0, 0, 5, 6], pad: 'brass',
    drums: [{ kind: 'taiko', steps: [0, 6, 10], vel: 0.85 }, { kind: 'taiko', steps: [12, 14], vel: 0.45 }, { kind: 'snare', steps: [4, 12], vel: 0.15 }],
    melody: { inst: 'brass', octave: 1, density: 0.35, every: 4, vel: 0.35, rest: 0.4 },
    drone: [0], reverb: 0.55, level: 1.2,
  },
  starlight: {
    step: 0.36, bar: 8, root: 53, scale: LYDIAN, prog: [0, 1, 0, 4, 0, 1, 5, 4], pad: 'pad',
    melody: { inst: 'bell', octave: 2, density: 0.55, every: 1, vel: 0.3, rest: 0.3 },
    arp: { inst: 'bell', pattern: [0, -1, -1, 2, -1, -1, 3, -1], octave: 1, vel: 0.18 },
    reverb: 0.8, level: 1.8,
  },
  battlestations: {
    step: 0.12, bar: 16, root: 36, scale: MINOR, prog: [0, 5, 6, 0, 0, 5, 3, 4], pad: 'pad',
    arp: { inst: 'synthbass', pattern: [0, 0, 3, 0, 0, 0, 3, 0, 0, 0, 3, 0, 2, 2, 3, 2], octave: 0, vel: 0.42 },
    chords: { inst: 'brass', steps: [0, 10], octave: 1, vel: 0.3, len: 0.5 },
    drums: [{ kind: 'kick', steps: [0, 4, 8, 12], vel: 0.6 }, { kind: 'snare', steps: [4, 12], vel: 0.35 }, { kind: 'hat', steps: [2, 6, 10, 14], vel: 0.18 }],
    melody: { inst: 'brass', octave: 2, density: 0.3, every: 4, vel: 0.28, rest: 0.4 },
    reverb: 0.35, level: 1.6,
  },
};

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class MusicPlayer {
  private ctx: AudioContext;
  private out: GainNode;
  private dry: GainNode;
  private wet: GainNode;
  private noise: AudioBuffer;
  private timer: number | null = null;
  private next = 0;
  private stepIndex = 0;
  private droneNodes: { stop(t: number): void }[] = [];
  private s: Style;
  private rand: () => number;
  private mel = 0;
  private melLeft = 0;

  constructor(ctx: AudioContext, dest: AudioNode, reverb: ConvolverNode, noise: AudioBuffer, style: MusicStyle) {
    this.ctx = ctx; this.noise = noise; this.s = STYLES[style];
    this.out = ctx.createGain(); this.out.gain.value = 0;
    this.dry = ctx.createGain(); this.wet = ctx.createGain();
    this.dry.gain.value = this.s.level; this.wet.gain.value = this.s.level * this.s.reverb;
    this.dry.connect(this.out); this.wet.connect(reverb); this.out.connect(dest);
    // The reverb's return is shared, so this style's wet send fades with it too.
    this.out.gain.setTargetAtTime(1, ctx.currentTime, 0.6);
    this.wet.gain.setValueAtTime(0, ctx.currentTime); this.wet.gain.setTargetAtTime(this.s.level * this.s.reverb, ctx.currentTime, 0.6);
    this.rand = rng(Math.floor(Math.random() * 1e9));
    this.mel = this.s.scale.length * 1;
    this.next = ctx.currentTime + 0.15;
    this.timer = window.setInterval(() => this.tick(), 60);
  }

  /** Fades out over a couple of seconds and lets go of everything. */
  stop() {
    const t = this.ctx.currentTime;
    if (this.timer) window.clearInterval(this.timer); this.timer = null;
    this.out.gain.setTargetAtTime(0, t, 0.5); this.wet.gain.setTargetAtTime(0, t, 0.5);
    this.droneNodes.forEach((d) => d.stop(t + 2.5));
    window.setTimeout(() => { this.out.disconnect(); this.wet.disconnect(); }, 3000);
  }

  private tick() {
    const ctx = this.ctx;
    if (ctx.state !== 'running') return;
    // Asleep in a background tab, or just started: pick up from now rather than racing to catch up.
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.05;
    while (this.next < ctx.currentTime + 0.25) { this.play(this.stepIndex, this.next); this.next += this.s.step; this.stepIndex++; }
  }

  /** The chord under a bar: its root, third and fifth (and octave) as MIDI notes, stacked in the scale. */
  private chord(barNo: number, octave: number) {
    const s = this.s, deg = s.prog[barNo % s.prog.length]!, n = s.scale.length;
    const note = (d: number) => s.root + 12 * octave + s.scale[d % n]! + 12 * Math.floor(d / n);
    return [note(deg), note(deg + 2), note(deg + 4), note(deg) + 12];
  }

  private play(i: number, t: number) {
    const s = this.s, step = i % s.bar, barNo = Math.floor(i / s.bar);
    if (i === 0 && s.drone) s.drone.forEach((d) => this.droneNodes.push(this.drone(hz(s.root + d), t)));
    if (step === 0 && s.pad) {
      const c = this.chord(barNo, 0);
      c.slice(0, 3).forEach((m) => this.voice(s.pad!, hz(m), t, s.step * s.bar * 1.05, s.pad === 'brass' ? 0.16 : 0.12));
    }
    if (s.arp) {
      const k = s.arp.pattern[step % s.arp.pattern.length]!;
      if (k >= 0) this.voice(s.arp.inst, hz(this.chord(barNo, s.arp.octave)[k]!), t, s.step * 3, s.arp.vel * (step === 0 ? 1 : 0.8));
    }
    if (s.bass && s.bass.steps.includes(step)) this.voice(s.bass.inst, hz(this.chord(barNo, -1)[step === 0 ? 0 : 2]!), t, s.step * 3.5, s.bass.vel);
    if (s.chords && s.chords.steps.includes(step)) this.chord(barNo, s.chords.octave).slice(0, 3).forEach((m) => this.voice(s.chords!.inst, hz(m), t, s.step * s.chords!.len, s.chords!.vel));
    s.drums?.forEach((d) => { if (d.steps.includes(step)) this.drum(d.kind, t, d.vel * (0.85 + this.rand() * 0.3)); });

    // The tune: phrases of four bars, the last one resting; a walk on the scale that lands on chord tones.
    const m = s.melody;
    if (m && step % m.every === 0) {
      if (this.melLeft > 0) { this.melLeft--; return; }
      const phraseBar = barNo % 4;
      if (phraseBar === 3 && step > s.bar / 2) return;
      if (this.rand() > m.density) return;
      const n = s.scale.length;
      const strong = step === 0 || step === s.bar / 2;
      let next = this.mel + Math.round((this.rand() - 0.5) * 4.2);
      if (strong) {
        const deg = s.prog[barNo % s.prog.length]!;
        const tones = [deg, deg + 2, deg + 4].map((d) => d % n);
        let best = next, bestD = 99;
        for (let k = next - 3; k <= next + 3; k++) if (tones.includes(((k % n) + n) % n) && Math.abs(k - next) < bestD) { best = k; bestD = Math.abs(k - next); }
        next = best;
      }
      next = Math.max(0, Math.min(n * 2, next));
      this.mel = next;
      const midi = s.root + 12 * m.octave + s.scale[next % n]! + 12 * Math.floor(next / n);
      const hold = this.rand() < 0.35 ? 2 : 1;
      this.melLeft = hold - 1;
      const dur = s.step * m.every * hold * (this.rand() < (m.rest ?? 0) ? 0.6 : 1.1);
      this.voice(m.inst, hz(midi), t, dur, m.vel * (strong ? 1 : 0.85));
    }
  }

  private env(t: number, a: number, peak: number, d: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(this.dry); g.connect(this.wet);
    return g;
  }

  private osc(type: OscillatorType, f: number, t: number, end: number, dest: AudioNode, detune = 0) {
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune;
    o.connect(dest); o.start(t); o.stop(end + 0.05);
    return o;
  }

  private voice(inst: Inst, f: number, t: number, dur: number, vel: number) {
    const ctx = this.ctx;
    switch (inst) {
      case 'pluck': {
        // A harp or lute string: bright at the pluck, mellowing as it rings.
        const g = this.env(t, 0.004, vel * 0.22, Math.max(0.6, dur));
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8;
        lp.frequency.setValueAtTime(f * 7, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.5);
        lp.connect(g);
        this.osc('triangle', f, t, t + dur + 0.6, lp); this.osc('sawtooth', f, t, t + 0.5, (() => { const h = ctx.createGain(); h.gain.value = 0.25; h.connect(lp); return h; })(), 4);
        break;
      }
      case 'piano': {
        const g = this.env(t, 0.006, vel * 0.2, Math.max(1.6, dur * 1.4));
        this.osc('sine', f, t, t + dur * 1.5 + 1.6, g);
        const h = ctx.createGain(); h.gain.setValueAtTime(0.35, t); h.gain.exponentialRampToValueAtTime(0.01, t + 0.8); h.connect(g);
        this.osc('triangle', f * 2, t, t + 1, h); this.osc('sine', f * 3, t, t + 0.6, h);
        break;
      }
      case 'pad': {
        const g = ctx.createGain(); g.connect(this.dry); g.connect(this.wet);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.55, t + Math.min(1.2, dur * 0.4));
        g.gain.setValueAtTime(vel * 0.55, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.8);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(1400, f * 4); lp.connect(g);
        this.osc('sawtooth', f, t, t + dur + 0.9, lp, -8); this.osc('sawtooth', f, t, t + dur + 0.9, lp, 8);
        break;
      }
      case 'flute': case 'reed': {
        // A whistle or a recorder: a soft attack, a little vibrato coming in, a breath of air.
        const g = ctx.createGain(); g.connect(this.dry); g.connect(this.wet);
        const peak = vel * (inst === 'flute' ? 0.2 : 0.14);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.06); g.gain.setValueAtTime(peak * 0.85, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.12);
        const o = this.osc(inst === 'flute' ? 'sine' : 'triangle', f, t, t + dur + 0.15, g);
        const lfo = ctx.createOscillator(); lfo.frequency.value = 5.2; const ld = ctx.createGain();
        ld.gain.setValueAtTime(0, t); ld.gain.linearRampToValueAtTime(f * 0.006, t + 0.35);
        lfo.connect(ld).connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.2);
        const air = ctx.createBufferSource(); air.buffer = this.noise;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 4;
        const ag = ctx.createGain(); ag.gain.value = inst === 'flute' ? 0.25 : 0.12;
        air.connect(bp).connect(ag).connect(g); air.start(t, this.rand()); air.stop(t + dur + 0.15);
        break;
      }
      case 'accordion': {
        const g = this.env(t, 0.04, vel * 0.14, Math.max(0.2, dur));
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.connect(g);
        this.osc('square', f, t, t + dur + 0.3, lp, -6); this.osc('square', f, t, t + dur + 0.3, lp, 7);
        break;
      }
      case 'brass': {
        const g = ctx.createGain(); g.connect(this.dry); g.connect(this.wet);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.2, t + 0.08); g.gain.setValueAtTime(vel * 0.17, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2;
        lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.linearRampToValueAtTime(f * 4.5, t + 0.12); lp.frequency.linearRampToValueAtTime(f * 2.6, t + 0.5);
        lp.connect(g);
        this.osc('sawtooth', f, t, t + dur + 0.35, lp, -4); this.osc('sawtooth', f, t, t + dur + 0.35, lp, 5);
        break;
      }
      case 'bell': {
        const g = this.env(t, 0.003, vel * 0.18, 3.2);
        this.osc('sine', f, t, t + 3.4, g);
        const h = ctx.createGain(); h.gain.setValueAtTime(0.4, t); h.gain.exponentialRampToValueAtTime(0.01, t + 1.4); h.connect(g);
        this.osc('sine', f * 2.76, t, t + 1.5, h); this.osc('sine', f * 5.4, t, t + 0.7, h);
        break;
      }
      case 'bass': {
        const g = this.env(t, 0.01, vel * 0.3, Math.max(0.5, dur));
        this.osc('sine', f, t, t + dur + 0.6, g);
        const h = ctx.createGain(); h.gain.value = 0.3; h.connect(g); this.osc('triangle', f * 2, t, t + dur + 0.6, h);
        break;
      }
      case 'synthbass': {
        const g = this.env(t, 0.005, vel * 0.25, 0.22);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6;
        lp.frequency.setValueAtTime(f * 9, t); lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.18); lp.connect(g);
        this.osc('sawtooth', f, t, t + 0.3, lp);
        break;
      }
      case 'drone': break;
    }
  }

  /** A bagpipe's drone: a reedy held note that swells in and stays until the music changes. */
  private drone(f: number, t: number) {
    const ctx = this.ctx;
    const g = ctx.createGain(); g.connect(this.dry); g.connect(this.wet);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 3);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 3; bp.Q.value = 1.4; bp.connect(g);
    const a = ctx.createOscillator(); a.type = 'sawtooth'; a.frequency.value = f; a.connect(bp); a.start(t);
    const b = ctx.createOscillator(); b.type = 'sawtooth'; b.frequency.value = f; b.detune.value = 5; b.connect(bp); b.start(t);
    return { stop: (end: number) => { g.gain.setTargetAtTime(0, end - 2, 0.5); a.stop(end); b.stop(end); } };
  }

  private drum(kind: Drum, t: number, vel: number) {
    const ctx = this.ctx;
    const hit = (f0: number, f1: number, decay: number, peak: number) => {
      const g = this.env(t, 0.002, peak, decay);
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + decay * 0.6);
      o.connect(g); o.start(t); o.stop(t + decay + 0.05);
    };
    const noise = (type: BiquadFilterType, f: number, decay: number, peak: number, q = 0.7) => {
      const g = this.env(t, 0.001, peak, decay);
      const src = ctx.createBufferSource(); src.buffer = this.noise;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      src.connect(fl).connect(g); src.start(t, this.rand()); src.stop(t + decay + 0.05);
    };
    switch (kind) {
      case 'kick': hit(140, 42, 0.35, vel * 0.6); break;
      case 'taiko': hit(95, 48, 0.8, vel * 0.7); noise('lowpass', 300, 0.25, vel * 0.25); break;
      case 'bodhran': hit(120, 70, 0.3, vel * 0.45); noise('lowpass', 900, 0.08, vel * 0.12); break;
      case 'snare': noise('highpass', 1500, 0.16, vel * 0.3); hit(200, 160, 0.08, vel * 0.15); break;
      case 'tamb': noise('highpass', 7000, 0.12, vel * 0.22); noise('bandpass', 9500, 0.2, vel * 0.1, 3); break;
      case 'hat': noise('highpass', 8000, 0.04, vel * 0.22); break;
    }
  }
}

/** A hall to play in: a stereo impulse of decaying noise, made once. */
export function makeReverb(ctx: AudioContext, seconds = 2.6) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.4;
  }
  const c = ctx.createConvolver(); c.buffer = buf;
  return c;
}
