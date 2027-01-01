import type { QualityPreset } from '../levels/types';

export interface HUDCallbacks {
  onPlay: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onToggleQuality: () => void;
}

export class HUD {
  private readonly timerEl: HTMLElement;
  private readonly progressFill: HTMLElement;
  private readonly progressDot: HTMLElement;
  private readonly cpTicks: HTMLElement[];
  private readonly speedGauge: HTMLElement;
  private readonly speedVal: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly startOverlay: HTMLElement;
  private readonly finishOverlay: HTMLElement;
  private readonly startBest: HTMLElement;
  private readonly finishTime: HTMLElement;
  private readonly newBest: HTMLElement;
  private readonly statBest: HTMLElement;
  private readonly statBoosts: HTMLElement;
  private readonly statCrashes: HTMLElement;
  private readonly btnQuality: HTMLButtonElement;
  private readonly soundOnIcon: SVGElement;
  private readonly soundOffIcon: SVGElement;
  private readonly loadingEl: HTMLElement;
  private toastTimer = 0;

  constructor(
    root: HTMLElement,
    levelName: string,
    subtitle: string,
    trackLength: number,
    checkpointPositions: number[],
    initialQuality: QualityPreset,
    cb: HUDCallbacks
  ) {
    root.innerHTML = `
      <div class="hud-top">
        <div class="hud-row">
          <div class="glass-pill"><small>TIME</small><span id="ui-timer">00.00</span></div>
          <div class="hud-actions">
            <button class="chip-btn ${initialQuality === 'ultra' ? 'ultra' : ''}" id="btn-quality" title="Graphics Quality">${initialQuality.toUpperCase()}</button>
            <button class="chip-btn" id="btn-mute" title="Toggle Sound" aria-label="Toggle Sound">
              <svg id="ic-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
              </svg>
              <svg id="ic-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="display:none">
                <path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>
              </svg>
            </button>
            <button class="chip-btn" id="btn-restart" title="Restart" aria-label="Restart">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>
              </svg>
            </button>
          </div>
        </div>
        <div class="progress-wrap">
          <div class="progress-fill" id="ui-prog-fill"></div>
          ${checkpointPositions
            .map((cpS, i) => `<div class="cp-tick" id="ui-cp-${i}" style="left:${((cpS / trackLength) * 100).toFixed(2)}%"></div>`)
            .join('')}
          <div class="progress-dot" id="ui-prog-dot"></div>
        </div>
      </div>

      <div class="toast" id="ui-toast">BOOST</div>

      <div class="speed-gauge" id="ui-speed-wrap">
        <strong id="ui-speed">0</strong>
        <span>km/h</span>
      </div>

      <div class="overlay" id="ui-start">
        <div class="title-block">
          <div class="badge">Level 1 · ${levelName}</div>
          <h1 class="title">SNOW BIKE<br/>ULTRA</h1>
          <p class="subtitle">${subtitle}</p>
        </div>
        <div class="cta-stack">
          <div class="swipe-hint">
            <div class="swipe-track"><div class="swipe-knob"></div></div>
            <span>Swipe / Drag to Steer</span>
          </div>
          <button class="btn-primary" id="btn-play">PLAY</button>
          <div class="best-pill" id="ui-start-best" style="display:none">BEST: --</div>
        </div>
      </div>

      <div class="overlay hidden" id="ui-finish">
        <div class="finish-card">
          <div class="badge">Run Complete</div>
          <h2>FINISH</h2>
          <div class="finish-time" id="ui-fin-time">00.00s</div>
          <div class="new-best" id="ui-new-best" style="display:none">New Best Time</div>
          <div class="stats-grid">
            <div class="stat-box"><strong id="ui-stat-best">--</strong><span>Best</span></div>
            <div class="stat-box"><strong id="ui-stat-boosts">0</strong><span>Boosts</span></div>
            <div class="stat-box"><strong id="ui-stat-crashes">0</strong><span>Crashes</span></div>
          </div>
          <button class="btn-primary" id="btn-again" style="width:100%">RACE AGAIN</button>
        </div>
      </div>

      <div class="loading-screen" id="ui-loading">
        <div class="spinner"></div>
        <div>Loading PBR World…</div>
      </div>
    `;

    this.timerEl = root.querySelector('#ui-timer')!;
    this.progressFill = root.querySelector('#ui-prog-fill')!;
    this.progressDot = root.querySelector('#ui-prog-dot')!;
    this.cpTicks = checkpointPositions.map((_, i) => root.querySelector(`#ui-cp-${i}`)!);
    this.speedGauge = root.querySelector('#ui-speed-wrap')!;
    this.speedVal = root.querySelector('#ui-speed')!;
    this.toastEl = root.querySelector('#ui-toast')!;
    this.startOverlay = root.querySelector('#ui-start')!;
    this.finishOverlay = root.querySelector('#ui-finish')!;
    this.startBest = root.querySelector('#ui-start-best')!;
    this.finishTime = root.querySelector('#ui-fin-time')!;
    this.newBest = root.querySelector('#ui-new-best')!;
    this.statBest = root.querySelector('#ui-stat-best')!;
    this.statBoosts = root.querySelector('#ui-stat-boosts')!;
    this.statCrashes = root.querySelector('#ui-stat-crashes')!;
    this.btnQuality = root.querySelector('#btn-quality')!;
    this.soundOnIcon = root.querySelector('#ic-on')!;
    this.soundOffIcon = root.querySelector('#ic-off')!;
    this.loadingEl = root.querySelector('#ui-loading')!;

    root.querySelector('#btn-play')!.addEventListener('click', cb.onPlay);
    root.querySelector('#btn-again')!.addEventListener('click', cb.onRestart);
    root.querySelector('#btn-restart')!.addEventListener('click', cb.onRestart);
    root.querySelector('#btn-mute')!.addEventListener('click', cb.onToggleMute);
    this.btnQuality.addEventListener('click', cb.onToggleQuality);
  }

