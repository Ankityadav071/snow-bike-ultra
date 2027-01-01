import type { QualityPreset } from '../levels/types';
import type { BikeLiveryId } from '../entities/Player';
import type { LevelId } from '../levels/journey-world';

export interface HUDCallbacks {
  onPlay: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onToggleQuality: () => void;
  onSelectLivery: (id: BikeLiveryId) => void;
  onSelectLevel: (id: LevelId) => void;
  onHorn: () => void;
  onJump: () => void;
  onNitro: () => void;
}

export class HUD {
  private readonly timerEl: HTMLElement;
  private readonly bottleEl: HTMLElement;
  private readonly bottlePill: HTMLElement;
  private readonly scoreEl: HTMLElement;
  private readonly comboEl: HTMLElement;
  private readonly biomeEl: HTMLElement;
  private readonly progressFill: HTMLElement;
  private readonly progressDot: HTMLElement;
  private readonly nitroFill: HTMLElement;
  private readonly speedLines: HTMLElement;
  private readonly cpTicks: HTMLElement[];
  private readonly speedGauge: HTMLElement;
  private readonly speedVal: HTMLElement;
  private readonly thumbControls: HTMLElement;
  private readonly btnNitro: HTMLButtonElement;
  private readonly toastEl: HTMLElement;
  private readonly startOverlay: HTMLElement;
  private readonly finishOverlay: HTMLElement;
  private readonly startBest: HTMLElement;
  private readonly finishTime: HTMLElement;
  private readonly newBest: HTMLElement;
  private readonly statBest: HTMLElement;
  private readonly statBottles: HTMLElement;
  private readonly statScore: HTMLElement;
  private readonly btnQuality: HTMLButtonElement;
  private readonly soundOnIcon: SVGElement;
  private readonly soundOffIcon: SVGElement;
  private readonly loadingEl: HTMLElement;
  private readonly liveryBtns: HTMLButtonElement[];
  private toastTimer = 0;

