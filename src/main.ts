import './ui/style.css';
import * as THREE from 'three';
import {
  LEVEL_METAS,
  PLAYER_LIMIT_X,
  RAMP_BOOST_SPEED,
  buildWorldForLevel,
  type LevelId
} from './levels/journey-world';
import { createRenderPipeline, type QualityMode } from './engine/Renderer';
import { createPhysicalSky } from './engine/SkyShader';
import { loadAllTextures } from './engine/Textures';
import { ParticleSystem } from './engine/ParticleSystem';
import { AudioEngine } from './engine/AudioEngine';
import { InputManager, type SteerMode } from './engine/InputManager';
import { Progression, type MissionKind } from './engine/Progression';
import { PlayerRig, type BikeLiveryId } from './entities/Player';
import { getHeroDef, getVehicleDef, type HeroId, type VehicleId } from './entities/Roster';
import { TrailRibbon } from './entities/TrailRibbon';
import { createGarageStage } from './entities/GarageStage';
import { HUD } from './ui/HUD';

const BIKE_HALF_WIDTH = 0.48;
const GRAVITY = 31;
const JUMP_VY = 12.2;
const BASE_CRUISE_SPEED = 26;
const BASE_NITRO_SPEED = 46;
const FIXED_DT = 1 / 120;
const LANE_WIDTH = 3.6;

const LIVERY_KEY = 'dilli_to_himalaya_livery_v1';
const STEER_MODE_KEY = 'dilli_himalaya_steer_v7';
const QUALITY_KEY = 'dilli_himalaya_quality_v7';
const STORY_SEEN_KEY = 'dilli_himalaya_story_seen_v7';
const ENDLESS_DIST_KEY = 'dilli_himalaya_endless_best_dist_v1';
const STARS_KEY = (id: LevelId) => `dilli_himalaya_stars_v7_l${id}`;
const BEST_TIME_KEY = (id: LevelId) => `dilli_himalaya_best_time_v7_l${id}`;
const BEST_SCORE_KEY = (id: LevelId, endless: boolean) =>
  endless ? 'dilli_himalaya_endless_best_score_v1' : `dilli_himalaya_best_score_v7_l${id}`;

function parseLevelId(raw: number): LevelId {
  if (raw >= 1 && raw <= 8 && Number.isFinite(raw)) return Math.floor(raw) as LevelId;
  return 1;
}

function getRank(comboPoints: number): 'D' | 'C' | 'B' | 'A' | 'S' {
  if (comboPoints >= 900) return 'S';
  if (comboPoints >= 500) return 'A';
  if (comboPoints >= 250) return 'B';
  if (comboPoints >= 100) return 'C';
  return 'D';
}

function showWebGLFallback(shell: HTMLElement): void {
  const el = document.createElement('div');
  el.className = 'webgl-fallback';
  el.innerHTML = `
    <h2>WebGL Unavailable</h2>
    <p>Dilli to Himalaya: Heroes requires hardware-accelerated WebGL graphics. Please update Android System WebView or enable hardware acceleration.</p>
  `;
  shell.appendChild(el);
}

