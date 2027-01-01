import type { QualityPreset } from '../levels/types';
import type { BikeLiveryId } from '../entities/Player';
import type { BiomeId, LevelId } from '../levels/journey-world';
import type { Progression, UpgradeId } from '../engine/Progression';

export const BIOME_ICONS: Record<BiomeId, string> = {
  delhi: '🏙️',
  desert: '🏜️',
  farm: '🌾',
  coastal: '🏖️',
  temple: '🛕',
  monsoon: '🌧️',
  mountain: '🏔️',
  snow: '❄️'
};

export interface HUDCallbacks {
  onPlay: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onToggleMute: () => void;
  onToggleQuality: () => void;
  onSelectLivery: (id: BikeLiveryId) => void;
  onSelectLevel: (id: LevelId) => void;
  onBuyUpgrade: (id: UpgradeId) => boolean;
  onHorn: () => void;
  onJump: () => void;
  onSlide: () => void;
  onStrike: () => void;
  onNitro: () => void;
}

export interface StoryBriefingMeta {
  actTag: string;
  bossName: string;
  introLine: string;
  isEndless: boolean;
}

export interface ProgressMarker {
  biome: BiomeId;
  s: number;
}

const UPGRADE_META: { id: UpgradeId; icon: string; name: string; desc: string }[] = [
  { id: 'engine', icon: '🏍️', name: 'ENGINE', desc: '+1.0 m/s Top & Boost Speed' },
  { id: 'magnet', icon: '🧲', name: 'MAGNET', desc: '+2s Bottle Pull Duration' },
  { id: 'nitro', icon: '⚡', name: 'NITRO', desc: '+Start Charge & Faster Fill' }
];

export class HUD {
  private readonly root: HTMLElement;
  private readonly timerEl: HTMLElement;
  private readonly bottleEl: HTMLElement;
  private readonly bottlePill: HTMLElement;
  private readonly scoreEl: HTMLElement;
  private readonly comboEl: HTMLElement;
  private readonly biomeEl: HTMLElement;
  private readonly endlessBar: HTMLElement;
  private readonly heartsEl: HTMLElement;
  private readonly lapEl: HTMLElement;
  private readonly distEl: HTMLElement;
  private readonly bossWrap: HTMLElement;
  private readonly bossNameEl: HTMLElement;
  private readonly bossSubEl: HTMLElement;
  private readonly bossFillEl: HTMLElement;
  private readonly storyBanner: HTMLElement;
  private readonly storyModal: HTMLElement;
  private readonly progressFill: HTMLElement;
  private readonly progressDot: HTMLElement;
  private readonly nitroFill: HTMLElement;
  private readonly puMagnetPill: HTMLElement;
  private readonly puMagnetVal: HTMLElement;
  private readonly puShieldPill: HTMLElement;
  private readonly speedLines: HTMLElement;
  private readonly lightningFlash: HTMLElement;
  private readonly rainLens: HTMLElement;
  private readonly cpTicks: HTMLElement[];
  private readonly speedGauge: HTMLElement;
  private readonly speedVal: HTMLElement;
  private readonly thumbControls: HTMLElement;
  private readonly btnNitro: HTMLButtonElement;
  private readonly btnStrike: HTMLButtonElement;
  private readonly toastEl: HTMLElement;
  private readonly startOverlay: HTMLElement;
  private readonly finishOverlay: HTMLElement;
  private readonly finishBadge: HTMLElement;
  private readonly finishHeading: HTMLElement;
  private readonly finishStarsEl: HTMLElement;
  private readonly finishCashEl: HTMLElement;
  private readonly startBest: HTMLElement;
  private readonly finishTime: HTMLElement;
  private readonly newBest: HTMLElement;
  private readonly statBest: HTMLElement;
  private readonly statBestLbl: HTMLElement;
  private readonly statBottles: HTMLElement;
  private readonly statScore: HTMLElement;
  private readonly btnNextLvl: HTMLButtonElement | null;
  private readonly btnQuality: HTMLButtonElement;
  private readonly soundOnIcon: SVGElement;
  private readonly soundOffIcon: SVGElement;
  private readonly loadingEl: HTMLElement;
  private readonly liveryBtns: HTMLButtonElement[];
  private readonly garageModal: HTMLElement;
  private readonly garageCashBadge: HTMLElement;
  private readonly garageModalCash: HTMLElement;
  private readonly garageUpgradesEl: HTMLElement;
  private readonly garageMissionsEl: HTMLElement;
  private readonly progression: Progression;
  private readonly onBuyUpgrade: (id: UpgradeId) => boolean;
  private toastTimer = 0;
  private storyTimer = 0;

