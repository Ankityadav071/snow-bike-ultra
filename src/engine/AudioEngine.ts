export class AudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private carveGain: GainNode | null = null;
  private carveFilter: BiquadFilterNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private musicOsc: OscillatorNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicGain: GainNode | null = null;
  private musicBeatPhase = 0;
  public muted = false;
  public musicMuted = false;
  public sfxMuted = false;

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

    // Continuous wind & road glide bed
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

    // Dynamic tire carving scrape scaled by lateral velocity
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

    // Subtle procedural twin-cylinder sport-bike engine hum
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.value = 72;
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.value = 144;
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 260;
    this.engineFilter.Q.value = 1.6;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);
    this.engineOsc1.start();
    this.engineOsc2.start();

    // Subtle procedural driving synth-bass music bed (zero audio files!)
    this.musicOsc = this.ctx.createOscillator();
    this.musicOsc.type = 'triangle';
    this.musicOsc.frequency.value = 110;
    this.musicFilter = this.ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.value = 420;
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0;
    this.musicOsc.connect(this.musicFilter);
    this.musicFilter.connect(this.musicGain);
    this.musicGain.connect(this.ctx.destination);
    this.musicOsc.start();
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    this.sfxMuted = m;
    this.musicMuted = m;
    if (this.ctx) {
      this.windGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.carveGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.engineGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.musicGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public setMusicMuted(m: boolean): void {
    this.musicMuted = m;
    this.muted = this.musicMuted && this.sfxMuted;
    if (m && this.ctx) this.musicGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
  }

  public setSfxMuted(m: boolean): void {
    this.sfxMuted = m;
    this.muted = this.musicMuted && this.sfxMuted;
    if (m && this.ctx) {
      this.windGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.carveGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.engineGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public updateAmbience(
    speed: number,
    lateralAbs: number,
    active: boolean,
    airborne: boolean,
    inWater: boolean,
    inBarn: boolean,
    boosting = false
  ): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.carveGain || !this.carveFilter) return;
    const t = this.ctx.currentTime;
    if (!active || (this.sfxMuted && this.musicMuted)) {
      this.windGain.gain.setTargetAtTime(0, t, 0.08);
      this.carveGain.gain.setTargetAtTime(0, t, 0.08);
      this.engineGain?.gain.setTargetAtTime(0, t, 0.08);
      this.musicGain?.gain.setTargetAtTime(0, t, 0.08);
      return;
    }
    const norm = Math.min(1, speed / 52);
    if (this.sfxMuted) {
      this.windGain.gain.setTargetAtTime(0, t, 0.05);
      this.carveGain.gain.setTargetAtTime(0, t, 0.05);
      this.engineGain?.gain.setTargetAtTime(0, t, 0.05);
    } else {
      const wGain = airborne ? norm * 0.042 : inWater ? norm * 0.09 : norm * (boosting ? 0.075 : 0.048);
      const baseFreq = inBarn ? 240 : airborne ? 850 : inWater ? 1150 : 340;
      this.windGain.gain.setTargetAtTime(wGain, t, 0.08);
      this.windFilter.frequency.setTargetAtTime(baseFreq + norm * 720, t, 0.08);

      const carveAmt = airborne ? 0 : Math.min(1, lateralAbs / 14);
      this.carveGain.gain.setTargetAtTime(carveAmt * 0.048, t, 0.05);
      this.carveFilter.frequency.setTargetAtTime(1400 + carveAmt * 1800, t, 0.05);

      if (this.engineOsc1 && this.engineOsc2 && this.engineFilter && this.engineGain) {
        const rpmBase = 68 + norm * 112 + (boosting ? 38 : 0) + (airborne ? 18 : 0);
        this.engineOsc1.frequency.setTargetAtTime(rpmBase, t, 0.09);
        this.engineOsc2.frequency.setTargetAtTime(rpmBase * 2.01, t, 0.09);
        const cut = inBarn ? 240 : 280 + norm * 520 + (boosting ? 360 : 0);
        this.engineFilter.frequency.setTargetAtTime(cut, t, 0.09);
        this.engineGain.gain.setTargetAtTime(boosting ? 0.036 : 0.024, t, 0.08);
      }
    }
    if (this.musicOsc && this.musicFilter && this.musicGain) {
      if (this.musicMuted) {
        this.musicGain.gain.setTargetAtTime(0, t, 0.06);
      } else {
        const notes = [110, 110, 130.8, 146.8, 110, 98, 130.8, 164.8];
        this.musicBeatPhase = (this.musicBeatPhase + (boosting ? 0.14 : 0.095)) % notes.length;
        const note = notes[Math.floor(this.musicBeatPhase)];
        const pulse = 0.01 + 0.012 * Math.max(0, Math.sin(this.musicBeatPhase * Math.PI * 2));
        this.musicOsc.frequency.setTargetAtTime(note, t, 0.04);
        this.musicFilter.frequency.setTargetAtTime(boosting ? 680 : 420, t, 0.08);
        this.musicGain.gain.setTargetAtTime(pulse, t, 0.06);
      }
    }
  }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType = 'triangle', vol = 0.12): void {
    if (!this.ctx || this.sfxMuted) return;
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
  public nitro(): void {
    this.tone(160, 520, 0.34, 'sawtooth', 0.11);
    this.tone(320, 980, 0.38, 'triangle', 0.09);
    if (!this.ctx || this.sfxMuted || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, t);
    filter.frequency.exponentialRampToValueAtTime(2400, t + 0.32);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.48);
  }
  public nearMiss(): void {
    this.tone(740, 1240, 0.12, 'sine', 0.1);
    setTimeout(() => this.tone(980, 1480, 0.14, 'triangle', 0.08), 45);
  }
  public smash(): void {
    this.tone(180, 52, 0.22, 'square', 0.12);
    this.tone(420, 160, 0.16, 'sawtooth', 0.08);
  }
  public jump(): void { this.tone(190, 420, 0.14, 'sine', 0.09); }
  public land(): void { this.tone(115, 42, 0.16, 'triangle', 0.15); }
  public splash(): void {
    if (!this.ctx || this.sfxMuted || !this.noiseBuf) return;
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
  private brassHonk(f1: number, f2: number, startOffset: number, dur: number, vol: number): void {
    if (!this.ctx || this.sfxMuted) return;
    const t0 = this.ctx.currentTime + startOffset;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1180, t0);
    filter.Q.setValueAtTime(2.4, t0);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.setValueAtTime(vol * 0.92, t0 + dur - 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    [f1, f2].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t0);
      osc.connect(filter);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }
  public horn(reply = false): void {
    if (!this.ctx || this.sfxMuted) return;
    if (reply) {
      // Polite auto reply beep
      this.brassHonk(350, 440, 0.0, 0.14, 0.055);
    } else {
      // Realistic punchy Indian dual-tone bike double-honk ("POM-POM!")
      this.brassHonk(392, 494, 0.0, 0.11, 0.095);
      this.brassHonk(392, 494, 0.15, 0.14, 0.105);
    }
  }
  public powerup(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      setTimeout(() => this.tone(freq, freq * 1.12, 0.14, 'triangle', 0.11), i * 48);
    });
  }
  public shieldBreak(): void {
    this.tone(980, 320, 0.28, 'sine', 0.14);
    this.tone(1480, 440, 0.22, 'triangle', 0.09);
    if (!this.ctx || this.sfxMuted || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2800, t);
    filter.frequency.exponentialRampToValueAtTime(650, t + 0.34);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.38);
  }
  public thunder(): void {
    if (!this.ctx || this.sfxMuted || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    // Sharp initial crack + deep rolling monsoon rumble
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuf;
    const cf = this.ctx.createBiquadFilter();
    cf.type = 'bandpass';
    cf.frequency.setValueAtTime(860, t);
    cf.frequency.exponentialRampToValueAtTime(160, t + 0.26);
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.001, t);
    cg.gain.linearRampToValueAtTime(0.13, t + 0.02);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    crack.connect(cf);
    cf.connect(cg);
    cg.connect(this.ctx.destination);
    crack.start(t);
    crack.stop(t + 0.46);

    const rumble = this.ctx.createBufferSource();
    rumble.buffer = this.noiseBuf;
    const rf = this.ctx.createBiquadFilter();
    rf.type = 'lowpass';
    rf.frequency.setValueAtTime(220, t + 0.08);
    rf.frequency.exponentialRampToValueAtTime(68, t + 1.9);
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.001, t + 0.04);
    rg.gain.linearRampToValueAtTime(0.18, t + 0.28);
    rg.gain.exponentialRampToValueAtTime(0.001, t + 2.0);
    rumble.connect(rf);
    rf.connect(rg);
    rg.connect(this.ctx.destination);
    rumble.start(t + 0.04);
    rumble.stop(t + 2.05);
  }
  public cash(): void {
    this.tone(1046.5, 1396.9, 0.08, 'sine', 0.1);
    setTimeout(() => this.tone(1396.9, 1760, 0.14, 'triangle', 0.11), 55);
  }
  public upgrade(): void {
    this.tone(330, 523.25, 0.08, 'square', 0.08);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.tone(f, f * 1.06, 0.14, 'triangle', 0.12), 55 + i * 52);
    });
  }
  public lap(): void {
    this.brassHonk(440, 554.37, 0.0, 0.12, 0.09);
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      setTimeout(() => this.tone(f, f, i === 3 ? 0.34 : 0.12, 'triangle', 0.12), 80 + i * 68);
    });
  }
  public bossHit(): void {
    this.tone(140, 48, 0.18, 'sawtooth', 0.16);
    this.tone(420, 190, 0.14, 'square', 0.1);
  }
  public bossKO(): void {
    this.tone(220, 42, 0.42, 'sawtooth', 0.2);
    this.thunder();
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      setTimeout(() => this.tone(f, f * 1.02, 0.28, 'triangle', 0.14), 180 + i * 75);
    });
  }
  public zombieSmash(): void {
    this.tone(190, 62, 0.2, 'sawtooth', 0.13);
    this.tone(520, 180, 0.14, 'square', 0.08);
  }
  public strike(): void {
    this.tone(620, 160, 0.14, 'sawtooth', 0.14);
    this.tone(940, 280, 0.1, 'triangle', 0.12);
    if (!this.ctx || this.sfxMuted || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, t);
    filter.frequency.exponentialRampToValueAtTime(480, t + 0.16);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    src.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
    src.start(t); src.stop(t + 0.2);
  }
  public slide(): void {
    this.tone(360, 180, 0.18, 'sine', 0.07);
    if (!this.ctx || this.sfxMuted || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1500, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    src.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
    src.start(t); src.stop(t + 0.3);
  }
  public coin(combo = 1): void {
    const p = Math.min(1.6, 1 + (combo - 1) * 0.06);
    this.tone(980 * p, 1480 * p, 0.065, 'sine', 0.085);
    setTimeout(() => this.tone(1560 * p, 1980 * p, 0.075, 'triangle', 0.045), 24);
  }
  public diamond(): void {
    [1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => {
      setTimeout(() => this.tone(f, f * 1.04, 0.14, 'sine', 0.1), i * 38);
    });
  }
  public feverStart(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      setTimeout(() => this.tone(f, f * 1.08, 0.16, 'triangle', 0.12), i * 44);
    });
  }
  public bellHorn(): void {
    this.tone(1560, 1520, 0.12, 'sine', 0.11);
    setTimeout(() => this.tone(1560, 1520, 0.16, 'sine', 0.1), 110);
  }
  public superBurst(): void {
    this.tone(140, 880, 0.36, 'sawtooth', 0.16);
    this.thunder();
    setTimeout(() => this.tone(440, 1320, 0.32, 'triangle', 0.14), 80);
  }
  public bruiserHit(): void {
    this.tone(110, 44, 0.24, 'square', 0.16);
    this.tone(280, 110, 0.18, 'sawtooth', 0.11);
  }
  public droneZap(): void {
    this.tone(1280, 260, 0.16, 'sawtooth', 0.12);
    setTimeout(() => this.tone(720, 180, 0.14, 'square', 0.08), 35);
  }
  public finish(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      setTimeout(() => this.tone(n, n, i === 3 ? 0.48 : 0.18, 'triangle', 0.15), i * 100);
    });
  }
}
