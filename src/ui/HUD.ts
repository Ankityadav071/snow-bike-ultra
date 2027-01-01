import type { QualityPreset } from '../levels/types';

export type ActiveLevelId = 'indian-subway' | 'snowy-farm';

export interface HUDCallbacks {
  onPlay: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onToggleQuality: () => void;
  onSelectLevel: (id: ActiveLevelId) => void;
}

export class HUD {
  private readonly timerEl: HTMLElement;
  private readonly scoreEl: HTMLElement;
  private readonly scorePill: HTMLElement;
  private readonly coinEl: HTMLElement;
  private readonly coinPill: HTMLElement;
  private readonly magnetPill: HTMLElement;
  private readonly progressFill: HTMLElement;
  private readonly progressDot: HTMLElement;
  private readonly cpTicksWrap: HTMLElement;
  private cpTicks: HTMLElement[] = [];
  private readonly speedGauge: HTMLElement;
  private readonly speedVal: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly trainWarnEl: HTMLElement;
  private readonly startOverlay: HTMLElement;
  private readonly finishOverlay: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly subtitleEl: HTMLElement;
  private readonly startBest: HTMLElement;
  private readonly finishTime: HTMLElement;
  private readonly newBest: HTMLElement;
  private readonly statBest: HTMLElement;
  private readonly statCoins: HTMLElement;
  private readonly statCrashes: HTMLElement;
  private readonly btnQuality: HTMLButtonElement;
  private readonly tabSubway: HTMLButtonElement;
  private readonly tabSnow: HTMLButtonElement;
  private readonly soundOnIcon: SVGElement;
  private readonly soundOffIcon: SVGElement;
  private readonly loadingEl: HTMLElement;
  private toastTimer = 0;

  constructor(
    root: HTMLElement,
    initialLevel: ActiveLevelId,
    initialQuality: QualityPreset,
    cb: HUDCallbacks
  ) {
    root.innerHTML = `
      <div class="hud-top">
        <div class="hud-row">
          <div style="display:flex;gap:4px;align-items:center;flex-wrap:nowrap">
            <div class="glass-pill"><small>T</small><span id="ui-timer">00.00</span></div>
            <div class="glass-pill" id="ui-coin-pill" style="color:#ffd84d"><small>●</small><span id="ui-coins">0</span></div>
            <div class="glass-pill" id="ui-score-pill" style="color:#9ae6ff;display:none"><small>PTS</small><span id="ui-score">0</span></div>
          </div>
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
          <span id="ui-cp-wrap"></span>
          <div class="progress-dot" id="ui-prog-dot"></div>
        </div>
      </div>

      <div class="train-warn" id="ui-train-warn">⚠ TRAIN AHEAD</div>
      <div class="toast" id="ui-toast">BOOST</div>
      <div class="glass-pill" id="ui-magnet-pill" style="position:absolute;left:14px;bottom:max(18px,env(safe-area-inset-bottom));color:#4ff0ff;display:none;border-color:rgba(79,240,255,0.55)"><small>🧲</small><span id="ui-magnet-t">8s</span></div>

      <div class="speed-gauge" id="ui-speed-wrap">
        <strong id="ui-speed">0</strong>
        <span>km/h</span>
      </div>

      <div class="overlay" id="ui-start">
        <div class="title-block">
          <div class="level-tabs" role="tablist">
            <button class="level-tab ${initialLevel === 'indian-subway' ? 'active' : ''}" id="tab-subway">Indian Subway</button>
            <button class="level-tab ${initialLevel === 'snowy-farm' ? 'active' : ''}" id="tab-snow">Snowy Farm</button>
          </div>
          <h1 class="title" id="ui-title">INDIAN<br/>SUBWAY</h1>
          <p class="subtitle" id="ui-subtitle">Weave trains, chain near-misses &amp; grab magnets!</p>
        </div>
        <div class="cta-stack">
          <div class="swipe-hint">
            <div class="swipe-track"><div class="swipe-knob"></div></div>
            <span>Drag Steer · Swipe ↑ Jump · ↓ Duck</span>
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
            <div class="stat-box"><strong id="ui-stat-coins">0</strong><span>Coins</span></div>
            <div class="stat-box"><strong id="ui-stat-crashes">0</strong><span>Crashes</span></div>
          </div>
          <button class="btn-primary" id="btn-again" style="width:100%">RACE AGAIN</button>
        </div>
      </div>

      <div class="loading-screen" id="ui-loading">
        <div class="spinner"></div>
        <div>Loading World…</div>
      </div>
    `;

    this.timerEl = root.querySelector('#ui-timer')!;
    this.coinEl = root.querySelector('#ui-coins')!;
    this.coinPill = root.querySelector('#ui-coin-pill')!;
    this.scoreEl = root.querySelector('#ui-score')!;
    this.scorePill = root.querySelector('#ui-score-pill')!;
    this.magnetPill = root.querySelector('#ui-magnet-pill')!;
    this.progressFill = root.querySelector('#ui-prog-fill')!;
    this.progressDot = root.querySelector('#ui-prog-dot')!;
    this.cpTicksWrap = root.querySelector('#ui-cp-wrap')!;
    this.speedGauge = root.querySelector('#ui-speed-wrap')!;
    this.speedVal = root.querySelector('#ui-speed')!;
    this.toastEl = root.querySelector('#ui-toast')!;
    this.trainWarnEl = root.querySelector('#ui-train-warn')!;
    this.startOverlay = root.querySelector('#ui-start')!;
    this.finishOverlay = root.querySelector('#ui-finish')!;
    this.titleEl = root.querySelector('#ui-title')!;
    this.subtitleEl = root.querySelector('#ui-subtitle')!;
    this.startBest = root.querySelector('#ui-start-best')!;
    this.finishTime = root.querySelector('#ui-fin-time')!;
    this.newBest = root.querySelector('#ui-new-best')!;
    this.statBest = root.querySelector('#ui-stat-best')!;
    this.statCoins = root.querySelector('#ui-stat-coins')!;
    this.statCrashes = root.querySelector('#ui-stat-crashes')!;
    this.btnQuality = root.querySelector('#btn-quality')!;
    this.tabSubway = root.querySelector('#tab-subway')!;
    this.tabSnow = root.querySelector('#tab-snow')!;
    this.soundOnIcon = root.querySelector('#ic-on')!;
    this.soundOffIcon = root.querySelector('#ic-off')!;
    this.loadingEl = root.querySelector('#ui-loading')!;

    root.querySelector('#btn-play')!.addEventListener('click', cb.onPlay);
    root.querySelector('#btn-again')!.addEventListener('click', cb.onRestart);
    root.querySelector('#btn-restart')!.addEventListener('click', cb.onRestart);
    root.querySelector('#btn-mute')!.addEventListener('click', cb.onToggleMute);
    this.btnQuality.addEventListener('click', cb.onToggleQuality);
    this.tabSubway.addEventListener('click', () => cb.onSelectLevel('indian-subway'));
    this.tabSnow.addEventListener('click', () => cb.onSelectLevel('snowy-farm'));
  }

