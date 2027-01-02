import type { QualityMode } from '../engine/Renderer';
import type { BikeLiveryId } from '../entities/Player';
import { HERO_DEFS, VEHICLE_DEFS, type HeroId, type VehicleId } from '../entities/Roster';
import { LEVEL_METAS, type BiomeId, type LevelId } from '../levels/journey-world';
import type { Progression, UpgradeId } from '../engine/Progression';
import type { SteerMode } from '../engine/InputManager';
import thumbEngine from './thumb_engine.webp';
import thumbMagnet from './thumb_magnet.webp';
import thumbNitro from './thumb_nitro.webp';
import thumbArmor from './thumb_armor.webp';

export const BIOME_ICONS: Record<BiomeId, string> = {
  delhi: '🏙️',
  desert: '🏜️',
  farm: '🌾',
  coastal: '🏖️',
  temple: '🛕',
  monsoon: '🌧️',
  mountain: '🏔️',
  snow: '❄️',
  london: '🕰️'
};

export interface HUDCallbacks {
  onPlay: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onHome: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onToggleHaptics: () => void;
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

const UPGRADE_META: { id: UpgradeId; name: string; desc: string; thumb: string; accent: string }[] = [
  { id: 'engine', name: 'ENGINE', desc: '+0.9 m/s Top & Boost Speed', thumb: thumbEngine, accent: 'blue' },
  { id: 'magnet', name: 'MAGNET', desc: '+2s Coin & Gem Pull', thumb: thumbMagnet, accent: 'purple' },
  { id: 'nitro', name: 'NITRO', desc: '+Start Charge & Faster Fill', thumb: thumbNitro, accent: 'orange' },
  { id: 'armor', name: 'ARMOR', desc: '+Combo Grace & +1 Loop Heart', thumb: thumbArmor, accent: 'teal' }
];

const HOME_UPGRADES: readonly UpgradeId[] = ['engine', 'magnet', 'nitro'];

type GarageTab = 'vehicles' | 'heroes' | 'upgrades';

const SVG_COIN = `<svg class="v10-coin-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#ffd22e" stroke="#6b3b00" stroke-width="2"/><circle cx="12" cy="12" r="7" fill="none" stroke="#b87400" stroke-width="1.5"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="900" fill="#542c00">₹</text></svg>`;
const SVG_HORN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10v4h4l6 4V6L7 10H3z"/><path d="M17 9a4 4 0 0 1 0 6"/></svg>`;
const SVG_SLIDE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12"/><path d="M6 11l6 6 6-6"/><path d="M5 20h14"/></svg>`;
const SVG_JUMP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V8"/><path d="M6 13l6-6 6 6"/><path d="M5 4h14"/></svg>`;
const SVG_STRIKE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M9.5 17.5L21 6V3h-3L6.5 14.5"/><path d="M11 19l-6-6"/><path d="M8 16l-4 4"/></svg>`;
const SVG_NITRO = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/></svg>`;
const SVG_SUPER = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1.2 4-1 5.5-1 8 0 1.4 1.1 2.5 2.5 2.5S16 11.4 16 10c0-.9-.3-1.8-.9-2.6C17.9 9 20 11.9 20 15a8 8 0 1 1-16 0c0-4.4 3.5-8.5 8-13z"/></svg>`;
const SVG_GARAGE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-6 9 6v10H3z"/><path d="M8 20v-7h8v7"/></svg>`;
const SVG_BOOK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h14"/></svg>`;
const SVG_TROPHY = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>`;
const SVG_GEAR = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
const SVG_PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1.4"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.4"/></svg>`;
const SVG_GFX = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="16" height="10" rx="2"/><line x1="22" y1="11" x2="22" y2="13"/><path d="M7 12l2-2 2 4 2-2"/></svg>`;
const SVG_VIB = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="4" width="10" height="16" rx="2"/><path d="M3 8l-1 4 1 4"/><path d="M21 8l1 4-1 4"/></svg>`;
const SVG_MUSIC = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
const SVG_SFX = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
const SVG_HAND = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.5 2a1.8 1.8 0 0 0-1.8 1.8v7.6l-1.8-1.4a1.8 1.8 0 0 0-2.5 2.5l4.2 5.7A4 4 0 0 0 13.8 20h2.8a4 4 0 0 0 4-4v-5.2a1.8 1.8 0 0 0-3.6 0V9.5a1.8 1.8 0 0 0-2.7-1.5V3.8A1.8 1.8 0 0 0 12.5 2z"/></svg>`;

// Curved top-arc SVG geometry (semi-circle arc spanning 156px wide!)
const ARC_LEN = 148;

export class HUD {
  private readonly hudTopEl: HTMLElement;
  private readonly coinsEl: HTMLElement;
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
  private readonly settingsTitleEl: HTMLElement;
  private readonly pauseInGameActions: HTMLElement;
  private readonly btnSettingsDone: HTMLButtonElement;
  private readonly steerToggleBtn: HTMLButtonElement;
  private readonly btnQuality: HTMLButtonElement;
  private readonly btnHaptics: HTMLButtonElement;
  private readonly btnMusic: HTMLButtonElement;
  private readonly btnSfx: HTMLButtonElement;
  private readonly qualityLbl: HTMLElement;
  private readonly arcFill: SVGPathElement;
  private readonly arcPctEl: HTMLElement;
  private readonly nitroFill: HTMLElement;
  private readonly puMagnetPill: HTMLElement;
  private readonly puMagnetVal: HTMLElement;
  private readonly puShieldPill: HTMLElement;
  private readonly puFeverPill: HTMLElement;
  private readonly puFeverVal: HTMLElement;
  private readonly speedLines: HTMLElement;
  private readonly lightningFlash: HTMLElement;
  private readonly rainLens: HTMLElement;
  private readonly speedGauge: HTMLElement;
  private readonly speedVal: HTMLElement;
  private readonly thumbControls: HTMLElement;
  private readonly btnNitro: HTMLButtonElement;
  private readonly btnStrike: HTMLButtonElement;
  private readonly btnSuper: HTMLButtonElement;
  private readonly superArc: SVGCircleElement;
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
  private readonly statCoins: HTMLElement;
  private readonly statScore: HTMLElement;
  private readonly loadingEl: HTMLElement;
  private readonly garageModal: HTMLElement;
  private readonly titleCashEl: HTMLElement;
  private readonly garageModalCash: HTMLElement;
  private readonly garageBodyEl: HTMLElement;
  private readonly homeUpgradeDock: HTMLElement;
  private readonly garageTabBtns: HTMLButtonElement[];
  private readonly progression: Progression;
  private readonly cb: HUDCallbacks;
  private activeLivery: BikeLiveryId;
  private activeTab: GarageTab = 'vehicles';
  private toastTimer = 0;
  private storyTimer = 0;
  private settingsMode: 'title' | 'pause' = 'title';
  private readonly superCircumference = 2 * Math.PI * 22;

