/**
 * Quillwalk audio controller: one AudioContext, one GainNode per channel, all routed through a master.
 * Nothing is created until the reader turns sound on (browsers also require a user gesture).
 *
 * Buses and ducking follow REA_ATMOSPHERE_AUDIO §3.
 * Everything is synthesised in the browser: the room, rain, wind and fire, the sounds outside the window
 * (sceneAmbience.ts) and the music (music.ts), so there is no third-party audio to license.
 */
import { MusicPlayer, makeReverb } from './music';
import { SceneBed } from './sceneAmbience';
import type { Ambience, MusicStyle } from '../sanctuary/windowScenes';
import { msg } from '../../i18n';

export type Channel = 'music' | 'ambience' | 'outside' | 'weather' | 'fire' | 'pages' | 'interface' | 'narration';
export const CHANNELS: { id: Channel; label: string }[] = [
  { id: 'music', label: msg('Music') },
  { id: 'ambience', label: msg('Room ambience') },
  { id: 'outside', label: msg('Outside the window') },
  { id: 'weather', label: msg('Weather') },
  { id: 'fire', label: msg('Fireplace') },
  { id: 'pages', label: msg('Page turns') },
  { id: 'interface', label: msg('Interface') },
  { id: 'narration', label: msg('Narration') },
];

class AudioController {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private gains = new Map<Channel, GainNode>();
  private sources: AudioScheduledSourceNode[] = [];
  private ducks = new Map<Channel, GainNode>();
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private crackleTimer: number | null = null;
  private fireGate: GainNode | null = null;
  private fireOn = true;
  private noise: AudioBuffer | null = null;
  private reverb: ConvolverNode | null = null;
  private music: MusicPlayer | null = null;
  private musicStyle: MusicStyle | null = null;
  private bed: SceneBed | null = null;
  private bedKind: Ambience | null = null;
  private night = false;
  private masterLevel = 0.8;
  private muted = false;
  private hidden = false;

  get running() { return this.ctx?.state === 'running'; }