  public hideLoading(): void {
    this.loadingEl.classList.add('done');
  }

  public setMuted(muted: boolean): void {
    this.soundOnIcon.style.display = muted ? 'none' : 'block';
    this.soundOffIcon.style.display = muted ? 'block' : 'none';
  }

  public setQuality(preset: QualityPreset): void {
    this.btnQuality.textContent = preset.toUpperCase();
    this.btnQuality.classList.toggle('ultra', preset === 'ultra');
  }

  public setBestTime(best: number): void {
    if (best > 0) {
      this.startBest.style.display = 'inline-block';
      this.startBest.textContent = `BEST: ${best.toFixed(2)}s`;
    }
  }

  public showToast(msg: string, kind: 'boost' | 'checkpoint' | 'crash' | 'bonus' | 'water', duration = 1.0): void {
    this.toastEl.textContent = msg;
    this.toastEl.className = `toast show ${kind}`;
    this.toastTimer = duration;
  }

  public tickToast(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.className = 'toast';
    }
  }

  public setMode(mode: 'title' | 'playing' | 'crashed' | 'finished'): void {
    this.startOverlay.classList.toggle('hidden', mode !== 'title');
    this.finishOverlay.classList.toggle('hidden', mode !== 'finished');
    this.speedGauge.classList.toggle('visible', mode === 'playing' || mode === 'crashed');
  }

  public resetProgress(): void {
    this.timerEl.textContent = '00.00';
    this.progressFill.style.width = '0%';
    this.progressDot.style.left = '0%';
    this.cpTicks.forEach((el) => el.classList.remove('reached'));
  }

  public markCheckpoint(idx: number): void {
    this.cpTicks[idx]?.classList.add('reached');
  }

  public updateStats(timer: number, progressPct: number, speedMps: number, boosting: boolean): void {
    this.timerEl.textContent = timer.toFixed(2).padStart(5, '0');
    const p = Math.max(0, Math.min(100, progressPct));
    this.progressFill.style.width = `${p}%`;
    this.progressDot.style.left = `${p}%`;
    this.speedVal.textContent = String(Math.round(speedMps * 3.1));
    this.speedGauge.classList.toggle('boosting', boosting);
  }

  public showFinish(time: number, best: number, isNewBest: boolean, boosts: number, crashes: number): void {
    this.finishTime.textContent = `${time.toFixed(2)}s`;
    this.statBest.textContent = `${best.toFixed(2)}s`;
    this.statBoosts.textContent = String(boosts);
    this.statCrashes.textContent = String(crashes);
    this.newBest.style.display = isNewBest ? 'inline-block' : 'none';
    this.setBestTime(best);
    this.setMode('finished');
  }
}