  public configureLevel(id: ActiveLevelId, trackLength: number, cpPositions: number[]): void {
    const isSubway = id === 'indian-subway';
    this.tabSubway.classList.toggle('active', isSubway);
    this.tabSnow.classList.toggle('active', !isSubway);
    this.coinPill.style.display = isSubway ? 'inline-flex' : 'none';
    this.scorePill.style.display = isSubway ? 'inline-flex' : 'none';
    this.titleEl.innerHTML = isSubway ? 'INDIAN<br/>SUBWAY' : 'SNOW BIKE<br/>ULTRA';
    this.subtitleEl.textContent = isSubway
      ? 'Weave trains, chain near-misses & grab magnets!'
      : 'Ride the alpine snow pass, hit ramps & clear the tractor';
    this.cpTicksWrap.innerHTML = cpPositions
      .map((s, i) => `<div class="cp-tick" id="ui-cp-${i}" style="left:${((s / trackLength) * 100).toFixed(2)}%"></div>`)
      .join('');
    this.cpTicks = cpPositions.map((_, i) => this.cpTicksWrap.querySelector(`#ui-cp-${i}`)!);
  }

  public hideLoading(): void { this.loadingEl.classList.add('done'); }

  public setMuted(muted: boolean): void {
    this.soundOnIcon.style.display = muted ? 'none' : 'block';
    this.soundOffIcon.style.display = muted ? 'block' : 'none';
  }

  public setQuality(preset: QualityPreset): void {
    this.btnQuality.textContent = preset.toUpperCase();
    this.btnQuality.classList.toggle('ultra', preset === 'ultra');
  }

  public setTrainWarning(show: boolean): void { this.trainWarnEl.classList.toggle('show', show); }
  public setCoins(coins: number): void { this.coinEl.textContent = String(coins); }
  public setScore(score: number): void { this.scoreEl.textContent = String(Math.floor(score)); }

  public setMagnetTimer(sec: number): void {
    if (sec > 0.1) {
      this.magnetPill.style.display = 'inline-flex';
      this.magnetPill.querySelector('#ui-magnet-t')!.textContent = `${Math.ceil(sec)}s`;
    } else {
      this.magnetPill.style.display = 'none';
    }
  }

  public setBestTime(best: number): void {
    if (best > 0) {
      this.startBest.style.display = 'inline-block';
      this.startBest.textContent = `BEST: ${best.toFixed(2)}s`;
    } else this.startBest.style.display = 'none';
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
    if (mode !== 'playing') { this.setTrainWarning(false); this.setMagnetTimer(0); }
  }

  public resetProgress(): void {
    this.timerEl.textContent = '00.00';
    this.coinEl.textContent = '0';
    this.scoreEl.textContent = '0';
    this.progressFill.style.width = '0%';
    this.progressDot.style.left = '0%';
    this.cpTicks.forEach((el) => el.classList.remove('reached'));
    this.setTrainWarning(false);
    this.setMagnetTimer(0);
  }

  public markCheckpoint(idx: number): void { this.cpTicks[idx]?.classList.add('reached'); }

  public updateStats(timer: number, progressPct: number, speedMps: number, boosting: boolean): void {
    this.timerEl.textContent = timer.toFixed(2).padStart(5, '0');
    const p = Math.max(0, Math.min(100, progressPct));
    this.progressFill.style.width = `${p}%`;
    this.progressDot.style.left = `${p}%`;
    this.speedVal.textContent = String(Math.round(speedMps * 3.1));
    this.speedGauge.classList.toggle('boosting', boosting);
  }

  public showFinish(time: number, best: number, isNewBest: boolean, coins: number, crashes: number): void {
    this.finishTime.textContent = `${time.toFixed(2)}s`;
    this.statBest.textContent = `${best.toFixed(2)}s`;
    this.statCoins.textContent = String(coins);
    this.statCrashes.textContent = String(crashes);
    this.newBest.style.display = isNewBest ? 'inline-block' : 'none';
    this.setBestTime(best);
    this.setMode('finished');
  }
}