  /** Must be called from a user gesture. */
  async start(volumes: Record<Channel, number>, master = this.masterLevel, muted = this.muted) {
    this.masterLevel = master; this.muted = muted;
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      // A gentle limiter last of all, so a drum and a thunderclap together never clip.
      const limit = this.ctx.createDynamicsCompressor();
      limit.threshold.value = -10; limit.knee.value = 8; limit.ratio.value = 6; limit.attack.value = 0.005; limit.release.value = 0.25;
      this.master.connect(limit).connect(this.ctx.destination);
      // channel gain → duck gain → master. Ducking never touches the reader's own levels.
      for (const { id } of CHANNELS) {
        const g = this.ctx.createGain();
        const d = this.ctx.createGain();
        g.gain.value = volumes[id];
        g.connect(d).connect(this.master);
        this.gains.set(id, g); this.ducks.set(id, d);
      }
      this.noise = this.noiseBuffer(4);
      this.reverb = makeReverb(this.ctx);
      this.reverb.connect(this.gains.get('music')!);
      this.buildAmbience();
      // Whatever was chosen before sound was on starts now.
      const style = this.musicStyle, kind = this.bedKind;
      this.musicStyle = null; this.bedKind = null;
      this.setMusic(style); if (kind) this.setScene(kind, this.night);
      // A hidden tab goes quiet, and comes back to the reader's own mute setting.
      document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; this.applyMaster(); });
    }
    this.applyMaster(0);
    await this.ctx.resume();
  }

  private applyMaster(tc = 0.08) {
    if (!this.master || !this.ctx) return;
    const v = this.muted || this.hidden ? 0 : this.masterLevel;
    this.master.gain.setTargetAtTime(v, this.ctx.currentTime, tc);
  }

  setMaster(v: number) { this.masterLevel = v; this.applyMaster(); }
  setMuted(m: boolean) { this.muted = m; this.applyMaster(); }

  /** While a book is open, weather and fire step back by 6 dB (300 ms in, 800 ms out); music stays. */
  duck(reading: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const ch of ['weather', 'fire', 'ambience', 'outside'] as Channel[]) {
      this.ducks.get(ch)?.gain.setTargetAtTime(reading ? 0.5 : 1, t, reading ? 0.1 : 0.27);
    }
  }

  /** Weather beds cross-fade on change: rain on the glass, wind for storms and snow. */
  setWeather(kind: 'clear' | 'cloudy' | 'rain' | 'snow' | 'storm') {
    const rain = kind === 'rain' ? 0.5 : kind === 'storm' ? 0.8 : 0;
    const wind = kind === 'storm' ? 0.35 : kind === 'snow' ? 0.15 : kind === 'cloudy' ? 0.06 : 0;
    this.setRaining(rain);
    if (this.windGain && this.ctx) this.windGain.gain.setTargetAtTime(wind, this.ctx.currentTime, 0.8);
  }

  /** Distant thunder: a low rumble, played some time after a lightning flash. */
  thunder() {
    const ctx = this.ctx; if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer(3);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(220, t); f.frequency.exponentialRampToValueAtTime(70, t + 2.8);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.9);
    src.connect(f).connect(g).connect(this.gains.get('weather')!); src.start(t); src.stop(t + 3);
  }

  /** A page turn: a short paper swish, slightly varied each time (±3% rate) so it never repeats exactly. */
  pageTurn() {
    const ctx = this.ctx; if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime; const rate = 0.97 + Math.random() * 0.06;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer(0.4); src.playbackRate.value = rate;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9;
    f.frequency.setValueAtTime(900 * rate, t); f.frequency.exponentialRampToValueAtTime(3800 * rate, t + 0.18); f.frequency.exponentialRampToValueAtTime(1400, t + 0.34);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    src.connect(f).connect(g).connect(this.gains.get('pages')!); src.start(t); src.stop(t + 0.4);
  }

  async stop() { await this.ctx?.suspend(); }

  /** The music on the gramophone: a style, or none. Styles cross-fade. */
  setMusic(style: MusicStyle | null) {
    if (style === this.musicStyle && (this.music || !style)) return;
    this.musicStyle = style;
    if (!this.ctx || !this.noise || !this.reverb) return;
    this.music?.stop(); this.music = null;
    if (style) this.music = new MusicPlayer(this.ctx, this.gains.get('music')!, this.reverb, this.noise, style);
  }

  /** The sounds outside the window, for a scene (at night, the birds give way to crickets and owls). */
  setScene(kind: Ambience, night: boolean) {
    this.night = night;
    if (kind === this.bedKind && this.bed) { this.bed.night = night; return; }
    this.bedKind = kind;
    if (!this.ctx || !this.noise) return;
    this.bed?.stop();
    this.bed = new SceneBed(this.ctx, this.gains.get('outside')!, this.noise, kind, night);
  }

  /** The fire's roar and crackle die away when it is put out, and come back when it is lit. */
  setFireOn(on: boolean) {
    this.fireOn = on;
    if (this.fireGate && this.ctx) this.fireGate.gain.setTargetAtTime(on ? 1 : 0.02, this.ctx.currentTime, on ? 0.8 : 1.5);
  }

  setVolume(ch: Channel, v: number) {
    const g = this.gains.get(ch);
    if (g && this.ctx) g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  setRaining(level: number) {
    if (this.rainGain && this.ctx) this.rainGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.4);
  }

  private noiseBuffer(seconds = 2) {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  private loopNoise(filterType: BiquadFilterType, freq: number, q: number, out: AudioNode) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    src.connect(f).connect(out); src.start();
    this.sources.push(src);
  }

  private buildAmbience() {
    const ctx = this.ctx!;
    // Room tone: very quiet low rumble.
    const room = ctx.createGain(); room.gain.value = 0.09; room.connect(this.gains.get('ambience')!);
    this.loopNoise('lowpass', 180, 0.5, room);
    // Rain against glass.
    this.rainGain = ctx.createGain(); this.rainGain.gain.value = 0; this.rainGain.connect(this.gains.get('weather')!);
    this.loopNoise('bandpass', 1800, 0.6, this.rainGain);
    // Wind: slow, low band of noise for storms and snow.
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0; this.windGain.connect(this.gains.get('weather')!);
    this.loopNoise('bandpass', 420, 0.4, this.windGain);
    // Fire: soft roar plus random crackles.
    this.fireGate = ctx.createGain(); this.fireGate.gain.value = this.fireOn ? 1 : 0.02; this.fireGate.connect(this.gains.get('fire')!);
    const fire = this.fireGate;
    const roar = ctx.createGain(); roar.gain.value = 0.15; roar.connect(fire);
    this.loopNoise('lowpass', 400, 0.7, roar);
    const crackle = () => {
      if (!this.ctx) return;
      if (this.ctx.state === 'running') {
        const t = this.ctx.currentTime;
        const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer(0.03);
        const g = this.ctx.createGain(); g.gain.setValueAtTime(0.4 * Math.random(), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
        const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
        src.connect(f).connect(g).connect(fire); src.start(t);
      }
      this.crackleTimer = window.setTimeout(crackle, 80 + Math.random() * 600);
    };
    crackle();
  }

  dispose() {
    if (this.crackleTimer) window.clearTimeout(this.crackleTimer);
    this.music?.stop(); this.bed?.stop(); this.music = null; this.bed = null;
    this.sources.forEach((s) => { try { s.stop(); } catch { /* already stopped */ } });
    void this.ctx?.close();
    this.ctx = null; this.gains.clear(); this.ducks.clear(); this.sources = [];
  }
}

export const audio = new AudioController();
