/**
 * Quillwalk audio controller: one AudioContext, one GainNode per channel, all routed through a master.
 * Nothing is created until the reader turns sound on (browsers also require a user gesture).
 *
 * Milestone 2 ambience is synthesised (filtered noise for rain, crackle for the fire), so there is
 * no third-party audio to license yet. Music arrives once licensed tracks are approved.
 */
export type Channel = 'music' | 'ambience' | 'weather' | 'fire' | 'pages' | 'interface' | 'narration';
export const CHANNELS: { id: Channel; label: string }[] = [
  { id: 'music', label: 'Music' },
  { id: 'ambience', label: 'Room ambience' },
  { id: 'weather', label: 'Weather' },
  { id: 'fire', label: 'Fireplace' },
  { id: 'pages', label: 'Page turns' },
  { id: 'interface', label: 'Interface' },
  { id: 'narration', label: 'Narration' },
];

class AudioController {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private gains = new Map<Channel, GainNode>();
  private sources: AudioScheduledSourceNode[] = [];
  private rainGain: GainNode | null = null;
  private crackleTimer: number | null = null;

  get running() { return this.ctx?.state === 'running'; }

  /** Must be called from a user gesture. */
  async start(volumes: Record<Channel, number>) {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      for (const { id } of CHANNELS) {
        const g = this.ctx.createGain();
        g.gain.value = volumes[id];
        g.connect(this.master);
        this.gains.set(id, g);
      }
      this.buildAmbience();
    }
    await this.ctx.resume();
  }

  async stop() { await this.ctx?.suspend(); }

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
    const room = ctx.createGain(); room.gain.value = 0.05; room.connect(this.gains.get('ambience')!);
    this.loopNoise('lowpass', 180, 0.5, room);
    // Rain against glass.
    this.rainGain = ctx.createGain(); this.rainGain.gain.value = 0; this.rainGain.connect(this.gains.get('weather')!);
    this.loopNoise('bandpass', 1800, 0.6, this.rainGain);
    // Fire: soft roar plus random crackles.
    const fire = this.gains.get('fire')!;
    const roar = ctx.createGain(); roar.gain.value = 0.08; roar.connect(fire);
    this.loopNoise('lowpass', 400, 0.7, roar);
    const crackle = () => {
      if (!this.ctx) return;
      if (this.ctx.state === 'running') {
        const t = this.ctx.currentTime;
        const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer(0.03);
        const g = this.ctx.createGain(); g.gain.setValueAtTime(0.25 * Math.random(), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
        const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
        src.connect(f).connect(g).connect(fire); src.start(t);
      }
      this.crackleTimer = window.setTimeout(crackle, 80 + Math.random() * 600);
    };
    crackle();
  }

  dispose() {
    if (this.crackleTimer) window.clearTimeout(this.crackleTimer);
    this.sources.forEach((s) => { try { s.stop(); } catch { /* already stopped */ } });
    void this.ctx?.close();
    this.ctx = null; this.gains.clear(); this.sources = [];
  }
}

export const audio = new AudioController();