  constructor(
    root: HTMLElement,
    badgeLabel: string,
    titleHtml: string,
    subtitle: string,
    trackLength: number,
    checkpointPositions: number[],
    initialQuality: QualityPreset,
    initialLivery: BikeLiveryId,
    initialLevel: LevelId,
    cb: HUDCallbacks
  ) {
    root.innerHTML = `
      <div class="speed-lines" id="ui-speed-lines"></div>

      <div class="hud-top">
        <div class="hud-row">
          <div class="hud-left">
            <div class="glass-pill"><small>T</small><span id="ui-timer">00.0</span></div>
            <div class="glass-pill bottle-pill" id="ui-bottle-pill"><span class="b-icon">🍾</span><span id="ui-bottles">0</span></div>
            <div class="glass-pill score-pill"><span id="ui-score">0</span><em id="ui-combo" class="combo-tag">×1</em></div>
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
          ${checkpointPositions
            .map((cpS, i) => `<div class="cp-tick" id="ui-cp-${i}" style="left:${((cpS / trackLength) * 100).toFixed(2)}%"></div>`)
            .join('')}
          <div class="progress-dot" id="ui-prog-dot"></div>
        </div>
        <div class="sub-bar">
          <span class="biome-pill" id="ui-biome">DELHI • MORNING</span>
          <div class="nitro-track" title="Nitro Meter">
            <div class="nitro-fill" id="ui-nitro-fill"></div>
          </div>
        </div>
      </div>

      <div class="toast" id="ui-toast">BOOST</div>

      <div class="thumb-controls" id="ui-thumb-controls">
        <div class="thumb-left">
          <button class="action-btn horn-btn" id="btn-horn" aria-label="Horn">📣</button>
          <button class="action-btn jump-btn" id="btn-jump" aria-label="Jump">↑</button>
        </div>
        <div class="thumb-right">
          <button class="action-btn nitro-btn" id="btn-nitro" aria-label="Nitro">⚡</button>
          <div class="speed-gauge" id="ui-speed-wrap">
            <strong id="ui-speed">0</strong>
            <span>km/h</span>
          </div>
        </div>
      </div>

      <div class="overlay" id="ui-start">
        <div class="title-block">
          <div class="badge">${badgeLabel}</div>
          <h1 class="title">${titleHtml}</h1>
          <p class="subtitle">${subtitle}</p>
        </div>
        <div class="cta-stack">
          <div class="level-row" aria-label="Select Level">
            <button class="lvl-pill ${initialLevel === 1 ? 'active' : ''}" data-level="1">LVL 1 · HIMALAYA</button>
            <button class="lvl-pill ${initialLevel === 2 ? 'active' : ''}" data-level="2">LVL 2 · GOA</button>
            <button class="lvl-pill ${initialLevel === 3 ? 'active' : ''}" data-level="3">LVL 3 · ALL 8</button>
          </div>
          <div class="livery-row" aria-label="Bike Color">
            <button class="livery-dot blue ${initialLivery === 'blue' ? 'active' : ''}" data-livery="blue" title="Racing Blue"></button>
            <button class="livery-dot saffron ${initialLivery === 'saffron' ? 'active' : ''}" data-livery="saffron" title="Saffron Fire"></button>
            <button class="livery-dot emerald ${initialLivery === 'emerald' ? 'active' : ''}" data-livery="emerald" title="Himalayan Emerald"></button>
          </div>
          <div class="swipe-hint">
            <div class="swipe-track"><div class="swipe-knob"></div></div>
            <span>Drag Steer · Swipe ↑ Jump · Double-Tap ⚡</span>
          </div>
          <button class="btn-primary" id="btn-play">RIDE NOW</button>
          <div class="best-pill" id="ui-start-best" style="display:none">BEST: --</div>
        </div>
      </div>

      <div class="overlay hidden" id="ui-finish">
        <div class="finish-card">
          <div class="badge">Journey Complete</div>
          <h2>HIMALAYA!</h2>
          <div class="finish-time" id="ui-fin-time">00.00s</div>
          <div class="new-best" id="ui-new-best" style="display:none">New Best Score</div>
          <div class="stats-grid">
            <div class="stat-box"><strong id="ui-stat-score">0</strong><span>Score</span></div>
            <div class="stat-box"><strong id="ui-stat-bottles">0</strong><span>🍾 Bottles</span></div>
            <div class="stat-box"><strong id="ui-stat-best">--</strong><span>Best Time</span></div>
          </div>
          <button class="btn-primary" id="btn-again" style="width:100%">RIDE AGAIN</button>
        </div>
      </div>

      <div class="loading-screen" id="ui-loading">
        <div class="spinner"></div>
        <div>Loading Journey World…</div>
      </div>
    `;

    this.timerEl = root.querySelector('#ui-timer')!;
    this.bottleEl = root.querySelector('#ui-bottles')!;
    this.bottlePill = root.querySelector('#ui-bottle-pill')!;
    this.scoreEl = root.querySelector('#ui-score')!;
    this.comboEl = root.querySelector('#ui-combo')!;
    this.biomeEl = root.querySelector('#ui-biome')!;
    this.progressFill = root.querySelector('#ui-prog-fill')!;
    this.progressDot = root.querySelector('#ui-prog-dot')!;
    this.nitroFill = root.querySelector('#ui-nitro-fill')!;
    this.speedLines = root.querySelector('#ui-speed-lines')!;
    this.cpTicks = checkpointPositions.map((_, i) => root.querySelector(`#ui-cp-${i}`)!);
    this.speedGauge = root.querySelector('#ui-speed-wrap')!;
    this.speedVal = root.querySelector('#ui-speed')!;
    this.thumbControls = root.querySelector('#ui-thumb-controls')!;
    this.btnNitro = root.querySelector('#btn-nitro')!;
    this.toastEl = root.querySelector('#ui-toast')!;
    this.startOverlay = root.querySelector('#ui-start')!;
    this.finishOverlay = root.querySelector('#ui-finish')!;
    this.startBest = root.querySelector('#ui-start-best')!;
    this.finishTime = root.querySelector('#ui-fin-time')!;
    this.newBest = root.querySelector('#ui-new-best')!;
    this.statBest = root.querySelector('#ui-stat-best')!;
    this.statBottles = root.querySelector('#ui-stat-bottles')!;
    this.statScore = root.querySelector('#ui-stat-score')!;
    this.btnQuality = root.querySelector('#btn-quality')!;
    this.soundOnIcon = root.querySelector('#ic-on')!;
    this.soundOffIcon = root.querySelector('#ic-off')!;
    this.loadingEl = root.querySelector('#ui-loading')!;
    this.liveryBtns = Array.from(root.querySelectorAll('.livery-dot'));

    root.querySelector('#btn-play')!.addEventListener('click', cb.onPlay);
    root.querySelector('#btn-again')!.addEventListener('click', cb.onRestart);
    root.querySelector('#btn-restart')!.addEventListener('click', cb.onRestart);
    root.querySelector('#btn-mute')!.addEventListener('click', cb.onToggleMute);
    this.btnQuality.addEventListener('click', cb.onToggleQuality);

    root.querySelector('#btn-horn')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onHorn(); });
    root.querySelector('#btn-jump')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onJump(); });
    this.btnNitro.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onNitro(); });

    this.liveryBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.livery as BikeLiveryId;
        this.liveryBtns.forEach((b) => b.classList.toggle('active', b === btn));
        cb.onSelectLivery(id);
      });
    });

    Array.from(root.querySelectorAll('.lvl-pill')).forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = Number((el as HTMLButtonElement).dataset.level) as LevelId;
        cb.onSelectLevel(id);
      });
    });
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

  public setBest(bestTime: number, bestScore: number): void {
    if (bestTime > 0 || bestScore > 0) {
      this.startBest.style.display = 'inline-block';
      const parts: string[] = [];
      if (bestScore > 0) parts.push(`BEST: ${bestScore.toLocaleString()} PTS`);
      if (bestTime > 0) parts.push(`${bestTime.toFixed(1)}s`);
      this.startBest.textContent = parts.join(' · ');
    }
  }

  public setBiome(label: string, timeLabel: string): void {
    const next = `${label} • ${timeLabel}`;
    if (this.biomeEl.textContent !== next) {
      this.biomeEl.textContent = next;
    }
  }

  public setBottles(count: number, pop = false): void {
    this.bottleEl.textContent = String(count);
    if (pop) {
      this.bottlePill.classList.remove('pop');
      void this.bottlePill.offsetWidth;
      this.bottlePill.classList.add('pop');
    }
  }

  public setScoreCombo(score: number, combo: number): void {
    this.scoreEl.textContent = Math.floor(score).toLocaleString();
    const mult = Math.min(5, Math.max(1, combo));
    this.comboEl.textContent = `×${mult}`;
    this.comboEl.classList.toggle('hot', mult >= 2);
  }

  public showToast(msg: string, kind: 'boost' | 'checkpoint' | 'crash' | 'bonus' | 'water' | 'biome', duration = 1.0): void {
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
    this.thumbControls.classList.toggle('visible', mode === 'playing' || mode === 'crashed');
    this.speedGauge.classList.toggle('visible', mode === 'playing' || mode === 'crashed');
    if (mode !== 'playing') this.speedLines.classList.remove('active');
  }

  public resetProgress(): void {
    this.timerEl.textContent = '00.0';
    this.bottleEl.textContent = '0';
    this.scoreEl.textContent = '0';
    this.comboEl.textContent = '×1';
    this.comboEl.classList.remove('hot');
    this.progressFill.style.width = '0%';
    this.progressDot.style.left = '0%';
    this.nitroFill.style.width = '0%';
    this.btnNitro.classList.remove('ready');
    this.speedLines.classList.remove('active');
    this.cpTicks.forEach((el) => el.classList.remove('reached'));
  }

  public markCheckpoint(idx: number): void {
    this.cpTicks[idx]?.classList.add('reached');
  }

  public updateStats(timer: number, progressPct: number, speedMps: number, boosting: boolean, nitroPct = 0): void {
    this.timerEl.textContent = timer.toFixed(1).padStart(4, '0');
    const p = Math.max(0, Math.min(100, progressPct));
    this.progressFill.style.width = `${p}%`;
    this.progressDot.style.left = `${p}%`;
    this.speedVal.textContent = String(Math.round(speedMps * 3.1));
    this.speedGauge.classList.toggle('boosting', boosting);
    this.speedLines.classList.toggle('active', boosting);
    const n = Math.max(0, Math.min(100, nitroPct));
    this.nitroFill.style.width = `${n}%`;
    this.btnNitro.classList.toggle('ready', n >= 30 || boosting);
  }

  public showFinish(time: number, bestTime: number, score: number, bestScore: number, isNewBest: boolean, bottles: number): void {
    this.finishTime.textContent = `${time.toFixed(2)}s`;
    this.statScore.textContent = Math.floor(score).toLocaleString();
    this.statBottles.textContent = String(bottles);
    this.statBest.textContent = `${bestTime.toFixed(1)}s`;
    this.newBest.style.display = isNewBest ? 'inline-block' : 'none';
    this.setBest(bestTime, bestScore);
    this.setMode('finished');
  }
}
