import type { QualityMode } from '../engine/Renderer';
import type { BikeLiveryId } from '../entities/Player';
import { HERO_DEFS, VEHICLE_DEFS, type HeroId, type VehicleId } from '../entities/Roster';
import type { BiomeId, LevelId } from '../levels/journey-world';
import type { Progression, UpgradeId } from '../engine/Progression';
import type { SteerMode } from '../engine/InputManager';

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
  onHome: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleQuality: () => void;
  onToggleSteerMode: () => void;
  onSelectLivery: (id: BikeLiveryId) => void;
  onSelectLevel: (id: LevelId) => void;
  onBuyUpgrade: (id: UpgradeId) => boolean;
  onSelectVehicle: (id: VehicleId) => void;
  onSelectHero: (id: HeroId) => void;
  onGarageToggle: (open: boolean) => void;
  onHorn: () => void;
  onJump: () => void;
  onSlide: () => void;
  onStrike: () => void;
  onSuper: () => void;
  onNitro: () => void;
}

export interface StoryBriefingMeta {
  actTag: string;
  bossName: string;
  storyBeats: [string, string, string];
  introLine: string;
  isEndless: boolean;
}

export interface ProgressMarker {
  biome: BiomeId;
  s: number;
}

const UPGRADE_META: { id: UpgradeId; icon: string; name: string; desc: string }[] = [
  { id: 'engine', icon: '🏍️', name: 'ENGINE', desc: '+0.9 m/s Top & Boost Speed' },
  { id: 'magnet', icon: '🧲', name: 'MAGNET', desc: '+2s Coin & Bottle Pull' },
  { id: 'nitro', icon: '⚡', name: 'NITRO', desc: '+Start Charge & Faster Fill' },
  { id: 'armor', icon: '🛡️', name: 'ARMOR', desc: '+Combo Grace & +1 Loop Heart' }
];

type GarageTab = 'vehicles' | 'heroes' | 'upgrades';