  constructor(
    root: HTMLElement,
    badgeLabel: string,
    titleHtml: string,
    subtitle: string,
    trackLength: number,
    isEndless: boolean,
    storyMeta: StoryBriefingMeta,
    checkpointPositions: number[],
    biomeMarkers: ProgressMarker[],
    bestStarsByLevel: Record<LevelId, number>,
    progression: Progression,
    initialQuality: QualityPreset,
    initialLivery: BikeLiveryId,
    initialLevel: LevelId,
    cb: HUDCallbacks
  ) {
    this.root = root;
    this.progression = progression;
    this.onBuyUpgrade = cb.onBuyUpgrade;

    const starsChip = (lvl: LevelId) => {
      if (lvl === 4) return '';
      const st = bestStarsByLevel[lvl] || 0;
      return st > 0 ? `<span class="lvl-stars">${'★'.repeat(st)}</span>` : '';
    };
    const nextLvl: LevelId | null = initialLevel === 1 ? 2 : initialLevel === 2 ? 3 : null;
    const finishTitle =
      initialLevel === 1 ? 'ACT 1 CLEAR!' : initialLevel === 2 ? 'ACT 2 CLEAR!' : initialLevel === 3 ? 'MEERA RESCUED!' : 'LOOP OVER';

    root.innerHTML = `
      <div class="speed-lines" id="ui-speed-lines"></div>
      <div class="lightning-flash" id="ui-lightning"></div>
      <div class="rain-lens" id="ui-rain-lens">
        <span class="drop d1"></span><span class="drop d2"></span><span class="drop d3"></span>
        <span class="drop d4"></span><span class="drop d5"></span><span class="drop d6"></span>
        <span class="drop d7"></span><span class="drop d8"></span>
      </div>

      <div class="hud-top">
        <div class="hud-row">
          <div class="hud-left">
            <div class="glass-pill"><small>${isEndless ? 'KM' : 'T'}</small><span id="ui-timer">${isEndless ? '0.0' : '00.0'}</span></div>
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
          ${biomeMarkers
            .map((m) => `<span class="biome-marker" style="left:${Math.min(96, Math.max(4, (m.s / trackLength) * 100 + 4)).toFixed(2)}%" title="${m.biome}">${BIOME_ICONS[m.biome]}</span>`)
            .join('')}
          <div class="progress-dot" id="ui-prog-dot"></div>
        </div>
        <div class="sub-bar">
          <span class="biome-pill" id="ui-biome">DELHI • MORNING</span>
          <div class="powerup-row">
            <span class="pu-pill magnet" id="ui-pu-magnet" style="display:none">🧲 <b id="ui-pu-magnet-t">7.0s</b></span>
            <span class="pu-pill shield" id="ui-pu-shield" style="display:none">🛡️ READY</span>
          </div>
          <div class="nitro-track" title="Nitro Meter">
            <div class="nitro-fill" id="ui-nitro-fill"></div>
          </div>
        </div>
        <div class="endless-bar" id="ui-endless-bar" style="display:${isEndless ? 'flex' : 'none'}">
          <span class="hearts-pill" id="ui-hearts">❤️❤️❤️</span>
          <span class="lap-pill" id="ui-lap">LAP 1</span>
          <span class="dist-pill" id="ui-dist">0.00 KM</span>
        </div>
        <div class="boss-wrap" id="ui-boss-wrap" style="display:none">
          <div class="boss-label"><span class="boss-skull">💀</span><strong id="ui-boss-name">DON BHAIRAVA</strong><span class="boss-sub" id="ui-boss-sub">BOSS</span></div>
          <div class="boss-track"><div class="boss-fill" id="ui-boss-fill"></div></div>
        </div>
      </div>

      <div class="story-banner" id="ui-story-line"></div>
      <div class="toast" id="ui-toast">BOOST</div>

      <div class="thumb-controls" id="ui-thumb-controls">
        <div class="thumb-left">
          <button class="action-btn horn-btn" id="btn-horn" aria-label="Horn">📣</button>
          <button class="action-btn slide-btn" id="btn-slide" aria-label="Slide">↓</button>
          <button class="action-btn jump-btn" id="btn-jump" aria-label="Jump">↑</button>
        </div>
        <div class="thumb-right">
          <button class="action-btn strike-btn" id="btn-strike" aria-label="Strike">⚔️</button>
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
            <button class="lvl-pill ${initialLevel === 1 ? 'active' : ''}" data-level="1">LVL 1${starsChip(1)}</button>
            <button class="lvl-pill ${initialLevel === 2 ? 'active' : ''}" data-level="2">LVL 2${starsChip(2)}</button>
            <button class="lvl-pill ${initialLevel === 3 ? 'active' : ''}" data-level="3">LVL 3${starsChip(3)}</button>
            <button class="lvl-pill endless ${initialLevel === 4 ? 'active' : ''}" data-level="4">∞ LOOP</button>
          </div>
          <div class="style-row">
            <div class="livery-row" aria-label="Bike Color">
              <button class="livery-dot blue ${initialLivery === 'blue' ? 'active' : ''}" data-livery="blue" title="Racing Blue"></button>
              <button class="livery-dot saffron ${initialLivery === 'saffron' ? 'active' : ''}" data-livery="saffron" title="Saffron Fire"></button>
              <button class="livery-dot emerald ${initialLivery === 'emerald' ? 'active' : ''}" data-livery="emerald" title="Himalayan Emerald"></button>
            </div>
            <button class="story-pill" id="btn-open-story">📖 STORY</button>
            <button class="garage-pill" id="btn-open-garage">🔧 GARAGE <b id="ui-garage-cash">₹${progression.cash}</b></button>
          </div>
          <div class="swipe-hint">
            <div class="swipe-track"><div class="swipe-knob"></div></div>
            <span>Drag · ↑ Jump · ↓ Slide · ⚔️ Strike</span>
          </div>
          <button class="btn-primary" id="btn-play">${isEndless ? 'START LOOP' : 'RIDE NOW'}</button>
          <div class="best-pill" id="ui-start-best" style="display:none">BEST: --</div>
        </div>
      </div>

      <div class="overlay hidden" id="ui-finish">
        <div class="finish-card">
          <div class="badge" id="ui-fin-badge">${isEndless ? 'Endless Run Complete' : 'Story Act Complete'}</div>
          <h2 id="ui-fin-heading">${finishTitle}</h2>
          <div class="stars-row" id="ui-fin-stars" style="display:${isEndless ? 'none' : 'flex'}">
            <span class="star">★</span><span class="star">★</span><span class="star">★</span>
          </div>
          <div class="finish-time" id="ui-fin-time">00.00s</div>
          <div class="cash-earned" id="ui-fin-cash">+₹0</div>
          <div class="new-best" id="ui-new-best" style="display:none">New Best Score</div>
          <div class="stats-grid">
            <div class="stat-box"><strong id="ui-stat-score">0</strong><span>Score</span></div>
            <div class="stat-box"><strong id="ui-stat-bottles">0</strong><span>🍾 Bottles</span></div>
            <div class="stat-box"><strong id="ui-stat-best">--</strong><span id="ui-stat-best-lbl">Best Time</span></div>
          </div>
          <div class="finish-actions">
            ${nextLvl ? `<button class="btn-primary btn-next" id="btn-next-lvl">PLAY ACT ${nextLvl} →</button>` : ''}
            <button class="btn-primary ${nextLvl ? 'btn-secondary' : ''}" id="btn-again">RIDE AGAIN</button>
            <button class="btn-primary btn-secondary btn-garage-sm" id="btn-fin-garage">🔧 GARAGE & MISSIONS</button>
          </div>
        </div>
      </div>

      <div class="overlay hidden garage-overlay" id="ui-story-modal">
        <div class="story-card">
          <div class="garage-head">
            <div>
              <div class="badge story-act-badge">${storyMeta.isEndless ? '∞ HIGHWAY MODE' : `${storyMeta.actTag} · RESCUE MEERA`}</div>
              <h3>${storyMeta.isEndless ? 'ENDLESS LOOP' : 'MISSION: SAVE MEERA'}</h3>
            </div>
            <button class="chip-btn" id="btn-close-story" aria-label="Close">✕</button>
          </div>
          <div class="story-beats">
            <div class="beat-box"><span>🚨</span><strong>1. KIDNAP</strong><small>Don Bhairava kidnapped Meera!</small></div>
            <div class="beat-box"><span>🧟</span><strong>2. CHASE</strong><small>Slide gates &amp; strike zombies!</small></div>
            <div class="beat-box"><span>💀</span><strong>3. BOSS K.O.</strong><small>Defeat ${storyMeta.bossName}!</small></div>
          </div>
          <div class="story-quote">${storyMeta.introLine}</div>
          <div class="story-controls-strip">
            <span><b>↑</b> Jump</span>
            <span><b>↓</b> Slide Gate</span>
            <span><b>⚔️</b> Strike Boss/Zombie</span>
            <span><b>⚡</b> Nitro</span>
          </div>
          <button class="btn-primary story-go-btn" id="btn-story-play">${storyMeta.isEndless ? 'START LOOP' : 'RIDE &amp; RESCUE!'}</button>
        </div>
      </div>

      <div class="overlay hidden garage-overlay" id="ui-garage-modal">
        <div class="garage-card">
          <div class="garage-head">
            <div>
              <div class="badge" style="margin-bottom:2px">Bike Workshop</div>
              <h3>GARAGE</h3>
            </div>
            <div class="garage-head-r">
              <span class="wallet-chip" id="ui-modal-cash">₹${progression.cash}</span>
              <button class="chip-btn" id="btn-close-garage" aria-label="Close">✕</button>
            </div>
          </div>
          <div class="upgrade-list" id="ui-upgrades-list"></div>
          <div class="missions-head">ACTIVE MISSIONS <span>AUTO-PAY</span></div>
          <div class="mission-list" id="ui-missions-list"></div>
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
    this.endlessBar = root.querySelector('#ui-endless-bar')!;
    this.heartsEl = root.querySelector('#ui-hearts')!;
    this.lapEl = root.querySelector('#ui-lap')!;
    this.distEl = root.querySelector('#ui-dist')!;
    this.bossWrap = root.querySelector('#ui-boss-wrap')!;
    this.bossNameEl = root.querySelector('#ui-boss-name')!;
    this.bossSubEl = root.querySelector('#ui-boss-sub')!;
    this.bossFillEl = root.querySelector('#ui-boss-fill')!;
    this.storyBanner = root.querySelector('#ui-story-line')!;
    this.storyModal = root.querySelector('#ui-story-modal')!;
    this.progressFill = root.querySelector('#ui-prog-fill')!;
    this.progressDot = root.querySelector('#ui-prog-dot')!;
    this.nitroFill = root.querySelector('#ui-nitro-fill')!;
    this.puMagnetPill = root.querySelector('#ui-pu-magnet')!;
    this.puMagnetVal = root.querySelector('#ui-pu-magnet-t')!;
    this.puShieldPill = root.querySelector('#ui-pu-shield')!;
    this.speedLines = root.querySelector('#ui-speed-lines')!;
    this.lightningFlash = root.querySelector('#ui-lightning')!;
    this.rainLens = root.querySelector('#ui-rain-lens')!;
    this.cpTicks = checkpointPositions.map((_, i) => root.querySelector(`#ui-cp-${i}`)!);
    this.speedGauge = root.querySelector('#ui-speed-wrap')!;
    this.speedVal = root.querySelector('#ui-speed')!;
    this.thumbControls = root.querySelector('#ui-thumb-controls')!;
    this.btnNitro = root.querySelector('#btn-nitro')!;
    this.btnStrike = root.querySelector('#btn-strike')!;
    this.toastEl = root.querySelector('#ui-toast')!;
    this.startOverlay = root.querySelector('#ui-start')!;
    this.finishOverlay = root.querySelector('#ui-finish')!;
    this.finishBadge = root.querySelector('#ui-fin-badge')!;
    this.finishHeading = root.querySelector('#ui-fin-heading')!;
    this.finishStarsEl = root.querySelector('#ui-fin-stars')!;
    this.finishCashEl = root.querySelector('#ui-fin-cash')!;
    this.startBest = root.querySelector('#ui-start-best')!;
    this.finishTime = root.querySelector('#ui-fin-time')!;
    this.newBest = root.querySelector('#ui-new-best')!;
    this.statBest = root.querySelector('#ui-stat-best')!;
    this.statBestLbl = root.querySelector('#ui-stat-best-lbl')!;
    this.statBottles = root.querySelector('#ui-stat-bottles')!;
    this.statScore = root.querySelector('#ui-stat-score')!;
    this.btnNextLvl = root.querySelector('#btn-next-lvl') as HTMLButtonElement | null;
    this.btnQuality = root.querySelector('#btn-quality')!;
    this.soundOnIcon = root.querySelector('#ic-on')!;
    this.soundOffIcon = root.querySelector('#ic-off')!;
    this.loadingEl = root.querySelector('#ui-loading')!;
    this.liveryBtns = Array.from(root.querySelectorAll('.livery-dot'));
    this.garageModal = root.querySelector('#ui-garage-modal')!;
    this.garageCashBadge = root.querySelector('#ui-garage-cash')!;
    this.garageModalCash = root.querySelector('#ui-modal-cash')!;
    this.garageUpgradesEl = root.querySelector('#ui-upgrades-list')!;
    this.garageMissionsEl = root.querySelector('#ui-missions-list')!;

    root.querySelector('#btn-play')!.addEventListener('click', cb.onPlay);
    root.querySelector('#btn-story-play')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.storyModal.classList.add('hidden');
      cb.onPlay();
    });
    root.querySelector('#btn-again')!.addEventListener('click', cb.onRestart);
    this.btnNextLvl?.addEventListener('click', cb.onNextLevel);
    root.querySelector('#btn-restart')!.addEventListener('click', cb.onRestart);
    root.querySelector('#btn-mute')!.addEventListener('click', cb.onToggleMute);
    this.btnQuality.addEventListener('click', cb.onToggleQuality);

    root.querySelector('#btn-horn')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onHorn(); });
    root.querySelector('#btn-slide')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onSlide(); });
    root.querySelector('#btn-jump')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onJump(); });
    this.btnStrike.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onStrike(); });
    this.btnNitro.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onNitro(); });

    const openGarage = (e: Event) => { e.stopPropagation(); this.renderGarage(); this.garageModal.classList.remove('hidden'); };
    root.querySelector('#btn-open-garage')!.addEventListener('click', openGarage);
    root.querySelector('#btn-fin-garage')!.addEventListener('click', openGarage);
    root.querySelector('#btn-close-garage')!.addEventListener('click', (e) => { e.stopPropagation(); this.garageModal.classList.add('hidden'); });

    root.querySelector('#btn-open-story')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.storyModal.classList.remove('hidden');
    });
    root.querySelector('#btn-close-story')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.storyModal.classList.add('hidden');
    });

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

    this.renderGarage();
    void this.root;
    void this.endlessBar;
  }

  public renderGarage(): void {
    const p = this.progression;
    this.garageCashBadge.textContent = `₹${p.cash.toLocaleString()}`;
    this.garageModalCash.textContent = `₹${p.cash.toLocaleString()}`;

    this.garageUpgradesEl.innerHTML = UPGRADE_META.map((u) => {
      const tier = p.upgrades[u.id];
      const cost = p.getUpgradeCost(u.id);
      const canBuy = cost !== null && p.cash >= cost;
      const pips = [0, 1, 2].map((i) => `<span class="pip ${i < tier ? 'on' : ''}"></span>`).join('');
      return `
        <div class="up-card">
          <div class="up-left">
            <span class="up-icon">${u.icon}</span>
            <div>
              <strong>${u.name}</strong>
              <small>${u.desc}</small>
              <div class="pip-row">${pips}</div>
            </div>
          </div>
          <button class="buy-btn ${cost === null ? 'max' : canBuy ? 'can' : ''}" data-up="${u.id}" ${!canBuy ? 'disabled' : ''}>
            ${cost === null ? 'MAX' : `₹${cost}`}
          </button>
        </div>
      `;
    }).join('');

    this.garageUpgradesEl.querySelectorAll('.buy-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = (btn as HTMLButtonElement).dataset.up as UpgradeId;
        if (this.onBuyUpgrade(id)) {
          this.renderGarage();
        }
      });
    });

    this.garageMissionsEl.innerHTML = p.missions.map((m) => {
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
      return `
        <div class="mis-row">
          <div class="mis-top"><span>${m.label}</span><b>+₹${m.reward}</b></div>
          <div class="mis-bar"><div class="mis-fill" style="width:${pct}%"></div></div>
          <small>${m.progress} / ${m.target}</small>
        </div>
      `;
    }).join('');
  }

  public syncCash(): void {
    const txt = `₹${this.progression.cash.toLocaleString()}`;
    this.garageCashBadge.textContent = txt;
    this.garageModalCash.textContent = txt;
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

  public setBest(bestVal: number, bestScore: number, isEndless = false): void {
    if (bestVal > 0 || bestScore > 0) {
      this.startBest.style.display = 'inline-block';
      const parts: string[] = [];
      if (bestScore > 0) parts.push(`BEST: ${bestScore.toLocaleString()} PTS`);
      if (bestVal > 0) parts.push(isEndless ? `${(bestVal / 1000).toFixed(2)} KM` : `${bestVal.toFixed(1)}s`);
      this.startBest.textContent = parts.join(' · ');
    }
  }

  public setBiome(label: string, timeLabel: string): void {
    const next = `${label} • ${timeLabel}`;
    if (this.biomeEl.textContent !== next) {
      this.biomeEl.textContent = next;
    }
  }

  public setEndlessStats(hearts: number, lap: number, distKm: number): void {
    const h = Math.max(0, Math.min(3, hearts));
    this.heartsEl.textContent = '❤️'.repeat(h) + '🖤'.repeat(3 - h);
    this.lapEl.textContent = `LAP ${lap}`;
    this.distEl.textContent = `${distKm.toFixed(2)} KM`;
    this.timerEl.textContent = distKm.toFixed(1);
  }

  public setBossStatus(visible: boolean, name = '', hpPct = 100, weakSpot = false): void {
    this.bossWrap.style.display = visible ? 'block' : 'none';
    if (visible) {
      this.bossNameEl.textContent = name;
      this.bossFillEl.style.width = `${Math.max(0, Math.min(100, hpPct))}%`;
      this.bossWrap.classList.toggle('weak-spot', weakSpot);
      this.bossSubEl.textContent = weakSpot ? 'STRIKE NOW!' : 'BOSS';
    } else {
      this.bossWrap.classList.remove('weak-spot');
    }
  }

  public showStoryModal(visible: boolean): void {
    this.storyModal.classList.toggle('hidden', !visible);
  }

  public setStrikeReady(ready: boolean): void {
    this.btnStrike.classList.toggle('cooling', !ready);
  }

  public showStoryLine(text: string, duration = 2.9): void {
    this.storyBanner.textContent = text;
    this.storyBanner.classList.add('show');
    this.storyTimer = duration;
  }

  public setRainOverlay(rainfall01: number): void {
    this.rainLens.style.opacity = String(Math.max(0, Math.min(0.62, rainfall01 * 0.58)));
  }

  public setPowerUps(magnetTimer: number, shieldActive: boolean): void {
    if (magnetTimer > 0.05) {
      this.puMagnetPill.style.display = 'inline-flex';
      this.puMagnetVal.textContent = `${magnetTimer.toFixed(1)}s`;
    } else {
      this.puMagnetPill.style.display = 'none';
    }
    this.puShieldPill.style.display = shieldActive ? 'inline-flex' : 'none';
  }

  public setLightning(intensity01: number): void {
    this.lightningFlash.style.opacity = String(Math.max(0, Math.min(0.65, intensity01)));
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

  public showToast(msg: string, kind: 'boost' | 'checkpoint' | 'crash' | 'bonus' | 'water' | 'biome' | 'boss', duration = 1.0): void {
    this.toastEl.textContent = msg;
    this.toastEl.className = `toast show ${kind}`;
    this.toastTimer = duration;
  }

  public tickToast(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.className = 'toast';
    }
    if (this.storyTimer > 0) {
      this.storyTimer -= dt;
      if (this.storyTimer <= 0) this.storyBanner.classList.remove('show');
    }
  }

  public setMode(mode: 'title' | 'playing' | 'crashed' | 'finished'): void {
    this.startOverlay.classList.toggle('hidden', mode !== 'title');
    this.finishOverlay.classList.toggle('hidden', mode !== 'finished');
    if (mode === 'playing') this.garageModal.classList.add('hidden');
    this.thumbControls.classList.toggle('visible', mode === 'playing' || mode === 'crashed');
    this.speedGauge.classList.toggle('visible', mode === 'playing' || mode === 'crashed');
    if (mode !== 'playing') {
      this.speedLines.classList.remove('active');
      this.bossWrap.style.display = 'none';
    }
  }

  public resetProgress(isEndless = false): void {
    this.timerEl.textContent = isEndless ? '0.0' : '00.0';
    this.bottleEl.textContent = '0';
    this.scoreEl.textContent = '0';
    this.comboEl.textContent = '×1';
    this.comboEl.classList.remove('hot');
    this.progressFill.style.width = '0%';
    this.progressDot.style.left = '0%';
    this.nitroFill.style.width = '0%';
    this.btnNitro.classList.remove('ready');
    this.speedLines.classList.remove('active');
    this.lightningFlash.style.opacity = '0';
    this.storyBanner.classList.remove('show');
    this.bossWrap.style.display = 'none';
    this.setPowerUps(0, false);
    this.cpTicks.forEach((el) => el.classList.remove('reached'));
  }

  public markCheckpoint(idx: number): void {
    this.cpTicks[idx]?.classList.add('reached');
  }

  public updateStats(timerOrKm: number, progressPct: number, speedMps: number, boosting: boolean, nitroPct = 0, isEndless = false): void {
    this.timerEl.textContent = isEndless ? timerOrKm.toFixed(1) : timerOrKm.toFixed(1).padStart(4, '0');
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

  public showFinish(
    timeOrDist: number, bestTimeOrDist: number, score: number, bestScore: number,
    isNewBest: boolean, bottles: number, stars: number, cashEarned: number,
    isEndless = false, lap = 1, bossKO = false
  ): void {
    this.finishBadge.textContent = isEndless ? `Endless · Lap ${lap}` : bossKO ? 'Villain Defeated!' : 'Story Act Complete';
    if (isEndless) {
      this.finishHeading.textContent = 'HIGHWAY LEGEND';
      this.finishTime.textContent = `${(timeOrDist / 1000).toFixed(2)} KM`;
      this.statBest.textContent = `${(bestTimeOrDist / 1000).toFixed(2)} KM`;
      this.statBestLbl.textContent = 'Best Dist';
    } else {
      this.finishTime.textContent = `${timeOrDist.toFixed(2)}s`;
      this.statBest.textContent = `${bestTimeOrDist.toFixed(1)}s`;
      this.statBestLbl.textContent = 'Best Time';
      const starSpans = this.finishStarsEl.querySelectorAll('.star');
      starSpans.forEach((s, i) => s.classList.toggle('lit', i < stars));
    }
    this.finishCashEl.textContent = `+₹${Math.floor(cashEarned).toLocaleString()} Earned`;
    this.statScore.textContent = Math.floor(score).toLocaleString();
    this.statBottles.textContent = String(bottles);
    this.newBest.style.display = isNewBest ? 'inline-block' : 'none';
    this.setBest(bestTimeOrDist, bestScore, isEndless);
    this.syncCash();
    this.setMode('finished');
  }
}
