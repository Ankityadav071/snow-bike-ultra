export class AudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private carveGain: GainNode | null = null;
  private carveFilter: BiquadFilterNode | null = null;
  public muted = false;

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // Continuous alpine wind & snow glide bed
    const wSrc = this.ctx.createBufferSource();
    wSrc.buffer = this.noiseBuf;
    wSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 450;
    this.windFilter.Q.value = 0.7;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    wSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.ctx.destination);
    wSrc.start();

    // Dynamic snow-edge carving scrape scaled by lateral velocity
    const cSrc = this.ctx.createBufferSource();
    cSrc.buffer = this.noiseBuf;
    cSrc.loop = true;
    this.carveFilter = this.ctx.createBiquadFilter();
    this.carveFilter.type = 'highpass';
    this.carveFilter.frequency.value = 1800;
    this.carveGain = this.ctx.createGain();
    this.carveGain.gain.value = 0;
    cSrc.connect(this.carveFilter);
    this.carveFilter.connect(this.carveGain);
    this.carveGain.connect(this.ctx.destination);
    cSrc.start();
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx) {
      this.windGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.carveGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public updateAmbience(
    speed: number,
    lateralAbs: number,
    active: boolean,
    airborne: boolean,
    inWater: boolean,
    inBarn: boolean
  ): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.carveGain || !this.carveFilter) return;
    if (this.muted || !active) {
      this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      this.carveGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      return;
    }
    const norm = Math.min(1, speed / 50);
    const wGain = airborne ? norm * 0.038 : inWater ? norm * 0.09 : norm * 0.055;
    const baseFreq = inBarn ? 240 : airborne ? 850 : inWater ? 1150 : 330;
    this.windGain.gain.setTargetAtTime(wGain, this.ctx.currentTime, 0.08);
    this.windFilter.frequency.setTargetAtTime(baseFreq + norm * 680, this.ctx.currentTime, 0.08);

    const carveAmt = airborne ? 0 : Math.min(1, lateralAbs / 14);
    this.carveGain.gain.setTargetAtTime(carveAmt * 0.055, this.ctx.currentTime, 0.05);
    this.carveFilter.frequency.setTargetAtTime(1400 + carveAmt * 1800, this.ctx.currentTime, 0.05);
  }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType = 'triangle', vol = 0.12): void {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  public boost(): void {
    this.tone(220, 680, 0.28, 'sawtooth', 0.1);
    setTimeout(() => this.tone(440, 960, 0.24, 'triangle', 0.11), 50);
  }
  public jump(): void { this.tone(190, 420, 0.14, 'sine', 0.09); }
  public land(): void { this.tone(115, 42, 0.16, 'triangle', 0.15); }
  public splash(): void {
    if (!this.ctx || this.muted || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650, t);
    filter.frequency.exponentialRampToValueAtTime(420, t + 0.4);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.42);
  }
  public checkpoint(): void {
    this.tone(523.25, 523.25, 0.12, 'triangle', 0.13);
    setTimeout(() => this.tone(659.25, 659.25, 0.14, 'triangle', 0.13), 85);
    setTimeout(() => this.tone(783.99, 783.99, 0.24, 'triangle', 0.14), 170);
  }
  public bonus(): void {
    this.tone(587.33, 880, 0.14, 'sine', 0.13);
    setTimeout(() => this.tone(880, 1174.66, 0.24, 'triangle', 0.13), 85);
  }
  public crash(): void {
    this.tone(160, 34, 0.36, 'sawtooth', 0.18);
    this.tone(95, 28, 0.3, 'square', 0.08);
  }
  public trainHorn(): void {
    if (!this.ctx || this.muted) return;
    // Iconic Indian Railways twin-tone brassy air horn (slightly detuned F3 + A3 chord)
    const t = this.ctx.currentTime;
    [174.6, 220.0, 349.2].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const filter = this.ctx!.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      filter.type = 'lowpass';
      filter.frequency.value = 920;
      const vol = idx === 2 ? 0.035 : 0.055;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.08);
      gain.gain.setValueAtTime(vol, t + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }
  public trainPass(): void {
    if (!this.ctx || this.muted || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.exponentialRampToValueAtTime(190, t + 0.45);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.52);
  }
  public coin(combo = 1): void {
    const pitch = Math.min(1.5, 1 + (combo - 1) * 0.08);
    this.tone(987.77 * pitch, 1318.5 * pitch, 0.11, 'sine', 0.085);
  }
  public nearMiss(): void {
    this.trainPass();
    this.tone(660, 1046.5, 0.14, 'triangle', 0.11);
  }
  public magnet(): void {
    this.tone(440, 880, 0.14, 'sine', 0.11);
    setTimeout(() => this.tone(660, 1320, 0.18, 'triangle', 0.12), 75);
  }
  public finish(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      setTimeout(() => this.tone(n, n, i === 3 ? 0.48 : 0.18, 'triangle', 0.15), i * 100);
    });
  }
}