export class HUD {
  private readonly coinsEl: HTMLElement;
  private readonly bottleEl: HTMLElement;
  private readonly scoreEl: HTMLElement;
  private readonly rankEl: HTMLElement;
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
  private readonly pauseModal: HTMLElement;
  private readonly steerToggleBtn: HTMLButtonElement;
  private readonly progressFill: HTMLElement;
  private readonly progressDot: HTMLElement;
  private readonly nitroFill: HTMLElement;
  private readonly puMagnetPill: HTMLElement;
  private readonly puMagnetVal: HTMLElement;
  private readonly puShieldPill: HTMLElement;
  private readonly puFeverPill: HTMLElement;
  private readonly puFeverVal: HTMLElement;
  private readonly speedLines: HTMLElement;
  private readonly lightningFlash: HTMLElement;
  private readonly rainLens: HTMLElement;
  private readonly cpTicks: HTMLElement[];
  private readonly speedGauge: HTMLElement;
  private readonly speedVal: HTMLElement;
  private readonly thumbControls: HTMLElement;
  private readonly btnNitro: HTMLButtonElement;
  private readonly btnStrike: HTMLButtonElement;
  private readonly btnSuper: HTMLButtonElement;
  private readonly strikePips: HTMLElement[];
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
  private readonly btnQuality: HTMLButtonElement;
  private readonly soundOnIcon: SVGElement;
  private readonly soundOffIcon: SVGElement;
  private readonly loadingEl: HTMLElement;
  private readonly garageModal: HTMLElement;
  private readonly garageCashBadge: HTMLElement;
  private readonly garageModalCash: HTMLElement;
  private readonly garageBodyEl: HTMLElement;
  private readonly garageTabBtns: HTMLButtonElement[];
  private readonly progression: Progression;
  private readonly cb: HUDCallbacks;
  private activeLivery: BikeLiveryId;
  private activeTab: GarageTab = 'vehicles';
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
    initialQuality: QualityMode,
    initialLivery: BikeLiveryId,
    initialLevel: LevelId,
    initialSteerMode: SteerMode,
    cb: HUDCallbacks
  ) {
    this.progression = progression;
    this.cb = cb;
    this.activeLivery = initialLivery;

    const starsChip = (lvl: LevelId) => {
      if (lvl === 7) return '';
      const st = bestStarsByLevel[lvl] || 0;
      return st > 0 ? `<span class="lvl-stars">${'★'.repeat(st)}</span>` : '';
    };
    const nextLvl: LevelId | null = initialLevel < 6 ? ((initialLevel + 1) as LevelId) : null;
    const finishTitle = initialLevel === 6 ? 'MEERA RESCUED!' : initialLevel === 7 ? 'LOOP OVER' : `ACT ${initialLevel} CLEAR!`;
    const lvlPills: Array<{ id: LevelId; label: string; endless?: boolean }> = [
      { id: 1, label: 'ACT 1' },
      { id: 2, label: 'ACT 2' },
      { id: 3, label: 'ACT 3' },
      { id: 4, label: 'ACT 4' },
      { id: 5, label: 'ACT 5' },
      { id: 6, label: 'ACT 6' },
      { id: 7, label: '∞ LOOP', endless: true }
    ];

    root.innerHTML = `
      <div class="speed-lines" id="ui-speed-lines"></div>
      <div class="lightning-flash" id="ui-lightning"></div>
      <div class="rain-lens" id="ui-rain-lens">
        <span class="drop d1"></span><span class="drop d2"></span><span class="drop d3"></span>
        <span class="drop d4"></span><span class="drop d5"></span><span class="drop d6"></span>
      </div>

      <div class="hud-top">
        <div class="hud-row">
          <div class="hud-left">
            <div class="glass-pill coin-pill"><span>🪙</span><span id="ui-coins">0</span></div>
            <div class="glass-pill bottle-pill"><span>🍾</span><span id="ui-bottles">0</span></div>
            <div class="glass-pill score-pill"><span id="ui-score">0</span><em id="ui-rank" class="rank-tag r-d">D</em></div>
          </div>
          <div class="hud-actions">
            <button class="chip-btn" id="btn-quality" title="Graphics Quality">${initialQuality.toUpperCase()}</button>
            <button class="chip-btn" id="btn-mute" title="Toggle Sound" aria-label="Toggle Sound">
              <svg id="ic-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              <svg id="ic-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" style="display:none"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
            </button>
            <button class="chip-btn" id="btn-pause" title="Pause" aria-label="Pause">
              <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>
            </button>
          </div>
        </div>
        <div class="progress-wrap">
          <div class="progress-fill" id="ui-prog-fill"></div>
          ${checkpointPositions
            .map((cpS, i) => `<div class="cp-tick" id="ui-cp-${i}" style="left:${((cpS / trackLength) * 100).toFixed(2)}%"></div>`)
            .join('')}
          ${biomeMarkers
            .map((m) => `<span class="biome-marker" style="left:${Math.min(96, Math.max(4, (m.s / trackLength) * 100 + 4)).toFixed(2)}%">${BIOME_ICONS[m.biome]}</span>`)
            .join('')}
          <div class="progress-dot" id="ui-prog-dot"></div>
        </div>
        <div class="sub-bar">
          <span class="biome-pill" id="ui-biome">DELHI • MORNING</span>
          <div class="powerup-row">
            <span class="pu-pill fever" id="ui-pu-fever" style="display:none">2× <b id="ui-pu-fever-t">8s</b></span>
            <span class="pu-pill magnet" id="ui-pu-magnet" style="display:none">🧲 <b id="ui-pu-magnet-t">7s</b></span>
            <span class="pu-pill shield" id="ui-pu-shield" style="display:none">🛡️</span>
          </div>
          <div class="nitro-track"><div class="nitro-fill" id="ui-nitro-fill"></div></div>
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
          <button class="action-btn super-btn" id="btn-super" aria-label="Super">🔥<small id="ui-super-pct">0%</small></button>
          <div class="strike-wrap">
            <div class="combo-pips" id="ui-strike-pips"><i></i><i></i><i></i></div>
            <button class="action-btn strike-btn" id="btn-strike" aria-label="Strike">⚔️</button>
          </div>
          <button class="action-btn nitro-btn" id="btn-nitro" aria-label="Nitro">⚡</button>
          <div class="speed-gauge" id="ui-speed-wrap"><strong id="ui-speed">0</strong><span>km/h</span></div>
        </div>
      </div>

      <div class="overlay" id="ui-start">
        <div class="title-block">
          <div class="badge">${badgeLabel}</div>
          <h1 class="title">${titleHtml}</h1>
          <p class="subtitle">${subtitle}</p>
        </div>
        <div class="cta-stack">
          <div class="level-strip" aria-label="Select Level">
            ${lvlPills.map((p) => `<button class="lvl-pill ${p.endless ? 'endless' : ''} ${initialLevel === p.id ? 'active' : ''}" data-level="${p.id}">${p.label}${starsChip(p.id)}</button>`).join('')}
          </div>
          <div class="style-row">
            <button class="story-pill" id="btn-open-story">📖 STORY</button>
            <button class="garage-pill" id="btn-open-garage">🛠️ GARAGE <b id="ui-garage-cash">₹${progression.cash.toLocaleString()}</b></button>
          </div>
          <div class="swipe-hint">
            <span>↑ Jump · ↓ Slide · ⚔️ 3-Hit Combo · 🔥 Super</span>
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
          <div class="new-best" id="ui-new-best" style="display:none">New Best!</div>
          <div class="stats-grid">
            <div class="stat-box"><strong id="ui-stat-score">0</strong><span>Score</span></div>
            <div class="stat-box"><strong id="ui-stat-bottles">0</strong><span>Pickups</span></div>
            <div class="stat-box"><strong id="ui-stat-best">--</strong><span id="ui-stat-best-lbl">Best</span></div>
          </div>
          <div class="finish-actions">
            ${nextLvl ? `<button class="btn-primary btn-next" id="btn-next-lvl">PLAY ACT ${nextLvl} →</button>` : ''}
            <button class="btn-primary ${nextLvl ? 'btn-secondary' : ''}" id="btn-again">RIDE AGAIN</button>
            <button class="btn-primary btn-secondary btn-garage-sm" id="btn-fin-garage">🛠️ GARAGE &amp; HEROES</button>
          </div>
        </div>
      </div>

      <div class="overlay hidden garage-overlay" id="ui-story-modal">
        <div class="story-card">
          <div class="garage-head">
            <div>
              <div class="badge story-act-badge">${storyMeta.actTag} · HERO MISSION</div>
              <h3>${storyMeta.isEndless ? 'ENDLESS BHARAT' : `VS ${storyMeta.bossName}`}</h3>
            </div>
            <button class="chip-btn" id="btn-close-story" aria-label="Close">✕</button>
          </div>
          <div class="story-beats">
            <div class="beat-box"><span>🚨</span><strong>1. THREAT</strong><small>${storyMeta.storyBeats[0]}</small></div>
            <div class="beat-box"><span>⚔️</span><strong>2. FIGHT</strong><small>${storyMeta.storyBeats[1]}</small></div>
            <div class="beat-box"><span>💀</span><strong>3. BOSS</strong><small>${storyMeta.storyBeats[2]}</small></div>
          </div>
          <div class="story-quote">${storyMeta.introLine}</div>
          <div class="story-controls-strip">
            <span><b>↑</b> Jump</span><span><b>↓</b> Slide</span><span><b>⚔️</b> 3-Hit</span><span><b>🔥</b> Super</span>
          </div>
          <button class="btn-primary story-go-btn" id="btn-story-play">${storyMeta.isEndless ? 'START LOOP' : 'RIDE &amp; FIGHT!'}</button>
        </div>
      </div>

      <div class="overlay hidden garage-overlay" id="ui-pause-modal">
        <div class="pause-card">
          <h3>PAUSED</h3>
          <div class="pause-actions">
            <button class="btn-primary" id="btn-resume">RESUME</button>
            <button class="btn-primary btn-secondary" id="btn-steer-toggle">STEER: ${initialSteerMode.toUpperCase()}</button>
            <button class="btn-primary btn-secondary" id="btn-pause-garage">🛠️ GARAGE</button>
            <button class="btn-primary btn-secondary" id="btn-pause-restart">↻ RESTART</button>
            <button class="btn-primary btn-secondary" id="btn-pause-home">🏠 HOME</button>
          </div>
        </div>
      </div>

      <div class="garage-drawer hidden" id="ui-garage-modal">
        <div class="garage-card drawer-card">
          <div class="garage-head">
            <div class="garage-tabs">
              <button class="g-tab active" data-tab="vehicles">VEHICLES</button>
              <button class="g-tab" data-tab="heroes">HEROES</button>
              <button class="g-tab" data-tab="upgrades">UPGRADES</button>
            </div>
            <div class="garage-head-r">
              <span class="wallet-chip" id="ui-modal-cash">₹${progression.cash.toLocaleString()}</span>
              <button class="chip-btn" id="btn-close-garage" aria-label="Close">✕</button>
            </div>
          </div>
          <div class="garage-body" id="ui-garage-body"></div>
        </div>
      </div>

      <div class="loading-screen" id="ui-loading">
        <div class="spinner"></div>
        <div>Loading Heroes World…</div>
      </div>
    `;

    this.coinsEl = root.querySelector('#ui-coins')!;
    this.bottleEl = root.querySelector('#ui-bottles')!;
    this.scoreEl = root.querySelector('#ui-score')!;
    this.rankEl = root.querySelector('#ui-rank')!;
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
    this.pauseModal = root.querySelector('#ui-pause-modal')!;
    this.steerToggleBtn = root.querySelector('#btn-steer-toggle')!;
    this.progressFill = root.querySelector('#ui-prog-fill')!;
    this.progressDot = root.querySelector('#ui-prog-dot')!;
    this.nitroFill = root.querySelector('#ui-nitro-fill')!;
    this.puMagnetPill = root.querySelector('#ui-pu-magnet')!;
    this.puMagnetVal = root.querySelector('#ui-pu-magnet-t')!;
    this.puShieldPill = root.querySelector('#ui-pu-shield')!;
    this.puFeverPill = root.querySelector('#ui-pu-fever')!;
    this.puFeverVal = root.querySelector('#ui-pu-fever-t')!;
    this.speedLines = root.querySelector('#ui-speed-lines')!;
    this.lightningFlash = root.querySelector('#ui-lightning')!;
    this.rainLens = root.querySelector('#ui-rain-lens')!;
    this.cpTicks = checkpointPositions.map((_, i) => root.querySelector(`#ui-cp-${i}`)!);
    this.speedGauge = root.querySelector('#ui-speed-wrap')!;
    this.speedVal = root.querySelector('#ui-speed')!;
    this.thumbControls = root.querySelector('#ui-thumb-controls')!;
    this.btnNitro = root.querySelector('#btn-nitro')!;
    this.btnStrike = root.querySelector('#btn-strike')!;
    this.btnSuper = root.querySelector('#btn-super')!;
    this.strikePips = Array.from(root.querySelectorAll('#ui-strike-pips i'));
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
    this.btnQuality = root.querySelector('#btn-quality')!;
    this.soundOnIcon = root.querySelector('#ic-on')!;
    this.soundOffIcon = root.querySelector('#ic-off')!;
    this.loadingEl = root.querySelector('#ui-loading')!;
    this.garageModal = root.querySelector('#ui-garage-modal')!;
    this.garageCashBadge = root.querySelector('#ui-garage-cash')!;
    this.garageModalCash = root.querySelector('#ui-modal-cash')!;
    this.garageBodyEl = root.querySelector('#ui-garage-body')!;
    this.garageTabBtns = Array.from(root.querySelectorAll('.g-tab'));

    root.querySelector('#btn-play')!.addEventListener('click', cb.onPlay);
    root.querySelector('#btn-story-play')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.storyModal.classList.add('hidden');
      cb.onPlay();
    });
    root.querySelector('#btn-again')!.addEventListener('click', cb.onRestart);
    root.querySelector('#btn-next-lvl')?.addEventListener('click', cb.onNextLevel);
    root.querySelector('#btn-pause')!.addEventListener('click', (e) => { e.stopPropagation(); cb.onTogglePause(); });
    root.querySelector('#btn-resume')!.addEventListener('click', (e) => { e.stopPropagation(); cb.onTogglePause(); });
    this.steerToggleBtn.addEventListener('click', (e) => { e.stopPropagation(); cb.onToggleSteerMode(); });
    root.querySelector('#btn-pause-restart')!.addEventListener('click', (e) => { e.stopPropagation(); this.showPauseModal(false); cb.onRestart(); });
    root.querySelector('#btn-pause-home')!.addEventListener('click', (e) => { e.stopPropagation(); this.showPauseModal(false); cb.onHome(); });
    root.querySelector('#btn-mute')!.addEventListener('click', cb.onToggleMute);
    this.btnQuality.addEventListener('click', cb.onToggleQuality);

    root.querySelector('#btn-horn')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onHorn(); });
    root.querySelector('#btn-slide')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onSlide(); });
    root.querySelector('#btn-jump')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onJump(); });
    this.btnStrike.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onStrike(); });
    this.btnSuper.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onSuper(); });
    this.btnNitro.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onNitro(); });

    const openGarage = (e: Event) => {
      e.stopPropagation();
      this.showPauseModal(false);
      this.setGarageOpen(true);
    };
    root.querySelector('#btn-open-garage')!.addEventListener('click', openGarage);
    root.querySelector('#btn-fin-garage')!.addEventListener('click', openGarage);
    root.querySelector('#btn-pause-garage')!.addEventListener('click', openGarage);
    root.querySelector('#btn-close-garage')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setGarageOpen(false);
    });

    root.querySelector('#btn-open-story')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.storyModal.classList.remove('hidden');
    });
    root.querySelector('#btn-close-story')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.storyModal.classList.add('hidden');
    });

    this.garageTabBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.activeTab = btn.dataset.tab as GarageTab;
        this.garageTabBtns.forEach((b) => b.classList.toggle('active', b === btn));
        this.renderGarage();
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
    void this.endlessBar;
  }

  public isAnyModalOpen(): boolean {
    return (
      !this.garageModal.classList.contains('hidden') ||
      !this.storyModal.classList.contains('hidden') ||
      !this.pauseModal.classList.contains('hidden')
    );
  }

  public closeTopModal(): boolean {
    if (!this.garageModal.classList.contains('hidden')) {
      this.setGarageOpen(false);
      return true;
    }
    if (!this.storyModal.classList.contains('hidden')) {
      this.storyModal.classList.add('hidden');
      return true;
    }
    if (!this.pauseModal.classList.contains('hidden')) {
      this.cb.onTogglePause();
      return true;
    }
    return false;
  }

  public setGarageOpen(open: boolean): void {
    this.garageModal.classList.toggle('hidden', !open);
    this.startOverlay.classList.toggle('garage-hidden', open);
    if (open) this.renderGarage();
    this.cb.onGarageToggle(open);
  }

  public showPauseModal(open: boolean): void {
    this.pauseModal.classList.toggle('hidden', !open);
  }

  public setSteerMode(mode: SteerMode): void {
    this.steerToggleBtn.textContent = `STEER: ${mode.toUpperCase()}`;
  }

  public renderGarage(): void {
    const p = this.progression;
    this.garageCashBadge.textContent = `₹${p.cash.toLocaleString()}`;
    this.garageModalCash.textContent = `₹${p.cash.toLocaleString()}`;

    if (this.activeTab === 'vehicles') {
      const liveries = p.selectedVehicle === 'sport_bike'
        ? `<div class="livery-inline">
            <span>Bike Paint:</span>
            ${(['blue', 'saffron', 'emerald'] as BikeLiveryId[])
              .map((l) => `<button class="livery-dot ${l} ${this.activeLivery === l ? 'active' : ''}" data-liv="${l}"></button>`)
              .join('')}
          </div>`
        : '';
      this.garageBodyEl.innerHTML = `${liveries}<div class="roster-grid">${VEHICLE_DEFS.map((v) => {
        const unlocked = p.isVehicleUnlocked(v.id);
        const equipped = p.selectedVehicle === v.id;
        const canBuy = !unlocked && p.cash >= v.price;
        return `
          <div class="roster-card ${equipped ? 'equipped' : ''}">
            <div class="rc-top"><span class="rc-emoji">${v.emoji}</span><div><strong>${v.name}</strong><small>${v.tag}</small></div></div>
            <div class="stat-bars">
              <div><span>SPD</span><i><b style="width:${v.stats.speed * 10}%"></b></i></div>
              <div><span>HND</span><i><b style="width:${v.stats.handling * 10}%"></b></i></div>
              <div><span>JMP</span><i><b style="width:${v.stats.jump * 10}%"></b></i></div>
              <div><span>ARM</span><i><b style="width:${v.stats.armor * 10}%"></b></i></div>
            </div>
            <button class="buy-btn ${equipped ? 'max' : unlocked || canBuy ? 'can' : ''}" data-veh="${v.id}" ${!unlocked && !canBuy ? 'disabled' : ''}>
              ${equipped ? 'ACTIVE' : unlocked ? 'EQUIP' : `₹${v.price}`}
            </button>
          </div>
        `;
      }).join('')}</div>`;
      this.garageBodyEl.querySelectorAll('[data-liv]').forEach((el) => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.activeLivery = (el as HTMLButtonElement).dataset.liv as BikeLiveryId;
          this.cb.onSelectLivery(this.activeLivery);
          this.renderGarage();
        });
      });
      this.garageBodyEl.querySelectorAll('[data-veh]').forEach((el) => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.cb.onSelectVehicle((el as HTMLButtonElement).dataset.veh as VehicleId);
          this.renderGarage();
        });
      });
      return;
    }

    if (this.activeTab === 'heroes') {
      this.garageBodyEl.innerHTML = `<div class="roster-grid">${HERO_DEFS.map((h) => {
        const unlocked = p.isHeroUnlocked(h.id);
        const equipped = p.selectedHero === h.id;
        const canBuy = !unlocked && p.cash >= h.price;
        return `
          <div class="roster-card ${equipped ? 'equipped' : ''}">
            <div class="rc-top"><span class="rc-emoji">${h.emoji}</span><div><strong>${h.name}</strong><small>${h.archetype}</small></div></div>
            <div class="hero-perk">${h.perkLabel}</div>
            <div class="hero-super">🔥 ${h.superName}</div>
            <button class="buy-btn ${equipped ? 'max' : unlocked || canBuy ? 'can' : ''}" data-hero="${h.id}" ${!unlocked && !canBuy ? 'disabled' : ''}>
              ${equipped ? 'ACTIVE' : unlocked ? 'EQUIP' : `₹${h.price}`}
            </button>
          </div>
        `;
      }).join('')}</div>`;
      this.garageBodyEl.querySelectorAll('[data-hero]').forEach((el) => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.cb.onSelectHero((el as HTMLButtonElement).dataset.hero as HeroId);
          this.renderGarage();
        });
      });
      return;
    }

    this.garageBodyEl.innerHTML = `
      <div class="upgrade-list">
        ${UPGRADE_META.map((u) => {
          const tier = p.upgrades[u.id];
          const cost = p.getUpgradeCost(u.id);
          const canBuy = cost !== null && p.cash >= cost;
          const pips = [0, 1, 2, 3].map((i) => `<span class="pip ${i < tier ? 'on' : ''}"></span>`).join('');
          return `
            <div class="up-card">
              <div class="up-left">
                <span class="up-icon">${u.icon}</span>
                <div><strong>${u.name}</strong><small>${u.desc}</small><div class="pip-row">${pips}</div></div>
              </div>
              <button class="buy-btn ${cost === null ? 'max' : canBuy ? 'can' : ''}" data-up="${u.id}" ${!canBuy ? 'disabled' : ''}>
                ${cost === null ? 'MAX' : `₹${cost}`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
      <div class="missions-head">ACTIVE MISSIONS <span>AUTO-PAY</span></div>
      <div class="mission-list">
        ${p.missions.map((m) => {
          const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
          return `
            <div class="mis-row">
              <div class="mis-top"><span>${m.label}</span><b>+₹${m.reward}</b></div>
              <div class="mis-bar"><div class="mis-fill" style="width:${pct}%"></div></div>
              <small>${m.progress} / ${m.target}</small>
            </div>
          `;
        }).join('')}
      </div>
    `;
    this.garageBodyEl.querySelectorAll('[data-up]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.cb.onBuyUpgrade((btn as HTMLButtonElement).dataset.up as UpgradeId)) this.renderGarage();
      });
    });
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

  public setQuality(mode: QualityMode): void {
    this.btnQuality.textContent = mode.toUpperCase();
    this.btnQuality.classList.toggle('ultra', mode === 'ultra' || mode === 'auto');
  }

  public setBest(bestVal: number, bestScore: number, isEndless = false): void {
    if (bestVal > 0 || bestScore > 0) {
      this.startBest.style.display = 'inline-block';
      const parts: string[] = [];
      if (bestScore > 0) parts.push(`BEST: ${bestScore.toLocaleString()} PTS`);
      if (bestVal > 0) parts.push(isEndless ? `${(bestVal / 1000).toFixed(2)} KM` : `${bestVal.toFixed(1)}s`);
      this.startBest.textContent = parts.join(' · ');
    } else {
      this.startBest.style.display = 'none';
    }
  }

  public setBiome(label: string, timeLabel: string): void {
    const next = `${label} • ${timeLabel}`;
    if (this.biomeEl.textContent !== next) this.biomeEl.textContent = next;
  }

  public setEndlessStats(hearts: number, maxHearts: number, lap: number, distKm: number): void {
    const h = Math.max(0, Math.min(maxHearts, hearts));
    this.heartsEl.textContent = '❤️'.repeat(h) + '🖤'.repeat(maxHearts - h);
    this.lapEl.textContent = `LAP ${lap}`;
    this.distEl.textContent = `${distKm.toFixed(2)} KM`;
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

  public setStrikeState(ready: boolean, comboStep: number): void {
    this.btnStrike.classList.toggle('cooling', !ready);
    this.strikePips.forEach((pip, i) => pip.classList.toggle('on', i < comboStep));
  }

  public setSuperPct(pct: number): void {
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    const lbl = this.btnSuper.querySelector('#ui-super-pct');
    if (lbl) lbl.textContent = p >= 100 ? 'GO!' : `${p}%`;
    this.btnSuper.classList.toggle('ready', p >= 100);
  }

  public showStoryLine(text: string, duration = 2.9): void {
    this.storyBanner.textContent = text;
    this.storyBanner.classList.add('show');
    this.storyTimer = duration;
  }

  public setRainOverlay(rainfall01: number): void {
    this.rainLens.style.opacity = String(Math.max(0, Math.min(0.62, rainfall01 * 0.58)));
  }

  public setPowerUps(magnetTimer: number, shieldActive: boolean, feverTimer = 0): void {
    if (magnetTimer > 0.05) {
      this.puMagnetPill.style.display = 'inline-flex';
      this.puMagnetVal.textContent = `${magnetTimer.toFixed(0)}s`;
    } else this.puMagnetPill.style.display = 'none';
    if (feverTimer > 0.05) {
      this.puFeverPill.style.display = 'inline-flex';
      this.puFeverVal.textContent = `${feverTimer.toFixed(0)}s`;
    } else this.puFeverPill.style.display = 'none';
    this.puShieldPill.style.display = shieldActive ? 'inline-flex' : 'none';
  }

  public setLightning(intensity01: number): void {
    this.lightningFlash.style.opacity = String(Math.max(0, Math.min(0.65, intensity01)));
  }

  public setPickups(coins: number, bottles: number): void {
    this.coinsEl.textContent = String(coins);
    this.bottleEl.textContent = String(bottles);
  }

  public setScoreRank(score: number, rank: 'D' | 'C' | 'B' | 'A' | 'S'): void {
    this.scoreEl.textContent = Math.floor(score).toLocaleString();
    this.rankEl.textContent = rank;
    this.rankEl.className = `rank-tag r-${rank.toLowerCase()}`;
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
    if (mode === 'playing') {
      this.garageModal.classList.add('hidden');
      this.pauseModal.classList.add('hidden');
    }
    this.thumbControls.classList.toggle('visible', mode === 'playing' || mode === 'crashed');
    this.speedGauge.classList.toggle('visible', mode === 'playing' || mode === 'crashed');
    if (mode !== 'playing') {
      this.speedLines.classList.remove('active');
      this.bossWrap.style.display = 'none';
    }
  }

  public resetProgress(): void {
    this.coinsEl.textContent = '0';
    this.bottleEl.textContent = '0';
    this.scoreEl.textContent = '0';
    this.rankEl.textContent = 'D';
    this.rankEl.className = 'rank-tag r-d';
    this.progressFill.style.width = '0%';
    this.progressDot.style.left = '0%';
    this.nitroFill.style.width = '0%';
    this.btnNitro.classList.remove('ready');
    this.setSuperPct(0);
    this.setStrikeState(true, 0);
    this.speedLines.classList.remove('active');
    this.lightningFlash.style.opacity = '0';
    this.storyBanner.classList.remove('show');
    this.bossWrap.style.display = 'none';
    this.setPowerUps(0, false, 0);
    this.cpTicks.forEach((el) => el.classList.remove('reached'));
  }

  public markCheckpoint(idx: number): void {
    this.cpTicks[idx]?.classList.add('reached');
  }

  public updateStats(progressPct: number, speedMps: number, boosting: boolean, nitroPct = 0): void {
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
    timeOrDist: number, bestTimeOrDist: number, score: number, _bestScore: number,
    isNewBest: boolean, pickups: number, stars: number, cashEarned: number,
    isEndless = false, lap = 1, bossKO = false
  ): void {
    this.finishBadge.textContent = isEndless ? `Endless · Lap ${lap}` : bossKO ? 'Villain Defeated!' : 'Act Complete';
    if (isEndless) {
      this.finishHeading.textContent = 'HIGHWAY LEGEND';
      this.finishTime.textContent = `${(timeOrDist / 1000).toFixed(2)} KM`;
      this.statBest.textContent = `${(bestTimeOrDist / 1000).toFixed(2)} KM`;
      this.statBestLbl.textContent = 'Best Dist';
    } else {
      this.finishTime.textContent = `${timeOrDist.toFixed(2)}s`;
      this.statBest.textContent = `${bestTimeOrDist.toFixed(1)}s`;
      this.statBestLbl.textContent = 'Best Time';
      this.finishStarsEl.querySelectorAll('.star').forEach((s, i) => s.classList.toggle('lit', i < stars));
    }
    this.finishCashEl.textContent = `+₹${Math.floor(cashEarned).toLocaleString()} Earned`;
    this.statScore.textContent = Math.floor(score).toLocaleString();
    this.statBottles.textContent = String(pickups);
    this.newBest.style.display = isNewBest ? 'inline-block' : 'none';
    this.syncCash();
    this.setMode('finished');
  }
}