async function bootstrap(): Promise<void> {
  const shell = document.getElementById('app')!;
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const hudRoot = document.getElementById('hud-root')!;

  const params = new URLSearchParams(window.location.search);
  let levelId: LevelId = parseLevelId(parseInt(params.get('lvl') || '1', 10));
  let levelMeta = LEVEL_METAS.find((m) => m.id === levelId) ?? LEVEL_METAS[0];
  let isEndless = Boolean(levelMeta.isEndless);

  const bestStarsByLevel: Record<LevelId, number> = {
    1: parseInt(localStorage.getItem(STARS_KEY(1)) || '0', 10) || 0,
    2: parseInt(localStorage.getItem(STARS_KEY(2)) || '0', 10) || 0,
    3: parseInt(localStorage.getItem(STARS_KEY(3)) || '0', 10) || 0,
    4: parseInt(localStorage.getItem(STARS_KEY(4)) || '0', 10) || 0,
    5: parseInt(localStorage.getItem(STARS_KEY(5)) || '0', 10) || 0,
    6: parseInt(localStorage.getItem(STARS_KEY(6)) || '0', 10) || 0,
    7: 0,
    8: parseInt(localStorage.getItem(STARS_KEY(8)) || '0', 10) || 0
  };

  const progression = new Progression();

  const startSParam = parseFloat(params.get('s') || '');
  let initialS = Number.isFinite(startSParam)
    ? Math.max(6, Math.min(levelMeta.trackLength - 5, startSParam))
    : 18;

  const savedLivery = (localStorage.getItem(LIVERY_KEY) as BikeLiveryId | null) || 'blue';
  let currentLivery: BikeLiveryId = savedLivery === 'saffron' || savedLivery === 'emerald' ? savedLivery : 'blue';

  const savedSteer = localStorage.getItem(STEER_MODE_KEY);
  let steerMode: SteerMode = savedSteer === 'lane' ? 'lane' : 'drag';

  const savedQuality = localStorage.getItem(QUALITY_KEY);
  let quality: QualityMode =
    savedQuality === 'ultra' || savedQuality === 'high' ? savedQuality : 'auto';

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#c3d9ee', 0.0019);

  // camera.far >= 820 ensures the 520m SkyShader dome & distant peaks never clip
  const camera = new THREE.PerspectiveCamera(58, 9 / 16, 0.2, 820);
  let pipeline: ReturnType<typeof createRenderPipeline>;
  try {
    pipeline = createRenderPipeline(canvas, scene, camera, quality);
  } catch (err) {
    console.error('WebGL initialization failed:', err);
    showWebGLFallback(shell);
    return;
  }

  const sky = createPhysicalSky();
  scene.add(sky.mesh);
  scene.environment = sky.bakeEnvironment(pipeline.renderer);

  const audio = new AudioEngine();
  const player = new PlayerRig();
  player.setLoadout(progression.selectedVehicle, progression.selectedHero, currentLivery);
  scene.add(player.root);
  scene.add(player.shadowBlob);

  let input: InputManager;
  const textures = await loadAllTextures(pipeline.renderer);
  let world = buildWorldForLevel(levelId, textures, sky.sunDirection);
  scene.add(world.group);

  const garageStage = createGarageStage();
  scene.add(garageStage.group);

  // Zero-GC scratch objects for smooth mobile frame times
  const scratchFrame = { pos: new THREE.Vector3(), fwd: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(), bank: 0 };
  const scratchAhead = { pos: new THREE.Vector3(), fwd: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(), bank: 0 };
  const scratchTargetPos = new THREE.Vector3();
  const scratchTargetLook = new THREE.Vector3();
  const scratchVec = new THREE.Vector3();
  const scratchZ = new THREE.Vector3(0, 0, 1);

  let garageOpen = false;
  let garageYaw = Math.PI * 0.16;
  let garageDragActive = false;
  let garageLastX = 0;
  let lastBackPress = 0;

  shell.addEventListener('pointerdown', (e) => {
    if (!garageOpen) return;
    if ((e.target as HTMLElement | null)?.closest('.drawer-card')) return;
    garageDragActive = true;
    garageLastX = e.clientX;
  });
  shell.addEventListener('pointermove', (e) => {
    if (!garageOpen || !garageDragActive) return;
    garageYaw -= (e.clientX - garageLastX) * 0.012;
    garageLastX = e.clientX;
  });
  const endGarageDrag = () => { garageDragActive = false; };
  shell.addEventListener('pointerup', endGarageDrag);
  shell.addEventListener('pointercancel', endGarageDrag);
  shell.addEventListener('pointerleave', endGarageDrag);

  function flushRunCash(): void {
    if (state.runCash > 0) {
      progression.addCash(state.runCash);
      state.runCash = 0;
      hud.syncCash();
    }
  }

  function applyCurrentLoadout(): void {
    player.setLoadout(progression.selectedVehicle, progression.selectedHero, currentLivery);
  }

  function setPaused(paused: boolean): void {
    if (state.mode !== 'playing') return;
    state.paused = paused;
    if (paused) flushRunCash();
    hud.showPauseModal(paused);
    audio.updateAmbience(0, 0, false, false, false, false, false);
  }

  function togglePause(): void {
    if (state.mode !== 'playing') return;
    setPaused(!state.paused);
  }

  function goHome(): void {
    flushRunCash();
    state.paused = false;
    hud.showPauseModal(false);
    hud.setGarageOpen(false);
    resetRun(false, false);
  }

  function handleSelectVehicle(id: VehicleId): void {
    audio.unlock();
    const def = getVehicleDef(id);
    if (progression.isVehicleUnlocked(id)) {
      progression.equipVehicle(id);
      applyCurrentLoadout();
      audio.jump();
      hud.showToast(`${def.name} EQUIPPED`, 'checkpoint', 0.8);
    } else if (progression.buyVehicle(id)) {
      applyCurrentLoadout();
      audio.upgrade();
      input?.vibrate([16, 16, 26]);
      hud.showToast(`${def.name} UNLOCKED!`, 'boost', 1.1);
    }
    hud.syncCash();
  }

  function handleSelectHero(id: HeroId): void {
    audio.unlock();
    const def = getHeroDef(id);
    if (progression.isHeroUnlocked(id)) {
      progression.equipHero(id);
      applyCurrentLoadout();
      audio.jump();
      hud.showToast(`${def.name} READY`, 'checkpoint', 0.8);
    } else if (progression.buyHero(id)) {
      applyCurrentLoadout();
      audio.upgrade();
      input?.vibrate([16, 16, 26]);
      hud.showToast(`${def.name} UNLOCKED!`, 'boost', 1.1);
    }
    hud.syncCash();
  }

  const buildHUD = () =>
    new HUD(
      hudRoot,
      levelMeta.badge,
      levelMeta.title,
      levelMeta.subtitle,
      world.trackLength,
      isEndless,
      {
        actTag: levelMeta.actTag,
        bossName: levelMeta.bossName,
        storyBeats: levelMeta.storyBeats,
        introLine: levelMeta.introLine,
        isEndless
      },
      world.checkpoints.map((c) => c.s),
      world.segments.map((seg) => ({ biome: seg.id, s: seg.start })),
      bestStarsByLevel,
      progression,
      quality,
      currentLivery,
      levelId,
      steerMode,
      {
        onPlay: () => startGame(),
        onRestart: () => startGame(false),
        onNextLevel: () => {
          const next = (levelId < 6 ? levelId + 1 : 7) as LevelId;
          switchLevel(next, false, next <= 6);
        },
        onHome: goHome,
        onTogglePause: () => togglePause(),
        onToggleMute: () => {
          audio.unlock();
          audio.setMuted(!audio.muted);
          hud.setMuted(audio.muted);
          hud.setToggleStates(input?.hapticsEnabled ?? true, !audio.musicMuted, !audio.sfxMuted);
        },
        onToggleMusic: () => {
          audio.unlock();
          audio.setMusicMuted(!audio.musicMuted);
          hud.setToggleStates(input?.hapticsEnabled ?? true, !audio.musicMuted, !audio.sfxMuted);
        },
        onToggleSfx: () => {
          audio.unlock();
          audio.setSfxMuted(!audio.sfxMuted);
          hud.setToggleStates(input?.hapticsEnabled ?? true, !audio.musicMuted, !audio.sfxMuted);
        },
        onToggleHaptics: () => {
          if (input) {
            input.hapticsEnabled = !input.hapticsEnabled;
            if (input.hapticsEnabled) input.vibrate(14);
            hud.setToggleStates(input.hapticsEnabled, !audio.musicMuted, !audio.sfxMuted);
          }
        },
        onToggleQuality: () => {
          quality = quality === 'auto' ? 'ultra' : quality === 'ultra' ? 'high' : 'auto';
          localStorage.setItem(QUALITY_KEY, quality);
          pipeline.setQuality(quality);
          hud.setQuality(quality);
        },
        onToggleSteerMode: () => {
          steerMode = steerMode === 'drag' ? 'lane' : 'drag';
          localStorage.setItem(STEER_MODE_KEY, steerMode);
          input?.setSteerMode(steerMode);
          hud.setSteerMode(steerMode);
          hud.showToast(`STEER: ${steerMode.toUpperCase()}`, 'biome', 0.8);
        },
        onSelectLivery: (id) => {
          currentLivery = id;
          player.setLivery(id);
          localStorage.setItem(LIVERY_KEY, id);
          audio.unlock();
          audio.jump();
        },
        onSelectLevel: (id) => {
          if (id === levelId) return;
          switchLevel(id, false, !LEVEL_METAS.find((m) => m.id === id)?.isEndless);
        },
        onBuyUpgrade: (id) => {
          audio.unlock();
          const ok = progression.buyUpgrade(id);
          if (ok) {
            audio.upgrade();
            input?.vibrate([14, 14, 24]);
            hud.showToast(`${id.toUpperCase()} UPGRADED!`, 'checkpoint', 0.9);
          }
          return ok;
        },
        onSelectVehicle: handleSelectVehicle,
        onSelectHero: handleSelectHero,
        onGarageToggle: (open) => {
          garageOpen = open;
          if (open) {
            flushRunCash();
            garageYaw = Math.PI * 0.16;
            if (state.mode === 'playing') state.paused = true;
          } else {
            garageDragActive = false;
            if (state.mode === 'playing') state.paused = false;
          }
        },
        onHorn: () => {
          audio.unlock();
          triggerHornNow();
        },
        onJump: () => { audio.unlock(); input?.queueJump(); },
        onSlide: () => { audio.unlock(); input?.queueSlide(); },
        onStrike: () => { audio.unlock(); input?.queueStrike(); },
        onSuper: () => { audio.unlock(); input?.queueSuper(); },
        onNitro: () => { audio.unlock(); input?.queueNitro(); }
      }
    );

  let hud = buildHUD();

  const particles = new ParticleSystem(textures.particlePuff, 380, 440);
  scene.add(particles.points);
  scene.add(particles.snowfall);
  scene.add(particles.rainfall);

  const trail = new TrailRibbon();
  scene.add(trail.mesh);

  const initialVDef = getVehicleDef(progression.selectedVehicle);
  const state = {
    mode: 'title' as 'title' | 'playing' | 'crashed' | 'finished',
    paused: false,
    s: initialS,
    totalDistance: 0,
    lap: 1,
    lapSpeedBonus: 0,
    hearts: progression.getEndlessHearts(initialVDef.stats.armor),
    maxHearts: progression.getEndlessHearts(initialVDef.stats.armor),
    laneIdx: 0,
    x: 0, targetX: 0, y: 0, vx: 0, vy: 0, speed: 0,
    boostTimer: 0,
    nitroActive: 0,
    nitroCharge: progression.getStartingNitro(),
    magnetTimer: 0,
    feverTimer: 0,
    feverStreak: 0,
    shieldActive: false,
    peakY: 0,
    slowMoTimer: 0,
    hitstopTimer: 0,
    slideTimer: 0,
    strikeCooldown: 0,
    strikeCombo: 0,
    strikeComboTimer: 0,
    superCharge: 0,
    speedMile35: false,
    speedMile70: false,
    lastSpeedBonus: 0,
    lightningTimer: 3.5,
    lightningFlash: 0,
    timer: 0,
    score: 0,
    coins: 0,
    bottles: 0,
    runCash: 0,
    bottleCombo: 0,
    bottleComboTimer: 0,
    comboPoints: 0,
    comboPointsTimer: 0,
    bestTime: parseFloat(localStorage.getItem(BEST_TIME_KEY(levelId)) || '0') || 0,
    bestDist: parseFloat(localStorage.getItem(ENDLESS_DIST_KEY) || '0') || 0,
    bestScore: parseInt(localStorage.getItem(BEST_SCORE_KEY(levelId, isEndless)) || '0', 10) || 0,
    lastStars: 0,
    boostCount: 0,
    crashCount: 0,
    checkpointS: initialS,
    lastSegId: world.getSegmentAt(initialS).id,
    invulnTimer: 0,
    crashTimer: 0,
    shakeTimer: 0,
    crashFlash: 0,
    squash: 0,
    inWater: false,
    trailTick: 0,
    steerTilt: 0,
    smoothRoll: 0,
    coyoteTimer: 0,
    hornCooldown: 0
  };

  function switchLevel(id: LevelId, autoStart = false, showBriefing = false): void {
    flushRunCash();
    if (world) world.dispose();
    levelId = id;
    levelMeta = LEVEL_METAS.find((m) => m.id === id) ?? LEVEL_METAS[0];
    isEndless = Boolean(levelMeta.isEndless);
    initialS = 18;
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('lvl', String(id));
    nextUrl.searchParams.delete('s');
    window.history.replaceState({}, '', nextUrl.toString());

    world = buildWorldForLevel(levelId, textures, sky.sunDirection);
    scene.add(world.group);

    state.bestTime = parseFloat(localStorage.getItem(BEST_TIME_KEY(levelId)) || '0') || 0;
    state.bestDist = parseFloat(localStorage.getItem(ENDLESS_DIST_KEY) || '0') || 0;
    state.bestScore = parseInt(localStorage.getItem(BEST_SCORE_KEY(levelId, isEndless)) || '0', 10) || 0;

    hud = buildHUD();
    hud.setMuted(audio.muted);
    hud.setToggleStates(input?.hapticsEnabled ?? true, !audio.musicMuted, !audio.sfxMuted);
    hud.setQuality(quality);
    hud.setSteerMode(steerMode);
    hud.setBest(isEndless ? state.bestDist : state.bestTime, state.bestScore, isEndless);
    hud.hideLoading();
    camInit = false;
    resetRun(autoStart, false);
    if (showBriefing && !autoStart) hud.showStoryModal(true);
  }

  hud.setBest(isEndless ? state.bestDist : state.bestTime, state.bestScore, isEndless);
  if (isEndless) hud.setEndlessStats(state.hearts, state.maxHearts, state.lap, 0);
  if (!isEndless && !localStorage.getItem(STORY_SEEN_KEY) && !params.get('s')) {
    localStorage.setItem(STORY_SEEN_KEY, '1');
    hud.showStoryModal(true);
  }

  input = new InputManager(
    shell,
    () => audio.unlock(),
    () => { if (!garageOpen) startGame(false); },
    () => { if (!garageOpen && (state.mode === 'title' || state.mode === 'finished')) startGame(false); }
  );
  input.setSteerMode(steerMode);

  // Android Hardware Back Button hook
  const handleBackAction = (): boolean => {
    if (hud.closeTopModal()) return true;
    if (state.mode === 'playing') {
      togglePause();
      return true;
    }
    if (state.mode === 'finished') {
      goHome();
      return true;
    }
    const now = performance.now();
    if (now - lastBackPress < 1800) {
      (window as unknown as { AndroidBridge?: { exitApp?: () => void } }).AndroidBridge?.exitApp?.();
      return true;
    }
    lastBackPress = now;
    hud.showToast('PRESS BACK AGAIN TO EXIT', 'biome', 1.5);
    return true;
  };
  (window as unknown as { __ON_ANDROID_BACK__?: () => boolean }).__ON_ANDROID_BACK__ = handleBackAction;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') handleBackAction();
  });

  function addNitro(amount: number): void {
    state.nitroCharge = Math.min(100, state.nitroCharge + amount * progression.getNitroChargeMult());
  }

  function addSuper(amount: number): void {
    const hDef = getHeroDef(progression.selectedHero);
    const wasFull = state.superCharge >= 100;
    state.superCharge = Math.min(100, state.superCharge + amount * hDef.superMult);
    hud.setSuperPct(state.superCharge);
    if (!wasFull && state.superCharge >= 100) {
      audio.feverStart();
      hud.showToast(`${hDef.superName} READY! 🔥`, 'boost', 1.2);
    }
  }

  function addScore(points: number): void {
    const vDef = getVehicleDef(progression.selectedVehicle);
    const mult = Math.min(5, Math.max(1, state.bottleCombo));
    state.score += points * mult;
    state.comboPoints += points;
    state.comboPointsTimer = progression.getComboGrace(vDef.stats.armor) + 1.4;
    hud.setScoreRank(state.score, getRank(state.comboPoints));
  }

  function recordMission(kind: MissionKind, delta = 1): void {
    const completed = progression.recordEvent(kind, delta);
    if (completed.length > 0) {
      const totalReward = completed.reduce((acc, c) => acc + c.reward, 0);
      audio.cash();
      hud.syncCash();
      hud.showToast(`MISSION DONE! +₹${totalReward}`, 'checkpoint', 1.2);
    }
  }

  function activateFever(): void {
    state.feverTimer = 8.0;
    state.feverStreak = 0;
    audio.feverStart();
    input.vibrate([20, 15, 25, 15, 35]);
    hud.showToast('2× COIN FEVER! 8s', 'boost', 1.2);
  }

  function damageBoss(amount: number, reason?: string): void {
    const b = world.boss;
    if (!b || !b.active || b.defeated) return;
    b.hp = Math.max(0, b.hp - amount);
    b.hitFlash = 1.0;
    hud.setBossStatus(true, b.name, (b.hp / b.maxHp) * 100, b.weakSpotActive);
    if (amount >= 6) {
      audio.bossHit();
      state.shakeTimer = Math.max(state.shakeTimer, 0.16);
      const bf = world.spline.getFrameInto(Math.min(b.endS, state.s + 22), scratchAhead);
      scratchVec.copy(bf.pos).addScaledVector(bf.right, b.x).addScaledVector(bf.up, 1.8);
      particles.burst(scratchVec, 16, '#ff9824', 10, 4.8, 0.45);
      if (reason) hud.showToast(`${reason} · BOSS HIT!`, 'boost', 0.78);
    }
    if (!b.taunt66 && b.hp <= 66 && b.hp > 33) {
      b.taunt66 = true;
      hud.showStoryLine(`${b.name}: "Bas itna hi dum hai?! Aur tez aa!"`, 2.6);
    } else if (!b.taunt33 && b.hp <= 33 && b.hp > 0) {
      b.taunt33 = true;
      hud.showStoryLine(`${b.name}: "Meri gaadi jal rahi hai… BHAAGO!"`, 2.6);
    }
    if (b.hp <= 0) {
      b.defeated = true;
      b.weakSpotActive = false;
      b.mesh.visible = false;
      world.clearBossBombs();
      state.slowMoTimer = 0.36;
      state.shakeTimer = 0.42;
      state.runCash += 300;
      flushRunCash();
      addScore(600);
      audio.bossKO();
      input.vibrate([45, 30, 50, 30, 80]);
      hud.setBossStatus(false);
      hud.showToast(`${b.name} K.O.! +₹300`, 'boost', 1.4);
      hud.showStoryLine(levelId === 6 ? 'MEERA: "Tumne Bhairava ko hara diya! Chalo ghar!"' : 'VILLAIN K.O.! Aage rescue arch hai!', 2.9);
      const bf = world.spline.getFrameInto(Math.min(b.endS, state.s + 22), scratchAhead);
      scratchVec.copy(bf.pos).addScaledVector(bf.right, b.x).addScaledVector(bf.up, 2.0);
      particles.burst(scratchVec, 32, '#ff6818', 13, 7, 0.9);
      particles.burst(scratchVec, 22, '#ffe066', 11, 5, 0.75);
      particles.burst(scratchVec, 18, '#eef4fa', 10, 4, 0.85);
    }
  }

  function triggerSuperNow(): void {
    if (state.mode !== 'playing' || state.paused || state.superCharge < 100) return;
    const hDef = getHeroDef(progression.selectedHero);
    state.superCharge = 0;
    hud.setSuperPct(0);
    player.triggerSuper();
    audio.superBurst();
    state.slowMoTimer = 0.24;
    state.shakeTimer = 0.44;
    input.vibrate([40, 20, 40, 20, 70]);
    hud.showToast(`${hDef.superName}!`, 'boost', 1.3);

    let cleared = 0;
    for (let i = 0; i < world.obstacles.length; i++) {
      const obs = world.obstacles[i];
      if (obs.smashed) continue;
      if (obs.type !== 'zombie' && obs.type !== 'bruiser' && obs.type !== 'drone' && obs.type !== 'bomb' && obs.type !== 'barricade') continue;
      const ahead = obs.s - state.s;
      if (ahead > -3 && ahead < 26) {
        obs.smashed = true;
        if (obs.mesh) obs.mesh.visible = false;
        cleared += 1;
        const sf = world.spline.getFrameInto(obs.s, scratchAhead);
        scratchVec.copy(sf.pos).addScaledVector(sf.right, obs.x).addScaledVector(sf.up, 1.2);
        particles.burst(scratchVec, 14, hDef.capeColor, 12, 6, 0.55);
      }
    }
    if (cleared > 0) {
      addScore(cleared * 200);
      addNitro(Math.min(40, cleared * 10));
      recordMission('enemies', cleared);
    }
    if (world.boss && world.boss.active && !world.boss.defeated) {
      damageBoss(Math.round(35 * hDef.strikeMult), hDef.superName);
    }
  }

  function triggerStrikeNow(): void {
    if (state.mode !== 'playing' || state.paused || state.strikeCooldown > 0) return;
    const vDef = getVehicleDef(progression.selectedVehicle);
    const hDef = getHeroDef(progression.selectedHero);

    state.strikeCombo = state.strikeCombo >= 3 ? 1 : state.strikeCombo + 1;
    const step = state.strikeCombo as 1 | 2 | 3;
    const isFinisher = step === 3;
    state.strikeComboTimer = progression.getComboGrace(vDef.stats.armor);
    state.strikeCooldown = isFinisher ? 0.42 : 0.24;

    player.triggerStrike(step);
    audio.strike();
    hud.setStrikeState(false, step);
    input.vibrate(isFinisher ? [26, 14, 34] : [16, 10]);

    const reach = isFinisher ? 22.0 : 13.5;
    const widthReach = isFinisher ? 5.2 : 3.8;
    let hitSomething = false;

    for (let i = 0; i < world.obstacles.length; i++) {
      const obs = world.obstacles[i];
      if (obs.smashed) continue;
      if (obs.type !== 'zombie' && obs.type !== 'bruiser' && obs.type !== 'drone' && obs.type !== 'bomb') continue;
      const ahead = obs.s - state.s;
      if (ahead > -2.5 && ahead < reach && Math.abs(obs.x - state.x) < widthReach) {
        const sf = world.spline.getFrameInto(obs.s, scratchAhead);
        scratchVec.copy(sf.pos).addScaledVector(sf.right, obs.x).addScaledVector(sf.up, obs.type === 'drone' ? 1.5 : 1.0);
        hitSomething = true;
        state.hitstopTimer = isFinisher ? 0.06 : step === 2 ? 0.04 : 0.03;
        state.shakeTimer = Math.max(state.shakeTimer, isFinisher ? 0.26 : 0.16);

        if (obs.type === 'bruiser') {
          const hp = obs.hp ?? 2;
          const dmg = isFinisher ? 2 : 1;
          obs.hp = hp - dmg;
          audio.bruiserHit();
          if (obs.hp <= 0) {
            obs.smashed = true;
            if (obs.mesh) obs.mesh.visible = false;
            addScore(isFinisher ? 380 : 300); addNitro(18); addSuper(14);
            particles.burst(scratchVec, 24, '#ff7828', 11, 6, 0.55);
            hud.showToast(isFinisher ? 'FINISHER K.O.! +380' : 'BRUISER K.O.! +300', 'boost', 0.9);
            recordMission('enemies', 1);
            damageBoss(Math.round(20 * hDef.strikeMult), 'BRUISER K.O.');
          } else {
            particles.burst(scratchVec, 14, '#ffe066', 9, 4.5, 0.4);
            hud.showToast('ARMOR CRACK! HIT AGAIN!', 'boss', 0.72);
            addSuper(8);
          }
          continue;
        }

        obs.smashed = true;
        if (obs.mesh) obs.mesh.visible = false;
        if (obs.type === 'zombie') {
          addScore(isFinisher ? 280 : 220); addNitro(14); addSuper(12);
          audio.zombieSmash();
          particles.burst(scratchVec, 20, '#62f07a', 10, 5.5, 0.5);
          hud.showToast(isFinisher ? 'FINISHER! +280' : 'ZOMBIE SLASHED! +220', 'boost', 0.8);
          recordMission('enemies', 1);
          damageBoss(Math.round((isFinisher ? 22 : 16) * hDef.strikeMult), 'SLASH');
        } else if (obs.type === 'drone') {
          addScore(260); addNitro(16); addSuper(14);
          audio.droneZap();
          particles.burst(scratchVec, 20, '#44d8ff', 11, 5.8, 0.5);
          hud.showToast('DRONE ZAPPED! +260', 'checkpoint', 0.85);
          recordMission('enemies', 1);
          damageBoss(Math.round(16 * hDef.strikeMult), 'ZAP');
        } else {
          addScore(180); addNitro(12); addSuper(10);
          audio.smash();
          particles.burst(scratchVec, 20, '#ff8a24', 11, 6, 0.5);
          hud.showToast('BOMB DEFUSED! +180', 'checkpoint', 0.85);
          damageBoss(Math.round(10 * hDef.strikeMult));
        }
      }
    }

    if (world.boss && world.boss.active && !world.boss.defeated) {
      const isCrit = world.boss.weakSpotActive;
      state.hitstopTimer = Math.max(state.hitstopTimer, isCrit ? 0.055 : 0.032);
      const baseDmg = isCrit ? 24 : isFinisher ? 18 : 11;
      damageBoss(Math.round(baseDmg * hDef.strikeMult), isCrit ? 'CRIT!' : isFinisher ? 'FINISHER!' : 'SLASH');
      addSuper(isCrit ? 18 : 8);
      if (isCrit) {
        world.boss.weakSpotActive = false;
        world.boss.weakSpotTimer = 0;
        world.boss.weakSpotCooldown = 5.2;
      }
      hitSomething = true;
    }

    if (hitSomething) input.vibrate([26, 18, 32]);
  }

  function triggerHornNow(): void {
    if (state.hornCooldown > 0) return;
    state.hornCooldown = 0.38;
    const vDef = getVehicleDef(progression.selectedVehicle);
    if (vDef.hornStyle === 'bell') audio.bellHorn();
    else if (vDef.hornStyle === 'rocket') audio.nitro();
    else audio.horn(false);

    player.triggerHornPulse();
    input.vibrate([14, 18, 14]);
    if (state.mode === 'playing' && world.honkNear(state.s, state.x)) {
      setTimeout(() => audio.horn(true), 240);
      hud.showToast('SIDE BHAI! +40', 'biome', 0.72);
      addScore(40);
    }
  }

  function applyAtmosphere(s: number): void {
    const atm = world.getBlendedAtmosphere(s);
    sky.setProgress(atm.skyProgress);

    const flash = state.lightningFlash;
    const fog = scene.fog as THREE.FogExp2;
    fog.color.copy(atm.fogColor);
    if (flash > 0.01) fog.color.lerp(new THREE.Color('#c8dcf8'), flash * 0.65);
    fog.density = atm.fogDensity;

    world.water.material.uniforms.uFogColor.value.copy(fog.color);
    world.water.material.uniforms.uFogDensity.value = atm.fogDensity;
    world.water.material.uniforms.uSunDir.value.copy(sky.sunDirection);

    pipeline.sunLight.color.copy(atm.sunColor);
    pipeline.sunLight.intensity = atm.sunIntensity + flash * 2.2;
    pipeline.hemiLight.color.copy(atm.hemiSky);
    pipeline.hemiLight.groundColor.copy(atm.hemiGround);
    pipeline.hemiLight.intensity = atm.hemiIntensity + flash * 1.1;
    pipeline.renderer.toneMappingExposure = atm.exposure + flash * 0.42;

    player.setHeadlightStrength(atm.headlight);
    particles.snowfall.visible = atm.snowfall > 0.08;
    particles.rainfall.visible = atm.rainfall > 0.08;
    hud.setRainOverlay(atm.rainfall);
    const segBiome = world.getSegmentAt(s).id;
    const isWetWake = segBiome === 'monsoon' || segBiome === 'london' || state.inWater;
    trail.setStyle(segBiome === 'snow' ? 'snow' : isWetWake ? 'wet' : 'dry');
    trail.mesh.visible = segBiome === 'snow' || isWetWake;
    hud.setBiome(atm.biome.label, atm.biome.timeLabel);
    hud.setLightning(flash * 0.48);
    if (state.mode === 'title') {
      hud.updateStats((s / world.trackLength) * 100, 0, false, state.nitroCharge);
    }
  }

  applyAtmosphere(state.s);

  function resetRun(play: boolean, useUrlStart = false): void {
    const vDef = getVehicleDef(progression.selectedVehicle);
    const hDef = getHeroDef(progression.selectedHero);
    applyCurrentLoadout();

    const startS = useUrlStart ? initialS : 18;
    state.mode = play ? 'playing' : 'title';
    state.paused = false;
    state.s = startS;
    state.totalDistance = 0;
    state.lap = 1;
    state.lapSpeedBonus = 0;
    state.maxHearts = progression.getEndlessHearts(vDef.stats.armor);
    state.hearts = state.maxHearts;
    state.laneIdx = 0;
    state.x = 0; state.targetX = 0; state.y = 0; state.vx = 0; state.vy = 0;
    state.speed = play ? BASE_CRUISE_SPEED + progression.getSpeedBonus(vDef.stats.speed) : 0;
    state.boostTimer = 0; state.nitroActive = 0;
    state.nitroCharge = progression.getStartingNitro();
    state.magnetTimer = 0;
    state.feverTimer = 0;
    state.feverStreak = 0;
    state.shieldActive = play ? hDef.startShield : false;
    state.peakY = 0;
    state.slowMoTimer = 0;
    state.hitstopTimer = 0;
    state.slideTimer = 0;
    state.strikeCooldown = 0;
    state.strikeCombo = 0;
    state.strikeComboTimer = 0;
    state.superCharge = 0;
    state.speedMile35 = false;
    state.speedMile70 = false;
    state.lastSpeedBonus = 0;
    state.lightningTimer = 3.5; state.lightningFlash = 0;
    state.timer = 0; state.score = 0;
    state.coins = 0; state.bottles = 0; state.runCash = 0;
    state.bottleCombo = 0; state.bottleComboTimer = 0;
    state.comboPoints = 0; state.comboPointsTimer = 0;
    state.boostCount = 0; state.crashCount = 0; state.lastStars = 0;
    state.checkpointS = startS;
    state.lastSegId = world.getSegmentAt(startS).id;
    state.invulnTimer = 0; state.crashTimer = 0;
    state.shakeTimer = 0; state.crashFlash = 0; state.squash = 0;
    state.inWater = false; state.steerTilt = 0; state.coyoteTimer = 0; state.hornCooldown = 0;

    world.resetCollectibles();
    world.resetTraffic();
    world.resetRampsFrom(0);
    world.checkpoints.forEach((cp, idx) => {
      cp.reached = cp.s <= startS;
      const col = cp.reached ? '#1eb96d' : ['#52c41a', '#ff9922', '#9c6ade', '#55b4ff'][idx % 4];
      cp.bannerMat?.color.set(col);
      cp.bannerMat?.emissive.set(col);
      cp.flagMat?.color.set(col);
      cp.flagMat?.emissive.set(col);
    });
    player.visual.rotation.set(0, 0, 0);
    player.setShieldVisible(state.shieldActive, 0);
    player.setMagnetVisible(false, 0);
    trail.reset();
    hud.resetProgress();
    hud.setBossStatus(false);
    hud.setStrikeState(true, 0);
    hud.setSuperPct(0);
    if (isEndless) hud.setEndlessStats(state.hearts, state.maxHearts, state.lap, 0);
    world.checkpoints.forEach((cp, idx) => { if (cp.reached) hud.markCheckpoint(idx); });
    applyAtmosphere(state.s);
    hud.setMode(state.mode);
    if (play && !isEndless && levelMeta.introLine) {
      hud.showStoryLine(levelMeta.introLine, 3.1);
    }
    if (play && hDef.startShield) {
      hud.showToast(`${hDef.name}: SHIELD ON!`, 'checkpoint', 1.1);
    }
  }

  function startGame(useUrlStart = initialS > 6): void {
    audio.unlock();
    hud.setGarageOpen(false);
    resetRun(true, useUrlStart);
    audio.jump();
    input.vibrate(20);
  }

  function consumeShieldSave(): void {
    state.shieldActive = false;
    state.invulnTimer = 1.5 + progression.getInvulnBonus();
    state.shakeTimer = 0.22;
    audio.shieldBreak();
    input.vibrate([25, 18, 35]);
    hud.showToast('SHIELD SAVED!', 'bonus', 0.95);
    const f = world.spline.getFrameInto(state.s, scratchFrame);
    scratchVec.copy(f.pos).addScaledVector(f.right, state.x).addScaledVector(f.up, state.y + 1.0);
    particles.burst(scratchVec, 24, '#66e0ff', 9.5, 5.5, 0.55);
    particles.burst(scratchVec, 12, '#ffe066', 7.5, 4.0, 0.45);
  }

  function triggerCrash(hitObs?: { type: string; smashed?: boolean; mesh?: THREE.Object3D }): void {
    state.crashCount += 1;
    state.feverStreak = 0;
    state.strikeCombo = 0;
    state.comboPoints = 0;
    if (isEndless) {
      state.hearts -= 1;
      state.bottleCombo = 0;
      state.shakeTimer = 0.34;
      state.crashFlash = 0.85;
      audio.crash();
      input.vibrate([40, 28, 55]);
      if (hitObs && hitObs.type !== 'wall') {
        hitObs.smashed = true;
        if (hitObs.mesh) hitObs.mesh.visible = false;
      }
      const f = world.spline.getFrameInto(state.s, scratchFrame);
      scratchVec.copy(f.pos).addScaledVector(f.right, state.x).addScaledVector(f.up, state.y + 0.8);
      particles.burst(scratchVec, 20, '#ff5c4d', 9, 5, 0.55);
      hud.setEndlessStats(state.hearts, state.maxHearts, state.lap, state.totalDistance / 1000);
      hud.setScoreRank(state.score, 'D');
      if (state.hearts <= 0) {
        triggerFinish();
        return;
      }
      state.invulnTimer = 2.0 + progression.getInvulnBonus();
      hud.showToast(`CRASH! ${state.hearts} LEFT`, 'crash', 0.95);
      return;
    }

    state.mode = 'crashed';
    state.crashTimer = 0.72;
    state.shakeTimer = 0.34;
    state.crashFlash = 0.95;
    state.boostTimer = 0;
    state.nitroActive = 0;
    state.slideTimer = 0;
    state.bottleCombo = 0;
    state.vy = 5.6;
    state.speed = 6;
    audio.crash();
    input.vibrate([40, 30, 60]);
    const f = world.spline.getFrameInto(state.s, scratchFrame);
    scratchVec.copy(f.pos).addScaledVector(f.right, state.x).addScaledVector(f.up, state.y + 0.8);
    particles.burst(scratchVec, 24, '#f5c84b', 9, 5, 0.55);
    particles.burst(scratchVec, 16, '#eef5fc', 8, 4, 0.6);
    hud.showToast(state.checkpointS > 20 ? 'CHECKPOINT' : 'CRASH! RETRY', 'crash', 0.9);
    hud.setScoreRank(state.score, 'D');
    trail.push(f, state.x, state.y, true);
  }

  function respawnAtCheckpoint(): void {
    const vDef = getVehicleDef(progression.selectedVehicle);
    state.mode = 'playing';
    state.s = state.checkpointS;
    state.laneIdx = 0;
    state.x = 0; state.targetX = 0; state.y = 0.2; state.vx = 0; state.vy = 0;
    state.speed = BASE_CRUISE_SPEED + progression.getSpeedBonus(vDef.stats.speed);
    state.invulnTimer = 1.25 + progression.getInvulnBonus();
    state.boostTimer = 0; state.nitroActive = 0; state.slideTimer = 0; state.inWater = false; state.crashFlash = 0;
    state.peakY = 0;
    player.visual.rotation.set(0, 0, 0);
    world.resetRampsFrom(state.checkpointS - 5);
    world.clearBossBombs();
    trail.push(world.spline.getFrameInto(state.s, scratchFrame), 0, 0, true);
  }

  function triggerFinish(): void {
    state.mode = 'finished';
    audio.finish();
    input.vibrate([30, 40, 30, 40, 80]);
    let isNewBest = false;
    const scoreBonus = Math.floor(state.score / 18);
    const totalEarned = state.runCash + scoreBonus;
    state.runCash = 0;
    progression.addCash(totalEarned);
    progression.save();

    if (state.score > state.bestScore) {
      state.bestScore = Math.floor(state.score);
      localStorage.setItem(BEST_SCORE_KEY(levelId, isEndless), String(state.bestScore));
      isNewBest = true;
    }

    const totalPickups = state.coins;
    if (isEndless) {
      if (state.totalDistance > state.bestDist) {
        state.bestDist = state.totalDistance;
        localStorage.setItem(ENDLESS_DIST_KEY, state.bestDist.toFixed(1));
        isNewBest = true;
      }
      hud.showFinish(
        state.totalDistance, state.bestDist, state.score, state.bestScore,
        isNewBest, totalPickups, 0, totalEarned, true, state.lap, false
      );
      return;
    }

    const t = state.timer;
    if (state.bestTime === 0 || t < state.bestTime) {
      state.bestTime = t;
      localStorage.setItem(BEST_TIME_KEY(levelId), t.toFixed(3));
    }
    const twoStarScore = world.trackLength * 2.2;
    const threeStarScore = world.trackLength * 3.6;
    let stars = 1;
    if (state.score >= twoStarScore || totalPickups >= 45) stars = 2;
    if (state.score >= threeStarScore && state.crashCount <= 1) stars = 3;
    state.lastStars = stars;
    if (stars > bestStarsByLevel[levelId]) {
      bestStarsByLevel[levelId] = stars;
      localStorage.setItem(STARS_KEY(levelId), String(stars));
    }
    hud.showFinish(
      t, state.bestTime, state.score, state.bestScore,
      isNewBest, totalPickups, stars, totalEarned, false, 1, Boolean(world.boss?.defeated)
    );
    const f = world.spline.getFrameInto(state.s, scratchFrame);
    scratchVec.copy(f.pos).addScaledVector(f.right, state.x).addScaledVector(f.up, state.y + 1.8);
    ['#f5c84b', '#e03131', '#1eb96d', '#1969c7', '#ffffff'].forEach((col) => {
      particles.burst(scratchVec, 14, col, 10, 8, 1.3);
    });
  }

  function stepPhysics(dt: number): void {
    const vDef = getVehicleDef(progression.selectedVehicle);
    const hDef = getHeroDef(progression.selectedHero);

    if (state.hornCooldown > 0) state.hornCooldown = Math.max(0, state.hornCooldown - dt);
    if (state.slideTimer > 0) state.slideTimer = Math.max(0, state.slideTimer - dt);
    if (state.strikeCooldown > 0) {
      state.strikeCooldown = Math.max(0, state.strikeCooldown - dt);
      if (state.strikeCooldown === 0) hud.setStrikeState(true, state.strikeCombo);
    }
    if (state.strikeComboTimer > 0) {
      state.strikeComboTimer = Math.max(0, state.strikeComboTimer - dt);
      if (state.strikeComboTimer === 0) {
        state.strikeCombo = 0;
        hud.setStrikeState(state.strikeCooldown === 0, 0);
      }
    }

    if (state.mode === 'playing') {
      state.timer += dt;
      if (state.crashFlash > 0) state.crashFlash = Math.max(0, state.crashFlash - dt * 2.4);

      const handleMult = progression.getHandlingBonus(vDef.stats.handling);
      if (steerMode === 'lane') {
        const ld = input.consumeLaneDelta();
        if (ld !== 0) {
          state.laneIdx = Math.max(-1, Math.min(1, state.laneIdx + ld));
          state.targetX = state.laneIdx * LANE_WIDTH;
          input.vibrate(8);
        }
      } else {
        const kDir = input.keyDirection();
        if (kDir !== 0) {
          state.targetX = Math.max(-PLAYER_LIMIT_X, Math.min(PLAYER_LIMIT_X, state.targetX + kDir * 16.5 * handleMult * dt));
        }
      }

      const force = (state.targetX - state.x) * (130 * handleMult) - state.vx * 21.5;
      state.vx += force * dt;
      state.x += state.vx * dt;
      if (state.x < -PLAYER_LIMIT_X) { state.x = -PLAYER_LIMIT_X; state.targetX = state.x; state.vx = 0; }
      if (state.x > PLAYER_LIMIT_X) { state.x = PLAYER_LIMIT_X; state.targetX = state.x; state.vx = 0; }

      const kDirNow = input.keyDirection();
      const targetTilt = Math.max(-1, Math.min(1, state.vx * 0.085 + kDirNow * 0.15));
      state.steerTilt = THREE.MathUtils.lerp(state.steerTilt, targetTilt, 1 - Math.exp(-14 * dt));

      if (state.y <= 0.04 && state.vy <= 0.1) state.coyoteTimer = 0.09;
      else state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);

      if (input.consumeJump() && state.coyoteTimer > 0) {
        const jumpMult = progression.getJumpBonus(vDef.stats.jump, hDef.jumpMult);
        state.vy = JUMP_VY * jumpMult;
        state.coyoteTimer = 0;
        state.slideTimer = 0;
        state.squash = 0.16;
        audio.jump();
        input.vibrate(14);
        const jf = world.spline.getFrameInto(state.s, scratchFrame);
        scratchVec.copy(jf.pos).addScaledVector(jf.right, state.x).addScaledVector(jf.up, 0.2);
        particles.burst(scratchVec, 8, world.getSegmentAt(state.s).id === 'snow' ? '#eef5fc' : '#e6d8be', 4.5, 2.0, 0.35);
      }

      if (input.consumeSlide()) {
        state.slideTimer = 0.62;
        if (state.y > 0.25) state.vy = Math.min(state.vy, -18);
        audio.slide();
        input.vibrate(10);
      }

      if (input.consumeStrike()) triggerStrikeNow();
      if (input.consumeSuper()) triggerSuperNow();
      if (input.consumeHorn()) triggerHornNow();

      if (input.consumeNitro() && state.nitroCharge >= 30 && state.nitroActive <= 0) {
        state.nitroActive = 1.9 + (state.nitroCharge / 100) * 0.9;
        state.nitroCharge = Math.max(0, state.nitroCharge - 35);
        state.shakeTimer = 0.16;
        audio.nitro();
        input.vibrate([25, 20, 45]);
        hud.showToast('NITRO OVERDRIVE!', 'boost', 1.0);
        if (world.boss && world.boss.active && !world.boss.defeated) {
          const isCrit = world.boss.weakSpotActive;
          damageBoss(Math.round((isCrit ? 24 : 16) * hDef.strikeMult), isCrit ? 'NITRO CRIT!' : 'NITRO');
          if (isCrit) {
            world.boss.weakSpotActive = false;
            world.boss.weakSpotTimer = 0;
            world.boss.weakSpotCooldown = 5.0;
          }
        }
      }

      if (state.nitroActive > 0) {
        state.nitroActive = Math.max(0, state.nitroActive - dt);
        state.nitroCharge = Math.max(0, state.nitroCharge - dt * 15);
      }
      if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
      if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - dt);
      if (state.feverTimer > 0) state.feverTimer = Math.max(0, state.feverTimer - dt);
      if (state.bottleComboTimer > 0) {
        state.bottleComboTimer = Math.max(0, state.bottleComboTimer - dt);
        if (state.bottleComboTimer === 0) state.bottleCombo = 0;
      }
      if (state.comboPointsTimer > 0) {
        state.comboPointsTimer = Math.max(0, state.comboPointsTimer - dt);
        if (state.comboPointsTimer === 0) {
          state.comboPoints = Math.max(0, state.comboPoints - 220);
          hud.setScoreRank(state.score, getRank(state.comboPoints));
        }
      }

      const curBiomeNow = world.getSegmentAt(state.s).id;
      if (curBiomeNow === 'monsoon') {
        state.lightningTimer -= dt;
        if (state.lightningTimer <= 0) {
          state.lightningTimer = 5.2 + Math.random() * 5.8;
          state.lightningFlash = 1.0;
          audio.thunder();
        }
      }
      if (state.lightningFlash > 0) state.lightningFlash = Math.max(0, state.lightningFlash - dt * 2.8);

      let nowInWater = false;
      for (let i = 0; i < world.riverRanges.length; i++) {
        const rr = world.riverRanges[i];
        if (state.s >= rr.start && state.s <= rr.end && state.y < 0.35) { nowInWater = true; break; }
      }
      if (nowInWater && !state.inWater) {
        audio.splash(); input.vibrate(28);
        hud.showToast('RIVER SPLASH', 'water', 0.72);
      }
      state.inWater = nowInWater;

      const progress01 = Math.min(1, Math.max(0, state.s / world.trackLength));
      const progressSpeed = isEndless ? 0 : progress01 * 11.0;
      if (!isEndless && !state.speedMile35 && progress01 >= 0.35) {
        state.speedMile35 = true;
        hud.showToast('SPEED UP! 35%', 'boost', 1.0);
      }
      if (!isEndless && !state.speedMile70 && progress01 >= 0.7) {
        state.speedMile70 = true;
        hud.showToast('MAX PACE! 70%', 'boss', 1.1);
      }
      const speedBonus = progression.getSpeedBonus(vDef.stats.speed) + state.lapSpeedBonus + progressSpeed;
      state.lastSpeedBonus = speedBonus;
      const isNitro = state.nitroActive > 0;
      const isRampBoost = state.boostTimer > 0;
      const targetSpeed = isNitro
        ? BASE_NITRO_SPEED + speedBonus
        : isRampBoost
          ? RAMP_BOOST_SPEED + speedBonus
          : (nowInWater && !vDef.ignoresPuddles ? BASE_CRUISE_SPEED * 0.9 : BASE_CRUISE_SPEED) + speedBonus;
      const speedRate = targetSpeed > state.speed ? 3.8 : 2.1;
      state.speed = THREE.MathUtils.lerp(state.speed, targetSpeed, 1 - Math.exp(-speedRate * dt));
      const dsMove = state.speed * dt;
      state.s += dsMove;
      state.totalDistance += dsMove;
      state.score += dsMove * (isNitro ? 2.4 : 1.1);

      // Boss fight phase
      if (world.boss && !world.boss.defeated) {
        const b = world.boss;
        if (!b.active && state.s >= b.startS) {
          b.active = true;
          b.bombCooldown = 2.0;
          b.weakSpotCooldown = 3.5;
          hud.setBossStatus(true, b.name, 100, false);
          if (levelMeta.bossLine) hud.showStoryLine(levelMeta.bossLine, 3.0);
        }
        if (b.active) {
          damageBoss(dt * 1.9);
          b.bombCooldown -= dt;
          if (b.bombCooldown <= 0 && state.s + 46 < b.endS) {
            b.bombCooldown = 2.5 + Math.random() * 0.8;
            const offset = (Math.random() - 0.5) * 1.8;
            const bx = Math.max(-PLAYER_LIMIT_X + 1.4, Math.min(PLAYER_LIMIT_X - 1.4, state.x + offset));
            world.spawnBossBomb(state.s + 40 + Math.random() * 8, bx);
          }
          if (b.weakSpotActive) {
            b.weakSpotTimer -= dt;
            if (b.weakSpotTimer <= 0) {
              b.weakSpotActive = false;
              b.weakSpotCooldown = 4.6;
              hud.setBossStatus(true, b.name, (b.hp / b.maxHp) * 100, false);
            }
          } else {
            b.weakSpotCooldown -= dt;
            if (b.weakSpotCooldown <= 0) {
              b.weakSpotActive = true;
              b.weakSpotTimer = 3.2;
              hud.setBossStatus(true, b.name, (b.hp / b.maxHp) * 100, true);
              hud.showToast('STRIKE NOW! ⚔️', 'boss', 1.0);
            }
          }
        }
      }

      const wasAir = state.y > 0.06;
      if (state.y > 0 || state.vy > 0) {
        state.vy -= GRAVITY * dt;
        state.y += state.vy * dt;
        if (state.y > state.peakY) state.peakY = state.y;
        if (state.y <= 0) {
          state.y = 0;
          if (wasAir && state.vy < -5) {
            state.squash = Math.min(0.28, Math.abs(state.vy) * 0.015);
            audio.land(); input.vibrate(18);
            const lf = world.spline.getFrameInto(state.s, scratchFrame);
            scratchVec.copy(lf.pos).addScaledVector(lf.right, state.x).addScaledVector(lf.up, 0.2);
            particles.burst(scratchVec, 12, curBiomeNow === 'snow' ? '#e8f1fa' : '#d8ccb8', 6.0, 2.2, 0.42);
            if (state.peakY >= 3.25) {
              addNitro(14); addScore(150); addSuper(8);
              hud.showToast('BIG AIR! +150', 'bonus', 0.95);
            }
          }
          state.peakY = 0;
          state.vy = 0;
        }
      }

      // Power-ups: Magnet, Shield, Surge (2× Coin Fever)
      for (let i = 0; i < world.powerups.length; i++) {
        const pu = world.powerups[i];
        if (pu.collected) continue;
        if (Math.abs(state.s - pu.s) > 2.2 || Math.abs(state.x - pu.x) > 1.75) continue;
        pu.collected = true; pu.mesh.visible = false;
        audio.powerup(); input.vibrate([16, 12, 22]);
        if (pu.type === 'magnet') {
          const dur = progression.getMagnetDuration();
          state.magnetTimer = dur;
          hud.showToast(`MAGNET! ${dur.toFixed(dur % 1 === 0 ? 0 : 1)}s`, 'bonus', 1.0);
          particles.burst(pu.basePos, 16, '#ff66a8', 6.8, 3.8, 0.48);
        } else if (pu.type === 'surge') {
          activateFever();
          particles.burst(pu.basePos, 18, '#ffd43b', 8, 4.4, 0.52);
        } else {
          state.shieldActive = true;
          hud.showToast('SHIELD READY!', 'checkpoint', 1.0);
          particles.burst(pu.basePos, 16, '#66e0ff', 6.8, 3.8, 0.48);
        }
      }

      // Coins-only economy: Gold Coin (₹1) & Bonus Diamond (₹25) + 2× Coin Fever
      const magnetActive = state.magnetTimer > 0;
      if (magnetActive) {
        const bf = world.spline.getFrameInto(state.s, scratchFrame);
        scratchVec.copy(bf.pos).addScaledVector(bf.right, state.x).addScaledVector(bf.up, state.y + 0.95);
      }
      const feverMult = state.feverTimer > 0 ? 2 : 1;
      for (let i = 0; i < world.bottles.length; i++) {
        const b = world.bottles[i];
        if (b.collected) continue;
        const dS = b.s - state.s;
        if (magnetActive && dS > -2 && dS < 18 && Math.abs(b.x - state.x) < 9.5) {
          const pull = 1 - Math.exp(-11.5 * dt);
          b.s = THREE.MathUtils.lerp(b.s, state.s, pull);
          b.x = THREE.MathUtils.lerp(b.x, state.x, pull);
          b.y = THREE.MathUtils.lerp(b.y, state.y + 0.95, pull);
          b.basePos.lerp(scratchVec, pull);
        }
        if (Math.abs(state.s - b.s) > (magnetActive ? 2.4 : 1.85)) continue;
        if (Math.abs(state.x - b.x) > (magnetActive ? 2.0 : 1.45)) continue;
        if (!magnetActive && Math.abs(state.y + 0.85 - b.y) > 1.65) continue;
        b.collected = true; b.mesh.visible = false;

        const val = b.value * feverMult;
        state.runCash += val;
        state.bottleCombo = Math.min(5, state.bottleCombo + 1);
        state.bottleComboTimer = progression.getComboGrace(vDef.stats.armor) + 1.0;

        if (b.kind === 'diamond') {
          state.coins += 5;
          audio.diamond();
          addNitro(16); addScore(b.scoreVal); addSuper(9);
          hud.showToast(`DIAMOND! +₹${val}`, 'bonus', 0.95);
          particles.burst(b.basePos, 14, '#5ae8ff', 6.5, 4.0, 0.45);
        } else {
          state.coins += 1;
          audio.coin(state.bottleCombo);
          addNitro(4); addScore(b.scoreVal); addSuper(2.2);
          particles.burst(b.basePos, 5, '#ffd942', 4.0, 2.5, 0.25);
        }

        input.vibrate(b.kind === 'diamond' ? 16 : 8);
        hud.setCoins(state.coins);
        recordMission('coins', b.value);

        if (state.feverTimer <= 0) {
          state.feverStreak += 1;
          if (state.feverStreak >= 25) activateFever();
        }
        if (world.boss?.active && !world.boss.defeated && b.kind === 'diamond') damageBoss(6);
      }

      // Boost Ramps
      for (const r of world.ramps) {
        if (r.triggered) continue;
        const ds = state.s - r.s;
        if (Math.abs(ds) < r.length * 0.52 && Math.abs(state.x - r.x) < r.halfW + BIKE_HALF_WIDTH && state.y < r.height + 0.9) {
          const prog = Math.min(1, Math.max(0, (ds + r.length * 0.5) / r.length));
          if (state.y < prog * r.height) state.y = prog * r.height;
          if (prog > 0.56) {
            r.triggered = true;
            state.vy = r.launchVy * progression.getJumpBonus(vDef.stats.jump, hDef.jumpMult);
            state.boostTimer = 1.85;
            state.boostCount += 1;
            addNitro(14); addScore(100); addSuper(6);
            audio.boost(); input.vibrate([20, 20, 35]);
            hud.showToast(r.label || 'BOOST!', 'boost', 0.9);
            const rf = world.spline.getFrameInto(state.s, scratchFrame);
            scratchVec.copy(rf.pos).addScaledVector(rf.right, state.x).addScaledVector(rf.up, state.y + 0.45);
            particles.burst(scratchVec, 18, '#f5c84b', 8, 4.5, 0.5);
            recordMission('ramps', 1);
            damageBoss(Math.round(18 * hDef.strikeMult), 'RAMP SHOT');
          }
        }
      }

      // Obstacles, Traffic, Road Hazards & Enemies
      const isSliding = state.slideTimer > 0;
      if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
      else {
        for (const obs of world.obstacles) {
          if (obs.smashed) continue;
          const ds = Math.abs(state.s - obs.s);
          const dx = Math.abs(state.x - obs.x);

          // Speed breaker & wet puddle road mechanics (Chakra Disk hovers cleanly above!)
          if (obs.type === 'speedbump') {
            if (ds < obs.halfL + 0.6 && dx < obs.halfW + BIKE_HALF_WIDTH && !obs.clearedGiven) {
              obs.clearedGiven = true;
              if (vDef.ignoresPuddles) continue;
              if (state.y < 0.25) {
                state.vy = Math.max(state.vy, 5.2);
                state.shakeTimer = Math.max(state.shakeTimer, 0.1);
                audio.land();
              } else {
                addNitro(6); addScore(60);
              }
            }
            continue;
          }
          if (obs.type === 'puddle') {
            if (ds < obs.halfL + 0.8 && dx < obs.halfW + BIKE_HALF_WIDTH && state.y < 0.22 && !vDef.ignoresPuddles) {
              state.speed = Math.max(16, state.speed * (1 - 0.8 * dt));
              if (!obs.clearedGiven) {
                obs.clearedGiven = true;
                audio.splash();
                const pf2 = world.spline.getFrameInto(state.s, scratchFrame);
                scratchVec.copy(pf2.pos).addScaledVector(pf2.right, state.x).addScaledVector(pf2.up, 0.2);
                particles.burst(scratchVec, 10, '#a8e0ff', 7.5, 3.2, 0.4);
              }
            }
            continue;
          }

          if (
            !obs.nearMissGiven &&
            (obs.type === 'auto' || obs.type === 'truck' || obs.type === 'bus' || obs.type === 'car' || obs.type === 'scooter' || obs.type === 'zombie' || obs.type === 'bruiser') &&
            ds < obs.halfL + 0.5 &&
            dx > obs.halfW + BIKE_HALF_WIDTH &&
            dx < obs.halfW + BIKE_HALF_WIDTH + 1.35 &&
            state.y < 1.2
          ) {
            obs.nearMissGiven = true;
            addNitro(18); addScore(150); addSuper(10);
            audio.nearMiss(); input.vibrate(18);
            hud.showToast('CLOSE CALL! +150', 'bonus', 0.78);
            recordMission('nearMiss', 1);
            const nf = world.spline.getFrameInto(state.s, scratchFrame);
            scratchVec.copy(nf.pos).addScaledVector(nf.right, (state.x + obs.x) * 0.5).addScaledVector(nf.up, 0.9);
            particles.burst(scratchVec, 12, '#ffcf4d', 8.5, 3.2, 0.34);
          }

          if (ds > obs.halfL + 0.65 || dx > obs.halfW + BIKE_HALF_WIDTH) continue;

          // Shatterable frosted London rooftop windows: crash straight through for glass-shard burst & bonus!
          if (obs.type === 'window') {
            obs.smashed = true;
            if (obs.mesh) obs.mesh.visible = false;
            state.shakeTimer = 0.16;
            const wf = world.spline.getFrameInto(obs.s, scratchAhead);
            scratchVec.copy(wf.pos).addScaledVector(wf.right, obs.x).addScaledVector(wf.up, 1.8);
            particles.burst(scratchVec, 24, '#bcecff', 11.5, 4.5, 0.58);
            particles.burst(scratchVec, 14, '#ffffff', 9.0, 5.5, 0.48);
            audio.shieldBreak();
            input.vibrate([18, 12, 22]);
            addScore(180); addNitro(12); addSuper(9);
            hud.showToast('SHATTER! +180', 'bonus', 0.85);
            continue;
          }

          // Slide-under hazards: Overhead Laser Gate & Hovering Syndicate Drone!
          if (obs.type === 'overhead' || obs.type === 'drone') {
            if (isSliding && state.y < 0.55) {
              if (!obs.clearedGiven) {
                obs.clearedGiven = true;
                addScore(obs.type === 'drone' ? 160 : 140); addNitro(10); addSuper(10);
                audio.bonus();
                hud.showToast(obs.type === 'drone' ? 'DRONE SLIDE! +160' : 'SLIDE! +140', 'checkpoint', 0.72);
              }
              continue;
            }
            if (state.y >= obs.clearH - 0.1) continue;
            if (isNitro && obs.type === 'drone') {
              obs.smashed = true; if (obs.mesh) obs.mesh.visible = false;
              addScore(240); audio.droneZap(); recordMission('enemies', 1);
              hud.showToast('DRONE SMASH! +240', 'boost', 0.8);
              continue;
            }
            if (state.shieldActive) {
              if (obs.type === 'drone') { obs.smashed = true; if (obs.mesh) obs.mesh.visible = false; }
              consumeShieldSave();
              break;
            }
            triggerCrash(obs);
            break;
          }

          if (state.y < obs.clearH - 0.16) {
            if (isNitro && (obs.type === 'barricade' || obs.type === 'hay' || obs.type === 'pumpkin' || obs.type === 'zombie' || obs.type === 'bruiser' || obs.type === 'bomb')) {
              obs.smashed = true; if (obs.mesh) obs.mesh.visible = false;
              state.shakeTimer = 0.2;
              const sf = world.spline.getFrameInto(obs.s, scratchAhead);
              scratchVec.copy(sf.pos).addScaledVector(sf.right, obs.x).addScaledVector(sf.up, 1.0);
              if (obs.type === 'zombie' || obs.type === 'bruiser') {
                addScore(obs.type === 'bruiser' ? 280 : 200);
                addSuper(12);
                audio.zombieSmash(); input.vibrate([24, 15, 30]);
                hud.showToast(obs.type === 'bruiser' ? 'BRUISER K.O.! +280' : 'ZOMBIE K.O.! +200', 'boost', 0.8);
                particles.burst(scratchVec, 22, obs.type === 'bruiser' ? '#ff7828' : '#62f07a', 10, 6, 0.55);
                recordMission('enemies', 1);
                damageBoss(Math.round(18 * hDef.strikeMult), 'K.O.');
              } else {
                addScore(obs.type === 'bomb' ? 180 : 120); audio.smash(); input.vibrate([20, 15, 25]);
                hud.showToast(obs.type === 'bomb' ? 'BOMB SMASH! +180' : 'SMASH! +120', 'boost', 0.7);
                particles.burst(scratchVec, 20, '#f5c84b', 10, 6, 0.55);
                damageBoss(Math.round(14 * hDef.strikeMult), 'SMASH');
              }
            } else if (state.shieldActive) {
              if (obs.type !== 'wall') { obs.smashed = true; if (obs.mesh) obs.mesh.visible = false; }
              consumeShieldSave();
              break;
            } else {
              triggerCrash(obs);
              break;
            }
          } else if (!obs.clearedGiven && (obs.type === 'auto' || obs.type === 'truck' || obs.type === 'bus' || obs.type === 'car' || obs.type === 'scooter' || obs.type === 'zombie' || obs.type === 'bruiser' || obs.type === 'tractor' || obs.type === 'barricade' || obs.type === 'bomb')) {
            obs.clearedGiven = true; addNitro(16); addSuper(8); audio.bonus();
            if (obs.type === 'bus') { addScore(320); hud.showToast('BUS CLEARED! +320', 'bonus', 1.15); }
            else if (obs.type === 'truck') { addScore(300); hud.showToast('TRUCK CLEARED! +300', 'bonus', 1.15); damageBoss(14, 'TRUCK LEAP'); }
            else if (obs.type === 'car') { addScore(220); hud.showToast('CAR CLEARED! +220', 'bonus', 1.0); }
            else if (obs.type === 'tractor') { addScore(250); hud.showToast('TRACTOR CLEARED! +250', 'bonus', 1.15); }
            else if (obs.type === 'zombie' || obs.type === 'bruiser') { addScore(180); hud.showToast('ENEMY LEAP! +180', 'bonus', 0.9); damageBoss(10); }
            else if (obs.type === 'bomb') { addScore(160); hud.showToast('BOMB LEAP! +160', 'bonus', 0.85); }
            else if (obs.type === 'auto') { addScore(180); hud.showToast('AUTO CLEARED! +180', 'bonus', 0.95); }
            else if (obs.type === 'scooter') { addScore(160); hud.showToast('SCOOTER CLEARED! +160', 'bonus', 0.9); }
            else { addScore(100); hud.showToast('CLEAN JUMP!', 'bonus', 0.7); }
          }
        }
      }

      world.checkpoints.forEach((cp, idx) => {
        if (!cp.reached && state.s >= cp.s) {
          cp.reached = true; state.checkpointS = cp.s;
          cp.bannerMat?.color.set('#1eb96d'); cp.bannerMat?.emissive.set('#14804a');
          cp.flagMat?.color.set('#1eb96d'); cp.flagMat?.emissive.set('#14804a');
          flushRunCash();
          hud.markCheckpoint(idx); audio.checkpoint(); input.vibrate(25);
        }
      });

      const curSeg = world.getSegmentAt(state.s);
      if (curSeg.id !== state.lastSegId) {
        state.lastSegId = curSeg.id;
        hud.showToast(`${curSeg.palette.label} · ${curSeg.palette.timeLabel}`, 'biome', 1.4);
      }

      if (state.s >= world.trackLength) {
        if (isEndless) {
          state.s -= world.trackLength;
          state.lap += 1;
          state.lapSpeedBonus = Math.min(12, (state.lap - 1) * 2.2);
          state.checkpointS = 0;
          state.runCash += 200;
          flushRunCash();
          addScore(500);
          audio.lap();
          input.vibrate([25, 20, 35]);
          world.resetCollectibles();
          world.resetTraffic();
          world.resetRampsFrom(0);
          world.checkpoints.forEach((cp) => { cp.reached = false; });
          hud.showToast(`LAP ${state.lap}! +₹200`, 'checkpoint', 1.4);
        } else {
          triggerFinish();
        }
      }
    } else if (state.mode === 'crashed') {
      state.crashTimer -= dt;
      state.crashFlash = Math.max(0, state.crashTimer / 0.72);
      state.s += state.speed * dt;
      state.speed *= Math.exp(-2.3 * dt);
      state.vy -= GRAVITY * dt;
      state.y = Math.max(0, state.y + state.vy * dt);
      player.visual.rotation.x -= dt * 7;
      player.visual.rotation.z += dt * 5;
      if (state.crashTimer <= 0) respawnAtCheckpoint();
    } else if (state.mode === 'finished') {
      state.s = isEndless
        ? (state.s + state.speed * dt) % world.trackLength
        : Math.min(world.totalLength - 12, state.s + state.speed * dt);
      state.speed *= Math.exp(-1.1 * dt);
      state.y = Math.max(0, state.y - dt * 10);
      player.visual.rotation.y += dt * 2.2;
    }

    state.squash *= Math.exp(-6.2 * dt);
  }

  const handleResize = (): void => {
    const rect = shell.getBoundingClientRect();
    pipeline.resize(rect.width, rect.height);
  };
  handleResize();
  new ResizeObserver(handleResize).observe(shell);
  window.addEventListener('resize', handleResize);
  hud.hideLoading();

  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  let camInit = false, lastTime = performance.now(), accumulator = 0, elapsed = 0;

  function loop(now: number): void {
    requestAnimationFrame(loop);
    const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (state.paused && !garageOpen) {
      pipeline.render(0, 0, 0);
      return;
    }

    if (state.hitstopTimer > 0 && !garageOpen) {
      state.hitstopTimer = Math.max(0, state.hitstopTimer - rawDt);
      pipeline.render(0.55, 0.7, 0.14);
      return;
    }

    if (state.mode === 'playing' && !state.paused && !garageOpen) {
      pipeline.stepAdaptiveDpr(rawDt);
    }

    const timeScale = state.slowMoTimer > 0 && !garageOpen ? 0.42 : 1.0;
    if (state.slowMoTimer > 0 && !garageOpen) state.slowMoTimer = Math.max(0, state.slowMoTimer - rawDt);
    const frameDt = rawDt * timeScale;
    elapsed += frameDt;

    if (!garageOpen && !state.paused) {
      if (state.mode === 'playing' && steerMode === 'drag') {
        const dragNorm = input.consumeDragNormalized();
        if (Math.abs(dragNorm) > 0) {
          const vDef = getVehicleDef(progression.selectedVehicle);
          state.targetX = Math.max(-PLAYER_LIMIT_X, Math.min(PLAYER_LIMIT_X, state.targetX + dragNorm * 15.2 * progression.getHandlingBonus(vDef.stats.handling)));
        }
      } else {
        input.consumeDragNormalized();
      }

      accumulator += frameDt;
      while (accumulator >= FIXED_DT) {
        stepPhysics(FIXED_DT);
        accumulator -= FIXED_DT;
      }
    }

    // Dedicated 3D Showroom Garage Stage vs Live Highway World
    garageStage.group.visible = garageOpen;
    world.group.visible = !garageOpen;
    sky.mesh.visible = !garageOpen;
    particles.points.visible = !garageOpen;
    player.shadowBlob.visible = !garageOpen;

    if (garageOpen) {
      if (!garageDragActive) garageYaw += rawDt * 0.55;
      garageStage.update(elapsed);
      scene.background = new THREE.Color('#060a14');
      (scene.fog as THREE.FogExp2).density = 0.015;
      (scene.fog as THREE.FogExp2).color.set('#081020');
      pipeline.sunLight.intensity = 1.6;
      pipeline.hemiLight.intensity = 0.45;
      pipeline.renderer.toneMappingExposure = 1.18;
      particles.snowfall.visible = false;
      particles.rainfall.visible = false;
      trail.mesh.visible = false;

      // Stand hero + vehicle cleanly flush on top of the glowing LED turntable pedestal (zero tire clip!)
      player.root.position.set(0, 0.248, 0);
      player.root.rotation.set(0, -garageYaw, 0);
      player.visual.rotation.set(0, 0, 0);
      player.setHeadlightStrength(0.85);
      player.updatePose(frameDt, 0, 0, 0, 0, 0, true, elapsed, false, 0, false);

      // Frame hero + vehicle + full LED turntable with generous headroom above the drawer
      camera.position.set(0, 2.22, 6.35);
      camera.lookAt(0, 0.45, 0);
      if (Math.abs(camera.fov - 46) > 0.1) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, 46, 1 - Math.exp(-8 * rawDt));
        camera.updateProjectionMatrix();
      }
      hud.tickToast(rawDt);
      pipeline.render(0, 0, 0);
      return;
    }

    scene.background = null;
    applyAtmosphere(state.s);
    hud.tickToast(rawDt);

    // CRITICAL v6 invariant: always getFrameInto before world.spline.place!
    const pf = world.spline.getFrameInto(state.s, scratchFrame);
    world.spline.place(player.root, state.s, state.x, state.y);
    if (!state.paused) {
      world.update(elapsed, frameDt, pf.pos, pf.fwd, state.s);
    }

    const boosting = state.boostTimer > 0 || state.nitroActive > 0;
    if (state.mode !== 'crashed' && state.mode !== 'finished') {
      player.updatePose(
        frameDt, state.steerTilt, state.vy, state.speed, state.squash,
        state.invulnTimer, state.mode === 'title', elapsed, boosting, state.y, state.slideTimer > 0
      );
    }
    player.setShieldVisible(state.shieldActive, elapsed);
    player.setMagnetVisible(state.magnetTimer > 0, elapsed);

    if (state.mode === 'playing' && !state.paused) {
      const curId = world.getSegmentAt(state.s).id;
      if (state.y < 0.14 && (Math.abs(state.vx) > 2.2 || state.inWater || boosting || curId === 'snow' || curId === 'monsoon' || curId === 'london' || state.slideTimer > 0)) {
        scratchVec.copy(pf.pos).addScaledVector(pf.right, state.x + (Math.random() - 0.5) * 0.3).addScaledVector(pf.fwd, -0.95).addScaledVector(pf.up, 0.18);
        if (state.inWater || curId === 'monsoon' || curId === 'london') {
          particles.spawn(scratchVec, { x: (Math.random() - 0.5) * 4.4, y: 2.6 + Math.random() * 3.2, z: (Math.random() - 0.5) * 2.8 }, '#a8e0ff', 0.42);
        } else if (boosting) {
          particles.spawn(scratchVec, { x: (Math.random() - 0.5) * 2.6, y: 1.4 + Math.random() * 2.0, z: (Math.random() - 0.5) * 2.0 }, state.nitroActive > 0 ? '#7cf5ff' : '#f5c84b', 0.3);
        } else if (state.slideTimer > 0) {
          particles.spawn(scratchVec, { x: (Math.random() - 0.5) * 3.0, y: 0.7 + Math.random() * 1.1, z: (Math.random() - 0.5) * 1.6 }, '#ffd266', 0.24);
        } else if (curId === 'snow') {
          particles.spawn(scratchVec, { x: -state.vx * 0.24, y: 1.1 + Math.random() * 1.5, z: (Math.random() - 0.5) * 1.4 }, '#eef5fc', 0.36);
        }
      }
      if (curId === 'snow' || curId === 'monsoon' || curId === 'london' || state.inWater) {
        state.trailTick += frameDt;
        if (state.trailTick >= 0.03) { state.trailTick = 0; trail.push(pf, state.x, state.y, false); }
      }
      hud.updateStats((state.s / world.trackLength) * 100, state.speed, boosting, state.nitroCharge);
      if (isEndless) hud.setEndlessStats(state.hearts, state.maxHearts, state.lap, state.totalDistance / 1000);
      hud.setScoreRank(state.score, getRank(state.comboPoints));
      hud.setPowerUps(state.magnetTimer, state.shieldActive, state.feverTimer);
    }

    player.shadowBlob.position.copy(pf.pos).addScaledVector(pf.right, state.x).addScaledVector(pf.up, 0.04);
    player.shadowBlob.quaternion.setFromUnitVectors(scratchZ, pf.up);
    const shS = Math.max(0.45, 1.0 - state.y * 0.09);
    player.shadowBlob.scale.set(0.62 * shS, 1.42 * shS, 1);

    const shadowSize = pipeline.getShadowMapSize();
    const shadowTexelWorld = (36 * 2) / shadowSize;
    const snapX = Math.round(pf.pos.x / shadowTexelWorld) * shadowTexelWorld;
    const snapY = Math.round(pf.pos.y / shadowTexelWorld) * shadowTexelWorld;
    const snapZ = Math.round(pf.pos.z / shadowTexelWorld) * shadowTexelWorld;
    pipeline.sunLight.target.position.set(snapX, snapY, snapZ);
    pipeline.sunLight.position.set(snapX, snapY, snapZ).addScaledVector(sky.sunDirection, 64);
    pipeline.sunLight.target.updateMatrixWorld();

    const backDist = state.mode === 'title' ? 5.9 : 6.7 + Math.max(0, state.speed - BASE_CRUISE_SPEED) * 0.06;
    const camHeight = state.mode === 'title' ? 2.75 : 3.35 + state.y * 0.34 - (state.slideTimer > 0 ? 0.38 : 0);
    const lookAhead = state.mode === 'title' ? 26 : 21 + state.speed * 0.16;
    const lookS = isEndless ? state.s + lookAhead : Math.min(world.totalLength, state.s + lookAhead);
    const fAhead = world.spline.getFrameInto(lookS, scratchAhead);

    scratchTargetPos.copy(pf.pos).addScaledVector(pf.fwd, -backDist).addScaledVector(pf.right, state.x * 0.8).addScaledVector(pf.up, camHeight);
    scratchTargetLook.copy(fAhead.pos).addScaledVector(fAhead.right, state.x * 0.52).addScaledVector(fAhead.up, 1.5 + state.y * 0.24 - (state.slideTimer > 0 ? 0.28 : 0));
    if (!camInit) { camPos.copy(scratchTargetPos); camLook.copy(scratchTargetLook); camInit = true; }
    else { camPos.lerp(scratchTargetPos, 1 - Math.exp(-10.5 * rawDt)); camLook.lerp(scratchTargetLook, 1 - Math.exp(-12.5 * rawDt)); }

    const shake = state.shakeTimer > 0 ? state.shakeTimer * 0.75 : 0;
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - rawDt);
    camera.position.copy(camPos);
    if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; }
    camera.lookAt(camLook);

    state.smoothRoll = THREE.MathUtils.lerp(state.smoothRoll, -state.steerTilt * 0.055 + pf.bank * 0.3, 1 - Math.exp(-9 * rawDt));
    camera.rotateZ(state.smoothRoll);

    const targetFov = state.mode === 'playing'
      ? 60 + Math.max(0, (state.speed - BASE_CRUISE_SPEED) * 0.62) + (state.nitroActive > 0 ? 6.5 : boosting ? 3.5 : 0)
      : 57;
    if (Math.abs(camera.fov - targetFov) > 0.04) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-7 * rawDt));
      camera.updateProjectionMatrix();
    }

    sky.update(elapsed, camera.position);
    particles.update(frameDt, elapsed, pf.pos, pf.fwd);

    let inBarn = false;
    for (let i = 0; i < world.barnRanges.length; i++) if (Math.abs(state.s - world.barnRanges[i].s) < 9.5) { inBarn = true; break; }
    audio.updateAmbience(state.speed, Math.abs(state.vx), state.mode === 'playing' && !state.paused && !garageOpen, state.y > 0.3, state.inWater, inBarn, boosting);

    const boostAmt = boosting ? Math.min(1, Math.max(state.boostTimer, state.nitroActive) * 1.1) : 0;
    const speedNorm = state.mode === 'playing' ? Math.min(1, Math.max(0, (state.speed - 22) / 28)) : 0;
    pipeline.render(boostAmt, speedNorm, state.crashFlash);
  }

  (window as unknown as { __GAME__: unknown }).__GAME__ = {
    getState: () => ({
      level: levelId, isEndless, mode: state.mode, paused: state.paused, garageOpen,
      biome: world.getSegmentAt(state.s).id,
      s: Number(state.s.toFixed(2)), x: Number(state.x.toFixed(2)), y: Number(state.y.toFixed(2)),
      speed: Number(state.speed.toFixed(2)), speedBonus: Number(state.lastSpeedBonus.toFixed(2)),
      coins: state.coins, bottles: state.bottles, runCash: state.runCash, cash: progression.cash,
      score: Math.floor(state.score), rank: getRank(state.comboPoints), combo: state.bottleCombo,
      strikeCombo: state.strikeCombo, superCharge: Math.round(state.superCharge),
      feverTimer: Number(state.feverTimer.toFixed(1)),
      nitro: Math.round(state.nitroCharge),
      vehicle: progression.selectedVehicle, hero: progression.selectedHero,
      steerMode,
      lap: state.lap, hearts: state.hearts, maxHearts: state.maxHearts,
      distanceKm: Number((state.totalDistance / 1000).toFixed(2)),
      bossHp: world.boss ? Math.round(world.boss.hp) : null,
      weakSpotActive: Boolean(world.boss?.weakSpotActive),
      slideTimer: Number(state.slideTimer.toFixed(2)),
      magnetTimer: Number(state.magnetTimer.toFixed(2)), shieldActive: state.shieldActive,
      livery: currentLivery, timer: Number(state.timer.toFixed(2)), quality, crashCount: state.crashCount
    }),
    start: () => startGame(Boolean(params.get('s'))),
    restart: () => startGame(false),
    switchLevel: (id: LevelId, autoStart = false, showBriefing = false) => switchLevel(id, autoStart, showBriefing),
    setLoadout: (v: VehicleId, h: HeroId) => {
      if (progression.isVehicleUnlocked(v)) progression.equipVehicle(v);
      if (progression.isHeroUnlocked(h)) progression.equipHero(h);
      applyCurrentLoadout();
      hud.renderGarage();
    },
    openGarage: () => hud.setGarageOpen(true),
    closeGarage: () => hud.setGarageOpen(false),
    togglePause: () => togglePause(),
    setSteerMode: (m: SteerMode) => {
      steerMode = m;
      input.setSteerMode(m);
      hud.setSteerMode(m);
    },
    slide: () => input?.queueSlide(),
    strike: () => input?.queueStrike(),
    triggerSuper: () => {
      state.superCharge = 100;
      hud.setSuperPct(100);
      triggerSuperNow();
    }
  };

  requestAnimationFrame(loop);
}

bootstrap().catch((err) => {
  console.error('Failed to initialize Dilli to Himalaya: Heroes:', err);
});