  constructor(
    root: HTMLElement,
    badgeLabel: string,
    titleHtml: string,
    _subtitle: string,
    _trackLength: number,
    isEndless: boolean,
    storyMeta: StoryBriefingMeta,
    _checkpointPositions: number[],
    _biomeMarkers: ProgressMarker[],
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

    const meta = LEVEL_METAS.find((m) => m.id === initialLevel) ?? LEVEL_METAS[0];
    const curStars = initialLevel === 7 ? 0 : bestStarsByLevel[initialLevel] || 0;
    const starsStr = initialLevel === 7 ? 'LOOP' : `${'★'.repeat(curStars)}${'☆'.repeat(3 - curStars)}`;
    const nextLvl: LevelId | null = initialLevel < 6 ? ((initialLevel + 1) as LevelId) : null;
    const finishTitle = initialLevel === 6 ? 'MEERA RESCUED' : initialLevel === 7 ? 'RUN OVER' : initialLevel === 8 ? 'ROOFTOP LEGEND' : `ACT ${initialLevel} CLEAR`;

    root.innerHTML = `
      <div class="speed-lines" id="ui-speed-lines"></div>
      <div class="lightning-flash" id="ui-lightning"></div>
      <div class="rain-lens" id="ui-rain-lens">
        <span class="drop d1"></span><span class="drop d2"></span><span class="drop d3"></span>
        <span class="drop d4"></span><span class="drop d5"></span><span class="drop d6"></span>
      </div>

      <!-- Ultra-minimal curved % Arc In-Game HUD (v10 clean casual style!) -->
      <div class="hud-top v10-hud hud-hidden" id="ui-hud-top">
        <div class="v10-hud-row">
          <div class="v10-hud-left">
            <div class="v10-pill coin">${SVG_COIN}<span id="ui-coins">0</span></div>
            <div class="v10-score-chip"><span id="ui-score">0</span><em id="ui-rank" class="v10-rank r-d">D</em></div>
          </div>

          <div class="v10-arc-wrap" aria-label="Progress">
            <svg class="v10-arc-svg" viewBox="0 0 120 46">
              <path class="v10-arc-bg" d="M 10 38 Q 60 2 110 38" />
              <path class="v10-arc-fill" id="ui-arc-fill" d="M 10 38 Q 60 2 110 38" stroke-dasharray="${ARC_LEN}" stroke-dashoffset="${ARC_LEN}" />
            </svg>
            <strong class="v10-arc-pct" id="ui-arc-pct">0%</strong>
          </div>

          <div class="hud-actions">
            <button class="v10-round-btn" id="btn-pause" aria-label="Pause">${SVG_PAUSE}</button>
          </div>
        </div>

        <div class="v10-sub-row">
          <span class="v10-loc" id="ui-biome">DELHI</span>
          <div class="powerup-row">
            <span class="pu-pill fever" id="ui-pu-fever" style="display:none">2× <b id="ui-pu-fever-t">8s</b></span>
            <span class="pu-pill magnet" id="ui-pu-magnet" style="display:none">MAG <b id="ui-pu-magnet-t">7s</b></span>
            <span class="pu-pill shield" id="ui-pu-shield" style="display:none">SHD</span>
          </div>
          <div class="v10-nitro-bar"><div class="nitro-fill" id="ui-nitro-fill"></div></div>
        </div>

        <div class="endless-bar" id="ui-endless-bar" style="display:${isEndless ? 'flex' : 'none'}">
          <span class="hearts-pill" id="ui-hearts">❤️❤️❤️</span>
          <span class="lap-pill" id="ui-lap">LAP 1</span>
          <span class="dist-pill" id="ui-dist">0.00 KM</span>
        </div>

        <div class="boss-wrap v10-boss" id="ui-boss-wrap" style="display:none">
          <div class="boss-label"><strong id="ui-boss-name">DON BHAIRAVA</strong><span class="boss-sub" id="ui-boss-sub">BOSS</span></div>
          <div class="boss-track"><div class="boss-fill" id="ui-boss-fill"></div></div>
        </div>
      </div>

      <div class="story-banner v10-story" id="ui-story-line"></div>
      <div class="toast v10-toast" id="ui-toast">BOOST</div>

      <!-- Tactile Glossy Thumb Controls -->
      <div class="thumb-controls v10-controls" id="ui-thumb-controls">
        <div class="thumb-left">
          <button class="v10-pad horn" id="btn-horn" aria-label="Horn">${SVG_HORN}</button>
          <button class="v10-pad slide" id="btn-slide" aria-label="Slide">${SVG_SLIDE}<small>SLIDE</small></button>
          <button class="v10-pad jump" id="btn-jump" aria-label="Jump">${SVG_JUMP}<small>JUMP</small></button>
        </div>
        <div class="thumb-right">
          <button class="v10-pad super" id="btn-super" aria-label="Super">
            <svg class="super-ring-svg" viewBox="0 0 50 50">
              <circle class="sr-bg" cx="25" cy="25" r="22" />
              <circle class="sr-arc" id="ui-super-arc" cx="25" cy="25" r="22" stroke-dasharray="${this.superCircumference.toFixed(1)}" stroke-dashoffset="${this.superCircumference.toFixed(1)}" />
            </svg>
            <span class="sr-ic">${SVG_SUPER}</span>
            <small id="ui-super-pct">0%</small>
          </button>
          <div class="strike-wrap">
            <div class="combo-pips" id="ui-strike-pips"><i></i><i></i><i></i></div>
            <button class="v10-pad strike" id="btn-strike" aria-label="Strike">${SVG_STRIKE}<small>HIT</small></button>
          </div>
          <button class="v10-pad nitro" id="btn-nitro" aria-label="Nitro">${SVG_NITRO}<small>NITRO</small></button>
          <div class="speed-gauge v10-speed" id="ui-speed-wrap"><strong id="ui-speed">0</strong><span>KM/H</span></div>
        </div>
      </div>

      <!-- v10 Bright Clean Casual Mobile Home Screen (Sled Surfers layout!) -->
      <div class="overlay v10-home" id="ui-start">
        <div class="v10-home-top">
          <div class="v10-wallet">${SVG_COIN}<span id="ui-title-cash">${progression.cash.toLocaleString()}</span></div>
          <button class="v10-round-btn gear" id="btn-open-settings" aria-label="Settings">${SVG_GEAR}</button>
        </div>

        <div class="v10-logo-wrap">
          <div class="v10-logo-kicker">${badgeLabel}</div>
          <h1 class="v10-logo">${titleHtml}</h1>
        </div>

        <!-- Floating margin icon chips leaving the 3D hero & road wide open -->
        <div class="v10-side-left">
          <div class="v10-act-chip" aria-label="Select Act">
            <button class="v10-act-arr" id="btn-lvl-prev" aria-label="Previous Act">‹</button>
            <div class="v10-act-mid">
              <strong id="ui-step-label">${meta.shortLabel}</strong>
              <span class="v10-act-stars">${starsStr}</span>
            </div>
            <button class="v10-act-arr" id="btn-lvl-next" aria-label="Next Act">›</button>
          </div>
          <button class="v10-chip-fab sky" id="btn-open-story" aria-label="Story">
            ${SVG_BOOK}<span>STORY</span>
          </button>
        </div>

        <div class="v10-side-right">
          <button class="v10-chip-fab gold" id="btn-open-garage" aria-label="Garage">
            ${SVG_GARAGE}<span>GARAGE</span>
          </button>
          <button class="v10-chip-fab green" id="btn-open-missions" aria-label="Missions">
            ${SVG_TROPHY}<span>GOALS</span>
            <i class="v10-badge-dot">${progression.missions.length}</i>
          </button>
        </div>

        <!-- Open-world centered TAP TO PLAY trigger -->
        <button class="v10-tap-zone" id="btn-play" aria-label="Tap to Play">
          <span class="v10-tap-text">${isEndless ? 'TAP TO LOOP' : 'TAP TO PLAY'}</span>
          <span class="v10-tap-hand">${SVG_HAND}</span>
          <span class="v10-best-chip" id="ui-start-best" style="display:none">BEST --</span>
        </button>

        <!-- Bottom 3-Card Illustrated Upgrade Dock (real 3D-rendered thumbnails!) -->
        <div class="v10-upgrade-dock" id="ui-home-upgrades"></div>
      </div>

      <!-- Clean Victory / Finish Modal -->
      <div class="overlay hidden v10-modal-bg" id="ui-finish">
        <div class="finish-card v10-modal">
          <div class="v10-modal-kicker" id="ui-fin-badge">${isEndless ? 'ENDLESS RUN' : 'STAGE CLEAR'}</div>
          <h2 id="ui-fin-heading">${finishTitle}</h2>
          <div class="stars-row" id="ui-fin-stars" style="display:${isEndless ? 'none' : 'flex'}">
            <span class="star">★</span><span class="star">★</span><span class="star">★</span>
          </div>
          <div class="finish-time" id="ui-fin-time">00.00s</div>
          <div class="cash-earned" id="ui-fin-cash">+₹0</div>
          <div class="new-best" id="ui-new-best" style="display:none">NEW BEST</div>
          <div class="stats-grid">
            <div class="stat-box"><strong id="ui-stat-score">0</strong><span>SCORE</span></div>
            <div class="stat-box"><strong id="ui-stat-coins">0</strong><span>COINS</span></div>
            <div class="stat-box"><strong id="ui-stat-best">--</strong><span id="ui-stat-best-lbl">BEST</span></div>
          </div>
          <div class="finish-actions">
            ${nextLvl ? `<button class="v10-btn-gold" id="btn-next-lvl">NEXT ACT</button>` : ''}
            <button class="v10-btn-blue" id="btn-again">RETRY</button>
            <button class="v10-btn-navy" id="btn-fin-garage">GARAGE</button>
          </div>
        </div>
      </div>

      <!-- Story Briefing Modal -->
      <div class="overlay hidden v10-modal-bg" id="ui-story-modal">
        <div class="story-card v10-modal">
          <div class="garage-head">
            <div>
              <div class="v10-modal-kicker">${storyMeta.actTag}</div>
              <h3>${storyMeta.isEndless ? 'ENDLESS BHARAT' : `VS ${storyMeta.bossName}`}</h3>
            </div>
            <button class="v10-round-btn sm" id="btn-close-story" aria-label="Close">✕</button>
          </div>
          <div class="story-beats">
            <div class="beat-box"><strong>1. THREAT</strong><small>${storyMeta.storyBeats[0]}</small></div>
            <div class="beat-box"><strong>2. FIGHT</strong><small>${storyMeta.storyBeats[1]}</small></div>
            <div class="beat-box"><strong>3. BOSS</strong><small>${storyMeta.storyBeats[2]}</small></div>
          </div>
          <div class="story-quote">${storyMeta.introLine}</div>
          <button class="v10-btn-gold" id="btn-story-play">${storyMeta.isEndless ? 'PLAY LOOP' : 'PLAY'}</button>
        </div>
      </div>

      <!-- Compact 4-Circle Settings / Pause Modal (gqq0gy inspired!) -->
      <div class="overlay hidden v10-modal-bg" id="ui-pause-modal">
        <div class="pause-card v10-modal v10-settings-card">
          <h3 id="ui-settings-title">SETTINGS</h3>
          <div class="v10-toggles-row">
            <button class="v10-circle-toggle active" id="btn-quality" aria-label="Graphics">
              <span class="ct-ic">${SVG_GFX}</span>
              <b id="ui-gfx-lbl">${initialQuality.toUpperCase()}</b>
            </button>
            <button class="v10-circle-toggle active" id="btn-haptics" aria-label="Haptics">
              <span class="ct-ic">${SVG_VIB}</span>
              <b>VIBRATE</b>
            </button>
            <button class="v10-circle-toggle active" id="btn-music" aria-label="Music">
              <span class="ct-ic">${SVG_MUSIC}</span>
              <b>MUSIC</b>
            </button>
            <button class="v10-circle-toggle active" id="btn-sfx" aria-label="Sound Effects">
              <span class="ct-ic">${SVG_SFX}</span>
              <b>SFX</b>
            </button>
          </div>
          <button class="v10-btn-navy" id="btn-steer-toggle">STEER: ${initialSteerMode.toUpperCase()}</button>
          <div class="v10-pause-extra" id="ui-pause-actions" style="display:none">
            <div class="v10-pause-grid">
              <button class="v10-btn-navy" id="btn-pause-garage">GARAGE</button>
              <button class="v10-btn-navy" id="btn-pause-restart">RESTART</button>
            </div>
            <button class="v10-btn-navy" id="btn-pause-home">HOME</button>
          </div>
          <button class="v10-btn-blue" id="btn-resume">DONE</button>
        </div>
      </div>

      <!-- 3D Showroom Garage Drawer -->
      <div class="garage-drawer hidden v10-garage" id="ui-garage-modal">
        <div class="garage-topbar">
          <div class="v10-wallet">${SVG_COIN}<span id="ui-modal-cash">${progression.cash.toLocaleString()}</span></div>
          <button class="v10-round-btn sm" id="btn-close-garage" aria-label="Close">✕</button>
        </div>
        <div class="garage-card drawer-card v10-drawer">
          <div class="garage-tabs v10-tabs">
            <button class="g-tab active" data-tab="vehicles">VEHICLES</button>
            <button class="g-tab" data-tab="heroes">HEROES</button>
            <button class="g-tab" data-tab="upgrades">UPGRADES</button>
          </div>
          <div class="garage-body" id="ui-garage-body"></div>
        </div>
      </div>

      <div class="loading-screen" id="ui-loading">
        <div class="spinner"></div>
        <div>Loading…</div>
      </div>
    `;

    this.hudTopEl = root.querySelector('#ui-hud-top')!;
    this.coinsEl = root.querySelector('#ui-coins')!;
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
    this.settingsTitleEl = root.querySelector('#ui-settings-title')!;
    this.pauseInGameActions = root.querySelector('#ui-pause-actions')!;
    this.btnSettingsDone = root.querySelector('#btn-resume')!;
    this.steerToggleBtn = root.querySelector('#btn-steer-toggle')!;
    this.btnQuality = root.querySelector('#btn-quality')!;
    this.btnHaptics = root.querySelector('#btn-haptics')!;
    this.btnMusic = root.querySelector('#btn-music')!;
    this.btnSfx = root.querySelector('#btn-sfx')!;
    this.qualityLbl = root.querySelector('#ui-gfx-lbl')!;
    this.arcFill = root.querySelector('#ui-arc-fill')!;
    this.arcPctEl = root.querySelector('#ui-arc-pct')!;
    this.nitroFill = root.querySelector('#ui-nitro-fill')!;
    this.puMagnetPill = root.querySelector('#ui-pu-magnet')!;
    this.puMagnetVal = root.querySelector('#ui-pu-magnet-t')!;
    this.puShieldPill = root.querySelector('#ui-pu-shield')!;
    this.puFeverPill = root.querySelector('#ui-pu-fever')!;
    this.puFeverVal = root.querySelector('#ui-pu-fever-t')!;
    this.speedLines = root.querySelector('#ui-speed-lines')!;
    this.lightningFlash = root.querySelector('#ui-lightning')!;
    this.rainLens = root.querySelector('#ui-rain-lens')!;
    this.speedGauge = root.querySelector('#ui-speed-wrap')!;
    this.speedVal = root.querySelector('#ui-speed')!;
    this.thumbControls = root.querySelector('#ui-thumb-controls')!;
    this.btnNitro = root.querySelector('#btn-nitro')!;
    this.btnStrike = root.querySelector('#btn-strike')!;
    this.btnSuper = root.querySelector('#btn-super')!;
    this.superArc = root.querySelector('#ui-super-arc')!;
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
    this.statCoins = root.querySelector('#ui-stat-coins')!;
    this.statScore = root.querySelector('#ui-stat-score')!;
    this.loadingEl = root.querySelector('#ui-loading')!;
    this.garageModal = root.querySelector('#ui-garage-modal')!;
    this.titleCashEl = root.querySelector('#ui-title-cash')!;
    this.garageModalCash = root.querySelector('#ui-modal-cash')!;
    this.garageBodyEl = root.querySelector('#ui-garage-body')!;
    this.homeUpgradeDock = root.querySelector('#ui-home-upgrades')!;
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
    root.querySelector('#btn-open-settings')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openSettingsModal('title');
    });
    this.btnSettingsDone.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.settingsMode === 'pause') cb.onTogglePause();
      else this.pauseModal.classList.add('hidden');
    });
    this.steerToggleBtn.addEventListener('click', (e) => { e.stopPropagation(); cb.onToggleSteerMode(); });
    root.querySelector('#btn-pause-restart')!.addEventListener('click', (e) => { e.stopPropagation(); this.showPauseModal(false); cb.onRestart(); });
    root.querySelector('#btn-pause-home')!.addEventListener('click', (e) => { e.stopPropagation(); this.showPauseModal(false); cb.onHome(); });
    this.btnQuality.addEventListener('click', (e) => { e.stopPropagation(); cb.onToggleQuality(); });
    this.btnHaptics.addEventListener('click', (e) => { e.stopPropagation(); cb.onToggleHaptics(); });
    this.btnMusic.addEventListener('click', (e) => { e.stopPropagation(); cb.onToggleMusic(); });
    this.btnSfx.addEventListener('click', (e) => { e.stopPropagation(); cb.onToggleSfx(); });

    // Compact Act Stepper (Acts 1..6 + Endless 7 + London Bonus 8)
    root.querySelector('#btn-lvl-prev')!.addEventListener('click', (e) => {
      e.stopPropagation();
      cb.onSelectLevel((initialLevel <= 1 ? 8 : initialLevel - 1) as LevelId);
    });
    root.querySelector('#btn-lvl-next')!.addEventListener('click', (e) => {
      e.stopPropagation();
      cb.onSelectLevel((initialLevel >= 8 ? 1 : initialLevel + 1) as LevelId);
    });

    root.querySelector('#btn-horn')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onHorn(); });
    root.querySelector('#btn-slide')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onSlide(); });
    root.querySelector('#btn-jump')!.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onJump(); });
    this.btnStrike.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onStrike(); });
    this.btnSuper.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onSuper(); });
    this.btnNitro.addEventListener('pointerdown', (e) => { e.stopPropagation(); cb.onNitro(); });

    const openGarage = (tab: GarageTab = 'vehicles') => (e: Event) => {
      e.stopPropagation();
      this.activeTab = tab;
      this.garageTabBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
      this.showPauseModal(false);
      this.setGarageOpen(true);
    };
    root.querySelector('#btn-open-garage')!.addEventListener('click', openGarage('vehicles'));
    root.querySelector('#btn-open-missions')!.addEventListener('click', openGarage('upgrades'));
    root.querySelector('#btn-fin-garage')!.addEventListener('click', openGarage('vehicles'));
    root.querySelector('#btn-pause-garage')!.addEventListener('click', openGarage('vehicles'));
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

    this.renderHomeUpgrades();
    this.renderGarage();
    void this.endlessBar;
  }

  public openSettingsModal(mode: 'title' | 'pause'): void {
    this.settingsMode = mode;
    this.settingsTitleEl.textContent = mode === 'pause' ? 'PAUSED' : 'SETTINGS';
    this.pauseInGameActions.style.display = mode === 'pause' ? 'flex' : 'none';
    this.btnSettingsDone.textContent = mode === 'pause' ? 'RESUME' : 'DONE';
    this.pauseModal.classList.remove('hidden');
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
      if (this.settingsMode === 'pause') this.cb.onTogglePause();
      else this.pauseModal.classList.add('hidden');
      return true;
    }
    return false;
  }

  public setGarageOpen(open: boolean): void {
    this.garageModal.classList.toggle('hidden', !open);
    this.startOverlay.classList.toggle('garage-hidden', open);
    this.hudTopEl.classList.toggle('garage-hidden', open);
    if (open) this.renderGarage();
    else this.renderHomeUpgrades();
    this.cb.onGarageToggle(open);
  }

  public showPauseModal(open: boolean): void {
    if (open) this.openSettingsModal('pause');
    else this.pauseModal.classList.add('hidden');
  }

  public setSteerMode(mode: SteerMode): void {
    this.steerToggleBtn.textContent = `STEER: ${mode.toUpperCase()}`;
  }

  public setToggleStates(hapticsOn: boolean, musicOn: boolean, sfxOn: boolean): void {
    this.btnHaptics.classList.toggle('active', hapticsOn);
    this.btnMusic.classList.toggle('active', musicOn);
    this.btnSfx.classList.toggle('active', sfxOn);
  }

  public renderHomeUpgrades(): void {
    const p = this.progression;
    this.homeUpgradeDock.innerHTML = HOME_UPGRADES.map((id) => {
      const u = UPGRADE_META.find((x) => x.id === id)!;
      const tier = p.upgrades[u.id];
      const cost = p.getUpgradeCost(u.id);
      const canBuy = cost !== null && p.cash >= cost;
      const pips = [0, 1, 2, 3].map((i) => `<i class="${i < tier ? 'on' : ''}"></i>`).join('');
      return `
        <div class="v10-ucard ${u.accent}">
          <div class="v10-ucard-img"><img src="${u.thumb}" alt="${u.name}" /></div>
          <div class="v10-ucard-name">${u.name}</div>
          <div class="v10-ucard-pips">${pips}</div>
          <button class="v10-ucard-btn ${cost === null ? 'max' : canBuy ? 'buy' : 'lock'}" data-home-up="${u.id}" ${!canBuy ? 'disabled' : ''}>
            ${cost === null ? 'MAX' : `${SVG_COIN}<span>${cost}</span>`}
          </button>
        </div>
      `;
    }).join('');
    this.homeUpgradeDock.querySelectorAll('[data-home-up]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.cb.onBuyUpgrade((btn as HTMLButtonElement).dataset.homeUp as UpgradeId)) {
          this.syncCash();
          this.renderHomeUpgrades();
          this.renderGarage();
        }
      });
    });
  }

  public renderGarage(): void {
    const p = this.progression;
    this.titleCashEl.textContent = p.cash.toLocaleString();
    this.garageModalCash.textContent = p.cash.toLocaleString();

    if (this.activeTab === 'vehicles') {
      const liveries = p.selectedVehicle === 'sport_bike'
        ? `<div class="livery-inline">
            <span>PAINT</span>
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
          <div class="roster-card v10-rc ${equipped ? 'equipped' : ''}">
            <div class="rc-top"><span class="rc-dot" style="background:${v.auraColor}"></span><div><strong>${v.name}</strong><small>${v.tag}</small></div></div>
            <div class="stat-bars">
              <div><span>SPD</span><i><b style="width:${v.stats.speed * 10}%"></b></i></div>
              <div><span>HND</span><i><b style="width:${v.stats.handling * 10}%"></b></i></div>
              <div><span>JMP</span><i><b style="width:${v.stats.jump * 10}%"></b></i></div>
              <div><span>ARM</span><i><b style="width:${v.stats.armor * 10}%"></b></i></div>
            </div>
            <button class="v10-card-btn ${equipped ? 'active' : unlocked || canBuy ? 'buy' : 'lock'}" data-veh="${v.id}" ${!unlocked && !canBuy ? 'disabled' : ''}>
              ${equipped ? 'EQUIPPED' : unlocked ? 'SELECT' : `₹${v.price}`}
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
          <div class="roster-card v10-rc ${equipped ? 'equipped' : ''}">
            <div class="rc-top"><span class="rc-dot" style="background:${h.capeColor}"></span><div><strong>${h.name}</strong><small>${h.archetype}</small></div></div>
            <div class="v10-perk">${h.perkLabel}</div>
            <button class="v10-card-btn ${equipped ? 'active' : unlocked || canBuy ? 'buy' : 'lock'}" data-hero="${h.id}" ${!unlocked && !canBuy ? 'disabled' : ''}>
              ${equipped ? 'EQUIPPED' : unlocked ? 'SELECT' : `₹${h.price}`}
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
            <div class="up-card v10-up">
              <div class="up-left">
                <img class="up-thumb-sm" src="${u.thumb}" alt="${u.name}" />
                <div><strong>${u.name}</strong><small>${u.desc}</small><div class="pip-row">${pips}</div></div>
              </div>
              <button class="v10-card-btn sm ${cost === null ? 'active' : canBuy ? 'buy' : 'lock'}" data-up="${u.id}" ${!canBuy ? 'disabled' : ''}>
                ${cost === null ? 'MAX' : `₹${cost}`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
      <div class="missions-head">MISSIONS <span>AUTO-PAY</span></div>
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
        if (this.cb.onBuyUpgrade((btn as HTMLButtonElement).dataset.up as UpgradeId)) {
          this.renderGarage();
          this.renderHomeUpgrades();
        }
      });
    });
  }

  public syncCash(): void {
    const txt = this.progression.cash.toLocaleString();
    this.titleCashEl.textContent = txt;
    this.garageModalCash.textContent = txt;
    this.renderHomeUpgrades();
  }

  public hideLoading(): void {
    this.loadingEl.classList.add('done');
  }

  public setMuted(muted: boolean): void {
    this.btnMusic.classList.toggle('active', !muted);
    this.btnSfx.classList.toggle('active', !muted);
  }

  public setQuality(mode: QualityMode): void {
    this.qualityLbl.textContent = mode.toUpperCase();
  }

  public setBest(bestVal: number, bestScore: number, isEndless = false): void {
    if (bestVal > 0 || bestScore > 0) {
      this.startBest.style.display = 'inline-block';
      const parts: string[] = [];
      if (bestScore > 0) parts.push(`BEST ${bestScore.toLocaleString()}`);
      if (bestVal > 0) parts.push(isEndless ? `${(bestVal / 1000).toFixed(2)} KM` : `${bestVal.toFixed(1)}s`);
      this.startBest.textContent = parts.join(' · ');
    } else {
      this.startBest.style.display = 'none';
    }
  }

  public setBiome(label: string, _timeLabel: string): void {
    if (this.biomeEl.textContent !== label) this.biomeEl.textContent = label;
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
      this.bossSubEl.textContent = weakSpot ? 'HIT NOW' : 'BOSS';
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
    if (lbl) lbl.textContent = p >= 100 ? 'GO' : `${p}%`;
    const offset = this.superCircumference * (1 - p / 100);
    this.superArc.style.strokeDashoffset = offset.toFixed(1);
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

  public setCoins(coins: number): void {
    this.coinsEl.textContent = String(coins);
  }

  public setScoreRank(score: number, rank: 'D' | 'C' | 'B' | 'A' | 'S'): void {
    this.scoreEl.textContent = Math.floor(score).toLocaleString();
    this.rankEl.textContent = rank;
    this.rankEl.className = `v10-rank r-${rank.toLowerCase()}`;
  }

  public showToast(msg: string, kind: 'boost' | 'checkpoint' | 'crash' | 'bonus' | 'water' | 'biome' | 'boss', duration = 1.0): void {
    this.toastEl.textContent = msg;
    this.toastEl.className = `toast v10-toast show ${kind}`;
    this.toastTimer = duration;
  }

  public tickToast(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.className = 'toast v10-toast';
    }
    if (this.storyTimer > 0) {
      this.storyTimer -= dt;
      if (this.storyTimer <= 0) this.storyBanner.classList.remove('show');
    }
  }

  public setMode(mode: 'title' | 'playing' | 'crashed' | 'finished'): void {
    this.startOverlay.classList.toggle('hidden', mode !== 'title');
    this.finishOverlay.classList.toggle('hidden', mode !== 'finished');
    this.hudTopEl.classList.toggle('hud-hidden', mode === 'title' || mode === 'finished');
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
    this.scoreEl.textContent = '0';
    this.rankEl.textContent = 'D';
    this.rankEl.className = 'v10-rank r-d';
    this.arcFill.style.strokeDashoffset = String(ARC_LEN);
    this.arcPctEl.textContent = '0%';
    this.nitroFill.style.width = '0%';
    this.btnNitro.classList.remove('ready');
    this.setSuperPct(0);
    this.setStrikeState(true, 0);
    this.speedLines.classList.remove('active');
    this.lightningFlash.style.opacity = '0';
    this.storyBanner.classList.remove('show');
    this.bossWrap.style.display = 'none';
    this.setPowerUps(0, false, 0);
  }

  public markCheckpoint(_idx: number): void {
    // Checkpoint progress pulses the arc glow briefly via toast feedback
  }

  public updateStats(progressPct: number, speedMps: number, boosting: boolean, nitroPct = 0): void {
    const p = Math.max(0, Math.min(100, progressPct));
    this.arcFill.style.strokeDashoffset = String(Math.max(0, ARC_LEN * (1 - p / 100)).toFixed(1));
    this.arcPctEl.textContent = `${Math.round(p)}%`;
    this.speedVal.textContent = String(Math.round(speedMps * 3.1));
    this.speedGauge.classList.toggle('boosting', boosting);
    this.speedLines.classList.toggle('active', boosting);
    const n = Math.max(0, Math.min(100, nitroPct));
    this.nitroFill.style.width = `${n}%`;
    this.btnNitro.classList.toggle('ready', n >= 30 || boosting);
  }

  public showFinish(
    timeOrDist: number, bestTimeOrDist: number, score: number, _bestScore: number,
    isNewBest: boolean, coins: number, stars: number, cashEarned: number,
    isEndless = false, lap = 1, bossKO = false
  ): void {
    this.finishBadge.textContent = isEndless ? `ENDLESS · LAP ${lap}` : bossKO ? 'BOSS DEFEATED' : 'STAGE CLEAR';
    if (isEndless) {
      this.finishHeading.textContent = 'HIGHWAY LEGEND';
      this.finishTime.textContent = `${(timeOrDist / 1000).toFixed(2)} KM`;
      this.statBest.textContent = `${(bestTimeOrDist / 1000).toFixed(2)} KM`;
      this.statBestLbl.textContent = 'BEST';
    } else {
      this.finishTime.textContent = `${timeOrDist.toFixed(2)}s`;
      this.statBest.textContent = `${bestTimeOrDist.toFixed(1)}s`;
      this.statBestLbl.textContent = 'BEST';
      this.finishStarsEl.querySelectorAll('.star').forEach((s, i) => s.classList.toggle('lit', i < stars));
    }
    this.finishCashEl.textContent = `+₹${Math.floor(cashEarned).toLocaleString()}`;
    this.statScore.textContent = Math.floor(score).toLocaleString();
    this.statCoins.textContent = String(coins);
    this.newBest.style.display = isNewBest ? 'inline-block' : 'none';
    this.syncCash();
    this.setMode('finished');
  }
}
