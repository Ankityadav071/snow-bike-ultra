import './ui/style.css';
import * as THREE from 'three';
import { LEVEL_1_FARM } from './levels/level1-farm';
import {
  buildIndianSubwayWorld,
  SUBWAY_LENGTH,
  SUBWAY_LIMIT_X,
  SUBWAY_RUNOUT,
  SUBWAY_TOTAL,
  type IndianSubwayWorld
} from './levels/indian-subway-world';
import type { CheckpointSpec, QualityPreset, RampSpec } from './levels/types';
import { createRenderPipeline } from './engine/Renderer';
import { createPhysicalSky } from './engine/SkyShader';
import { loadAllTextures } from './engine/Textures';
import { ParticleSystem } from './engine/ParticleSystem';
import { AudioEngine } from './engine/AudioEngine';
import { InputManager } from './engine/InputManager';
import { TrackSpline } from './track/TrackSpline';
import { buildTrackWorld, type TrackWorld } from './track/TrackMesh';
import { AssetsFactory } from './entities/AssetsFactory';
import { PlayerRig, type BikeLivery } from './entities/Player';
import { TrailRibbon } from './entities/TrailRibbon';
import { HUD, type ActiveLevelId } from './ui/HUD';
import { DelhiGame } from './delhi/DelhiGame';

interface LiveRamp extends RampSpec { halfW: number; triggered: boolean; }
interface LiveObstacle { s: number; x: number; halfW: number; halfL: number; clearH: number; type: string; }

const BIKE_HALF_WIDTH = 0.45;
const GRAVITY = 34;
const JUMP_VY = 13.8;
const FIXED_DT = 1 / 120;

const SUBWAY_CONTROL_PTS = [
  new THREE.Vector3(0, 0, 14),
  new THREE.Vector3(0, 0, -140),
  new THREE.Vector3(12, 0, -340),
  new THREE.Vector3(14, 0, -560),
  new THREE.Vector3(-10, 0, -780),
  new THREE.Vector3(-12, 0, -980),
  new THREE.Vector3(-12, 0, -1140)
];

function bestKeyFor(id: ActiveLevelId): string {
  return id === 'indian-subway' ? 'indian_subway_ultra_best_v3' : 'snow_bike_ultra_lvl1_best_v2';
}

async function bootstrap(): Promise<void> {
  const shell = document.getElementById('app')!;
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const hudRoot = document.getElementById('hud-root')!;

  let activeLevel: ActiveLevelId = 'delhi';
  let quality: QualityPreset = 'ultra';
  let delhiGame: DelhiGame | null = null;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#9db8d4', 0.0014);

  const camera = new THREE.PerspectiveCamera(62, 9 / 16, 0.2, 680);
  const pipeline = createRenderPipeline(canvas, scene, camera, quality);
  const sky = createPhysicalSky('indian-subway');
  scene.add(sky.mesh);
  scene.environment = sky.setTheme('indian-subway', pipeline.renderer);

  const audio = new AudioEngine();
  const hud = new HUD(hudRoot, activeLevel, quality, {
    onPlay: () => startGame(),
    onRestart: () => startGame(),
    onToggleMute: () => {
      audio.unlock(); audio.setMuted(!audio.muted); hud.setMuted(audio.muted);
      delhiGame?.setMuted(audio.muted);
    },
    onToggleQuality: () => {
      quality = quality === 'ultra' ? 'high' : 'ultra';
      pipeline.setQuality(quality);
      hud.setQuality(quality);
      if (activeLevel === 'indian-subway') pipeline.bloomPass.strength = 0.16;
    },
    onToggleWeather: () => {
      if (delhiGame && activeLevel === 'delhi') {
        audio.unlock();
        hud.setWeatherIcon(delhiGame.toggleWeather());
      }
    },
    onSelectLevel: (id) => { if (id !== activeLevel) switchLevel(id); },
    onSelectLivery: (liv: BikeLivery) => player.setLivery(liv),
    onDelhiFight: () => { audio.unlock(); delhiGame?.triggerFight(); },
    onDelhiNos: () => { audio.unlock(); delhiGame?.triggerBoost(); },
    onDelhiJump: () => { audio.unlock(); delhiGame?.triggerJump(); },
    onDelhiHorn: () => { audio.unlock(); delhiGame?.triggerHorn(); },
    onDelhiBrake: (held) => { delhiGame?.setBrake(held); }
  });

  const textures = await loadAllTextures(pipeline.renderer);
  const particles = new ParticleSystem(textures.particlePuff, 280, 420);
  scene.add(particles.points);
  scene.add(particles.snowfall);

  const trail = new TrailRibbon();
  scene.add(trail.mesh);

  const player = new PlayerRig();
  scene.add(player.root);
  scene.add(player.shadowBlob);

  let worldGroup = new THREE.Group();
  scene.add(worldGroup);

  delhiGame = new DelhiGame(scene, pipeline.renderer, textures, sky, particles, audio, {
    onCaption: (text) => hud.showBanter(text),
    onToast: (msg, kind, dur) => hud.showToast(msg, kind, dur),
    onState: (snap) => hud.updateDelhi(snap)
  });

  window.addEventListener('keydown', (e) => {
    if (activeLevel !== 'delhi' || !delhiGame) return;
    if (e.code === 'KeyF' || e.code === 'KeyE') delhiGame.triggerFight();
    else if (e.code === 'KeyH') delhiGame.triggerHorn();
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') delhiGame.triggerBoost();
    else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') delhiGame.triggerJump();
    else if (e.code === 'KeyR') hud.setWeatherIcon(delhiGame.toggleWeather());
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') delhiGame.setBrake(true);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyS' || e.code === 'ArrowDown') delhiGame?.setBrake(false);
  });

  let spline: TrackSpline;
  let trackLength = SUBWAY_LENGTH;
  let totalLen = SUBWAY_TOTAL;
  let limitX = SUBWAY_LIMIT_X;
  let baseSpeed = 31;
  let maxBoostSpeed = 52;

  let snowTrackWorld: TrackWorld | null = null;
  let snowFactory: AssetsFactory | null = null;
  let snowRamps: LiveRamp[] = [];
  let snowObstacles: LiveObstacle[] = [];
  let snowCheckpoints: CheckpointSpec[] = [];
  let subwayWorld: IndianSubwayWorld | null = null;

  const state = {
    mode: 'title' as 'title' | 'playing' | 'crashed' | 'finished',
    s: 8, x: 2.0, targetX: 2.0, y: 0, vx: 0, vy: 0, speed: 0,
    boostTimer: 0, magnetTimer: 0, timer: 0, bestTime: 0,
    coins: 0, score: 0, combo: 1, comboTimer: 0,
    boostCount: 0, crashCount: 0, checkpointS: 8,
    invulnTimer: 0, crashTimer: 0, shakeTimer: 0, crashFlash: 0,
    squash: 0, inWater: false, tractorBonusGiven: false, trailTick: 0,
    steerTilt: 0, smoothRoll: 0, ducking: false
  };

  let camInit = false;

  function loadLevel(id: ActiveLevelId): void {
    activeLevel = id;
    scene.remove(worldGroup);
    worldGroup = new THREE.Group();
    scene.add(worldGroup);

    snowTrackWorld = null; snowFactory = null;
    snowRamps = []; snowObstacles = []; snowCheckpoints = [];
    subwayWorld = null;

    if (id === 'delhi' && delhiGame) {
      trail.mesh.visible = false;
      player.shadowBlob.visible = true;
      worldGroup.add(delhiGame.world.group);
      pipeline.bloomPass.strength = quality === 'ultra' ? 0.24 : 0.16;
      hud.configureLevel('delhi', 100, []);
      delhiGame.activate();
      camInit = false;
      state.mode = 'title';
      hud.setMode('title');
      return;
    }

    if (id === 'indian-subway') {
      scene.environment = sky.setTheme('indian-subway', pipeline.renderer);
      scene.fog = new THREE.FogExp2('#98b4cf', 0.00105);
      pipeline.sunLight.color.set('#ffe0ae');
      pipeline.sunLight.intensity = 2.85;
      pipeline.bloomPass.strength = quality === 'ultra' ? 0.22 : 0.16;
      particles.setAtmosphereMode('none');
      trail.mesh.visible = false;

      spline = new TrackSpline(SUBWAY_CONTROL_PTS, SUBWAY_TOTAL);
      trackLength = SUBWAY_LENGTH;
      totalLen = SUBWAY_LENGTH + SUBWAY_RUNOUT;
      limitX = SUBWAY_LIMIT_X;
      baseSpeed = 31;
      maxBoostSpeed = 52;

      subwayWorld = buildIndianSubwayWorld(spline, textures);
      worldGroup.add(subwayWorld.group);
      hud.configureLevel('indian-subway', trackLength, subwayWorld.checkpoints.map((c) => c.s));
    } else {
      const lv = LEVEL_1_FARM;
      scene.environment = sky.setTheme('snow', pipeline.renderer);
      scene.fog = new THREE.FogExp2('#b6cfe6', 0.0029);
      pipeline.sunLight.color.set('#ffefd2');
      pipeline.sunLight.intensity = 2.45;
      pipeline.bloomPass.strength = quality === 'ultra' ? 0.34 : 0.22;
      particles.setAtmosphereMode('snow');
      trail.mesh.visible = true;
      (trail.mesh.material as THREE.MeshBasicMaterial).opacity = 0.52;

      spline = new TrackSpline(lv.controlPoints, lv.trackLength + lv.runoutLength);
      trackLength = lv.trackLength;
      totalLen = lv.trackLength + lv.runoutLength;
      limitX = lv.playerLimitX;
      baseSpeed = lv.baseSpeed;
      maxBoostSpeed = lv.maxBoostSpeed;

      snowTrackWorld = buildTrackWorld(lv, spline, textures, sky.sunDirection);
      worldGroup.add(snowTrackWorld.group);
      snowFactory = new AssetsFactory(textures, sky.sunDirection);

      const hw = lv.trackHalfWidth;
      const stream = lv.streamRange;
      const barnS = lv.barnPassThroughS ?? -999;

      for (let s = 18; s < lv.trackLength; s += 8) {
        if (stream && s > stream.start - 6 && s < stream.end + 6) continue;
        if (s > barnS - 18 && s < barnS + 18) continue;
        for (const fx of [-hw - 0.55, hw + 0.55]) {
          const seg = snowFactory.createWoodWall(8.15);
          seg.scale.set(1, 0.74, 1); spline.place(seg, s, fx, 0); seg.rotateY(Math.PI / 2); worldGroup.add(seg);
        }
        if (s % 24 === 18) {
          for (const fx of [-hw + 0.25, hw - 0.25]) {
            const post = snowFactory.createGuidePost(); spline.place(post, s, fx, 0.14); worldGroup.add(post);
          }
        }
      }

      const forestPlacements: { matrix: THREE.Matrix4; seed: number }[] = [];
      const dummy = new THREE.Object3D();
      for (let s = 8; s < totalLen; s += 11) {
        if (s > barnS - 15 && s < barnS + 15) continue;
        for (const side of [-1, 1]) {
          const h1 = Math.sin(s * 1.37 + side * 2.1) * 0.5 + 0.5;
          spline.place(dummy, s + (h1 - 0.5) * 4, side * (hw + 4.8 + h1 * 10.5), 1.35);
          dummy.scale.setScalar(0.95 + h1 * 0.65); dummy.updateMatrix();
          forestPlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s + side * 3) });
          if (s % 22 < 11) {
            const h2 = Math.cos(s * 0.91 + side * 1.7) * 0.5 + 0.5;
            spline.place(dummy, s + 5, side * (hw + 17.5 + h2 * 18), 3.3);
            dummy.scale.setScalar(1.22 + h2 * 0.85); dummy.updateMatrix();
            forestPlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s * 2 + side) });
          }
        }
      }
      worldGroup.add(snowFactory.buildInstancedSpruceForest(forestPlacements));

      for (const b of lv.barns) {
        const barn = snowFactory.createBlueBarnDecorative(b.scale ?? 1);
        spline.place(barn, b.s, b.x, b.y ?? 2.3); if (b.rotY) barn.rotateY(b.rotY); worldGroup.add(barn);
      }
      for (const siloSpec of lv.silos) {
        const silo = snowFactory.createSilo(siloSpec.scale ?? 1);
        spline.place(silo, siloSpec.s, siloSpec.x, siloSpec.y ?? 2.4); worldGroup.add(silo);
      }
      if (lv.windmillPlacement) {
        const wm = snowFactory.createWindmill();
        spline.place(wm, lv.windmillPlacement.s, lv.windmillPlacement.x, lv.windmillPlacement.y ?? 2.2);
        if (lv.windmillPlacement.rotY) wm.rotateY(lv.windmillPlacement.rotY);
        worldGroup.add(wm);
      }
      const startArch = snowFactory.createArch(false, '#1969c7', 6.1, 13.0, false);
      spline.place(startArch.group, 28, 0, 0); worldGroup.add(startArch.group);

      if (lv.barnPassThroughS !== undefined) {
        const barnTunnel = snowFactory.createPassThroughBarn();
        spline.place(barnTunnel, lv.barnPassThroughS, 0, 0); worldGroup.add(barnTunnel);
        snowObstacles.push({ s: lv.barnPassThroughS, x: -5.2, halfW: 1.0, halfL: 8.6, clearH: 9.0, type: 'wall' });
        snowObstacles.push({ s: lv.barnPassThroughS, x: 5.2, halfW: 1.0, halfL: 8.6, clearH: 9.0, type: 'wall' });
      }
      if (stream) {
        for (let s = stream.start; s <= stream.end; s += 6.5) {
          for (const rx of [-hw - 0.45, hw + 0.45]) {
            const rock = snowFactory.createRock(0.95 + Math.random() * 0.4);
            spline.place(rock, s, rx, 0); worldGroup.add(rock);
          }
        }
      }
      for (let s = 32; s < lv.trackLength; s += 38) {
        const side = s % 76 < 38 ? -1 : 1;
        const hay = snowFactory.createHayBale(1.0); spline.place(hay, s, side * (hw + 2.5), 0.35); hay.rotateY(0.45); worldGroup.add(hay);
        const pk = snowFactory.createPumpkin(1.08); spline.place(pk, s + 6, -side * (hw + 2.1), 0.35); worldGroup.add(pk);
      }

      snowCheckpoints = lv.checkpoints.map((cp) => {
        const arch = snowFactory!.createArch(false, '#e6b21e', 6.2, 13.0, true);
        spline.place(arch.group, cp.s, 0, 0); worldGroup.add(arch.group);
        return { id: cp.id, s: cp.s, reached: false, bannerMat: arch.bannerMat, flagMat: arch.flagMat };
      });
      const finishArch = snowFactory.createArch(true, '#c42b2b', 6.9, 13.2, false);
      spline.place(finishArch.group, lv.trackLength, 0, 0); worldGroup.add(finishArch.group);

      snowRamps = lv.ramps.map((r) => {
        const mesh = snowFactory!.createBoostRamp(r.width, r.length, r.height);
        spline.place(mesh, r.s, r.x, 0); worldGroup.add(mesh);
        return { ...r, halfW: r.width * 0.56, triggered: false };
      });
      for (const spec of lv.obstacles) {
        const scale = spec.scale ?? 1;
        let mesh: THREE.Object3D;
        let halfW = 0.85 * scale, halfL = 0.85 * scale, clearH = 1.2 * scale;
        if (spec.type === 'spruce') { mesh = snowFactory.createSpruceTree(scale, Math.floor(spec.s)); halfW = 0.95 * scale; halfL = 0.95 * scale; clearH = 6.5 * scale; }
        else if (spec.type === 'hay') { mesh = snowFactory.createHayBale(scale); halfW = 0.85 * scale; halfL = 0.85 * scale; clearH = 1.65 * scale; }
        else if (spec.type === 'pumpkin') { mesh = snowFactory.createPumpkin(scale); halfW = 0.72 * scale; halfL = 0.72 * scale; clearH = 1.05 * scale; }
        else if (spec.type === 'rock') { mesh = snowFactory.createRock(scale); halfW = 0.92 * scale; halfL = 0.85 * scale; clearH = 1.2 * scale; }
        else if (spec.type === 'wall') { const w = spec.width ?? 3.4; mesh = snowFactory.createWoodWall(w); halfW = w * 0.48; halfL = 0.45; clearH = 1.25; }
        else { mesh = snowFactory.createTractor(); halfW = 1.3; halfL = 2.25; clearH = 2.85; }
        spline.place(mesh, spec.s, spec.x, 0); if (spec.rotY) mesh.rotateY(spec.rotY); worldGroup.add(mesh);
        snowObstacles.push({ s: spec.s, x: spec.x, halfW, halfL, clearH, type: spec.type });
      }
      hud.configureLevel('snowy-farm', trackLength, snowCheckpoints.map((c) => c.s));
    }

    state.bestTime = parseFloat(localStorage.getItem(bestKeyFor(id)) || '0') || 0;
    hud.setBestTime(state.bestTime);
    camInit = false;
    resetRun(false);
  }

  function switchLevel(id: ActiveLevelId): void { audio.unlock(); loadLevel(id); }

  const input = new InputManager(
    shell,
    () => audio.unlock(),
    () => startGame(),
    () => { if (state.mode === 'title' || state.mode === 'finished') startGame(); }
  );

  function resetRun(play: boolean): void {
    const startX = activeLevel === 'indian-subway' ? 2.0 : 0;
    state.mode = play ? 'playing' : 'title';
    state.s = 8; state.x = startX; state.targetX = startX; state.y = 0; state.vx = 0; state.vy = 0;
    state.speed = play ? 19 : 0; state.boostTimer = 0; state.magnetTimer = 0; state.timer = 0;
    state.coins = 0; state.score = 0; state.combo = 1; state.comboTimer = 0;
    state.boostCount = 0; state.crashCount = 0; state.checkpointS = 8;
    state.invulnTimer = 0; state.crashTimer = 0; state.shakeTimer = 0; state.crashFlash = 0;
    state.squash = 0; state.inWater = false; state.tractorBonusGiven = false;
    state.steerTilt = 0; state.ducking = false;
    subwayWorld?.resetDynamic(8);
    snowRamps.forEach((r) => { r.triggered = false; });
    snowCheckpoints.forEach((cp) => {
      cp.reached = false;
      cp.bannerMat?.color.set('#e6b21e'); cp.bannerMat?.emissive.set('#e6b21e');
      cp.flagMat?.color.set('#e6b21e'); cp.flagMat?.emissive.set('#e6b21e');
    });
    trail.reset(); hud.resetProgress(); hud.setMode(state.mode);
  }

  function startGame(): void {
    audio.unlock();
    if (activeLevel === 'delhi' && delhiGame) {
      state.mode = 'playing';
      hud.setMode('playing');
      delhiGame.start();
      audio.jump();
      input.vibrate(20);
      return;
    }
    resetRun(true); audio.jump(); input.vibrate(20);
  }

  function triggerCrash(msg = 'CRASH! RETRY'): void {
    state.mode = 'crashed'; state.crashTimer = 0.68; state.shakeTimer = 0.28; state.crashFlash = 0.85;
    state.crashCount += 1; state.boostTimer = 0; state.combo = 1; state.comboTimer = 0; state.vy = 5.4; state.speed = 6;
    audio.crash(); input.vibrate([45, 30, 65]);
    const f = spline.getFrame(state.s);
    const hitPos = f.pos.clone().addScaledVector(f.right, state.x).addScaledVector(f.up, state.y + 0.65);
    particles.burst(hitPos, 18, '#ffd466', 9, 4, 0.45);
    particles.burst(hitPos, 10, '#d8d4ce', 7, 3, 0.5);
    hud.showToast(state.checkpointS > 20 ? 'CHECKPOINT' : msg, 'crash', 0.9);
    hud.setTrainWarning(false);
    trail.push(f, state.x, state.y, true);
  }

  function respawnAtCheckpoint(): void {
    state.mode = 'playing'; state.s = state.checkpointS;
    const safeX = activeLevel === 'indian-subway' ? 11.0 : 0;
    state.x = safeX; state.targetX = safeX; state.y = 0.2; state.vx = 0; state.vy = 0;
    state.speed = 20; state.invulnTimer = 1.25; state.boostTimer = 0; state.inWater = false; state.crashFlash = 0;
    player.visual.rotation.set(0, 0, 0);
    if (subwayWorld) {
      subwayWorld.ramps.forEach((r) => { if (r.s >= state.checkpointS - 5) r.triggered = false; });
      subwayWorld.trains.forEach((tr) => {
        if (tr.s < state.checkpointS + 100 && tr.s + tr.length > state.checkpointS - 10) {
          tr.s = state.checkpointS + 175 + Math.random() * 80;
          tr.hornPlayed = false; tr.passPlayed = false; tr.nearMissGiven = false;
        }
      });
    } else snowRamps.forEach((r) => { if (r.s >= state.checkpointS - 5) r.triggered = false; });
    trail.push(spline.getFrame(state.s), safeX, 0, true);
  }

  function triggerFinish(): void {
    state.mode = 'finished'; audio.finish(); input.vibrate([30, 40, 30, 40, 80]);
    const t = state.timer; let isNewBest = false;
    if (state.bestTime === 0 || t < state.bestTime) {
      state.bestTime = t; localStorage.setItem(bestKeyFor(activeLevel), t.toFixed(3)); isNewBest = true;
    }
    hud.showFinish(t, state.bestTime, isNewBest, activeLevel === 'indian-subway' ? state.coins : state.boostCount, state.crashCount);
    const f = spline.getFrame(state.s);
    const origin = f.pos.clone().addScaledVector(f.right, state.x).addScaledVector(f.up, state.y + 1.8);
    ['#f5c84b', '#e03131', '#1eb96d', '#1969c7', '#ffffff'].forEach((col) => particles.burst(origin, 14, col, 10, 8, 1.3));
  }

  function stepPhysics(dt: number): void {
    if (state.mode === 'playing') {
      state.timer += dt;
      state.ducking = input.tickDuck(dt);

      if (state.comboTimer > 0) {
        state.comboTimer -= dt;
        if (state.comboTimer <= 0) state.combo = 1;
      }
      if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - dt);

      if (input.consumeJump() && state.y <= 0.05) {
        state.vy = JUMP_VY; state.y = 0.06; audio.jump(); input.vibrate(15);
      }

      const kDir = input.keyDirection();
      if (kDir !== 0) state.targetX = Math.max(-limitX, Math.min(limitX, state.targetX + kDir * 19.5 * dt));

      const force = (state.targetX - state.x) * 145 - state.vx * 22;
      state.vx += force * dt; state.x += state.vx * dt;
      if (state.x < -limitX) { state.x = -limitX; state.targetX = state.x; state.vx = 0; }
      if (state.x > limitX) { state.x = limitX; state.targetX = state.x; state.vx = 0; }

      const targetTilt = Math.max(-1, Math.min(1, state.vx * 0.075 + kDir * 0.14));
      state.steerTilt = THREE.MathUtils.lerp(state.steerTilt, targetTilt, 1 - Math.exp(-14 * dt));

      if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);

      const stream = activeLevel === 'snowy-farm' ? LEVEL_1_FARM.streamRange : undefined;
      const nowInWater = Boolean(stream && state.s >= stream.start && state.s <= stream.end && state.y < 0.35);
      if (nowInWater && !state.inWater) { audio.splash(); input.vibrate(28); hud.showToast('SPLASH', 'water', 0.72); }
      state.inWater = nowInWater;

      // Progressive speed escalation makes runs feel thrilling and intense!
      const progRamp = Math.min(11, (state.s / trackLength) * 11);
      const cruise = baseSpeed + (activeLevel === 'indian-subway' ? progRamp : 0);
      const targetSpeed = state.boostTimer > 0 ? maxBoostSpeed : nowInWater ? cruise * 0.9 : cruise;
      state.speed = THREE.MathUtils.lerp(state.speed, targetSpeed, 1 - Math.exp(-(targetSpeed > state.speed ? 6.5 : 3.2) * dt));
      state.s += state.speed * dt;
      state.score += state.speed * dt * state.combo * 0.5;

      const wasAir = state.y > 0.06;
      if (state.y > 0 || state.vy > 0) {
        state.vy -= GRAVITY * dt; state.y += state.vy * dt;
        if (state.y <= 0) {
          state.y = 0;
          if (wasAir && state.vy < -5) { state.squash = Math.min(0.28, Math.abs(state.vy) * 0.014); audio.land(); input.vibrate(18); }
          state.vy = 0;
        }
      }

      if (subwayWorld) {
        // Coin magnet power-up pickup!
        for (const m of subwayWorld.magnets) {
          if (m.collected) continue;
          if (Math.abs(state.s - m.s) < 2.2 && Math.abs(state.x - m.x) < 1.8) {
            m.collected = true; m.mesh.visible = false; state.magnetTimer = 8.5;
            audio.magnet(); input.vibrate([20, 15, 25]); hud.showToast('COIN MAGNET!', 'water', 1.15);
          }
        }

        // Gold coins + magnet homing pull!
        for (const c of subwayWorld.coins) {
          if (c.collected) continue;
          if (state.magnetTimer > 0 && Math.abs(c.s - state.s) < 22 && Math.abs(c.x - state.x) < 14) {
            c.s = THREE.MathUtils.lerp(c.s, state.s, 1 - Math.exp(-18 * dt));
            c.x = THREE.MathUtils.lerp(c.x, state.x, 1 - Math.exp(-18 * dt));
            c.y = THREE.MathUtils.lerp(c.y, state.y + 0.9, 1 - Math.exp(-18 * dt));
            spline.place(c.mesh, c.s, c.x, c.y);
          }
          if (Math.abs(state.s - c.s) < 1.7 && Math.abs(state.x - c.x) < 1.5 && Math.abs(state.y + 0.9 - c.y) < 1.75) {
            c.collected = true; c.mesh.visible = false; state.coins += 1; state.score += 10 * state.combo;
            hud.setCoins(state.coins); audio.coin(state.combo);
          }
        }

        for (const r of subwayWorld.ramps) {
          const ds = state.s - r.s;
          if (!r.triggered && Math.abs(ds) < r.length * 0.52 && Math.abs(state.x - r.x) < r.halfW + BIKE_HALF_WIDTH && state.y < r.height + 0.9) {
            const prog = Math.min(1, Math.max(0, (ds + r.length * 0.5) / r.length));
            if (state.y < prog * r.height) state.y = prog * r.height;
            if (prog > 0.55) {
              r.triggered = true; state.vy = r.launchVy; state.speed = Math.max(state.speed, r.boostSpeed);
              state.boostTimer = Math.max(state.boostTimer, 1.65); state.boostCount += 1;
              audio.boost(); input.vibrate([20, 20, 35]); hud.showToast('NITRO BOOST!', 'boost', 0.85);
            }
          }
        }

        if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
        else {
          for (const obs of subwayWorld.obstacles) {
            if (Math.abs(state.s - obs.s) > obs.halfL + 0.6) continue;
            if (Math.abs(state.x - obs.x) > obs.halfW + BIKE_HALF_WIDTH) continue;
            if (obs.type === 'gate') {
              if (!state.ducking && state.y < obs.clearH - 0.15) { triggerCrash('DUCK NEXT TIME!'); return; }
            } else if (state.y < obs.clearH - 0.15) {
              triggerCrash(obs.type === 'auto' ? 'AUTO HIT!' : 'CRASH! RETRY'); return;
            }
          }
        }

        // Oncoming Indian Trains + NEAR-MISS Adrenaline Combo!
        let warnTrain = false;
        for (const tr of subwayWorld.trains) {
          const distAhead = tr.s - state.s;
          const latDist = Math.abs(state.x - tr.x);
          const inSameLane = latDist < tr.halfW + BIKE_HALF_WIDTH + 0.25;
          if (inSameLane && distAhead > 0 && distAhead < 145) {
            warnTrain = true;
            if (!tr.hornPlayed && distAhead < 120) { tr.hornPlayed = true; audio.trainHorn(); }
          }

          // THRILLING NEAR-MISS ADRENALINE BONUS!
          if (!tr.nearMissGiven && distAhead < 1.2 && distAhead > -5.5 && latDist >= tr.halfW + BIKE_HALF_WIDTH - 0.08 && latDist < tr.halfW + BIKE_HALF_WIDTH + 1.65 && state.y < tr.clearH) {
            tr.nearMissGiven = true;
            state.combo = Math.min(5, state.combo + 1);
            state.comboTimer = 4.2;
            state.score += 50 * state.combo;
            state.boostTimer = Math.max(state.boostTimer, 0.55);
            state.shakeTimer = Math.max(state.shakeTimer, 0.14);
            audio.nearMiss(); input.vibrate(28);
            const f = spline.getFrame(state.s);
            particles.burst(f.pos.clone().addScaledVector(f.right, state.x).addScaledVector(f.up, 0.9), 10, '#ffd466', 6, 3, 0.35);
            hud.showToast(`NEAR MISS! ×${state.combo}`, 'bonus', 0.95);
          }

          if (!tr.passPlayed && tr.s < state.s + 2 && tr.s + tr.length > state.s - 2 && latDist < 4.5) {
            tr.passPlayed = true; audio.trainPass();
          }
          if (state.s + 0.7 > tr.s && state.s - 0.7 < tr.s + tr.length && latDist < tr.halfW + BIKE_HALF_WIDTH - 0.08) {
            if (state.y >= tr.clearH - 0.2) {
              if (!tr.jumpBonusGiven) { tr.jumpBonusGiven = true; state.score += 150; audio.bonus(); hud.showToast('TRAIN JUMP! +150', 'bonus', 1.15); }
            } else if (state.invulnTimer <= 0) { triggerCrash('TRAIN HIT!'); return; }
          }
        }
        hud.setTrainWarning(warnTrain);
        hud.setScore(state.score);
        hud.setMagnetTimer(state.magnetTimer);

        subwayWorld.checkpoints.forEach((cp, idx) => {
          if (!cp.reached && state.s >= cp.s) {
            cp.reached = true; state.checkpointS = cp.s;
            cp.bannerMat.color.set('#1eb96d'); cp.flagMat.color.set('#1eb96d');
            hud.markCheckpoint(idx); audio.checkpoint(); input.vibrate(25);
            hud.showToast(`CHECKPOINT ${idx + 1}`, 'checkpoint', 1.1);
          }
        });
      } else {
        for (const r of snowRamps) {
          const ds = state.s - r.s;
          if (!r.triggered && Math.abs(ds) < r.length * 0.52 && Math.abs(state.x - r.x) < r.halfW + BIKE_HALF_WIDTH && state.y < r.height + 0.9) {
            const prog = Math.min(1, Math.max(0, (ds + r.length * 0.5) / r.length));
            if (state.y < prog * r.height) state.y = prog * r.height;
            if (prog > 0.56) {
              r.triggered = true; state.vy = r.launchVy; state.speed = Math.max(state.speed, r.boostSpeed);
              state.boostTimer = Math.max(state.boostTimer, 1.6); state.boostCount += 1;
              audio.boost(); input.vibrate([20, 20, 35]); hud.showToast(r.isTractorLaunch ? 'BIG BOOST' : 'BOOST', 'boost', 0.9);
            }
          }
        }
        if (!state.tractorBonusGiven && LEVEL_1_FARM.tractorS !== undefined && Math.abs(state.s - LEVEL_1_FARM.tractorS) < 3.0 && Math.abs(state.x) < 2.1 && state.y > 2.3) {
          state.tractorBonusGiven = true; audio.bonus(); hud.showToast('CLEARED TRACTOR', 'bonus', 1.2);
        }
        if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
        else {
          for (const obs of snowObstacles) {
            if (Math.abs(state.s - obs.s) > obs.halfL + 0.65) continue;
            if (Math.abs(state.x - obs.x) > obs.halfW + BIKE_HALF_WIDTH) continue;
            if (state.y < obs.clearH - 0.15) { triggerCrash(); return; }
          }
        }
        snowCheckpoints.forEach((cp, idx) => {
          if (!cp.reached && state.s >= cp.s) {
            cp.reached = true; state.checkpointS = cp.s;
            cp.bannerMat?.color.set('#1eb96d'); cp.bannerMat?.emissive.set('#14804a');
            cp.flagMat?.color.set('#1eb96d'); cp.flagMat?.emissive.set('#14804a');
            hud.markCheckpoint(idx); audio.checkpoint(); input.vibrate(25);
            hud.showToast(`CHECKPOINT ${idx + 1}`, 'checkpoint', 1.1);
          }
        });
      }

      if (state.s >= trackLength) triggerFinish();
    } else if (state.mode === 'crashed') {
      state.crashTimer -= dt; state.crashFlash = Math.max(0, state.crashTimer / 0.68);
      state.s += state.speed * dt; state.speed *= Math.exp(-2.3 * dt);
      state.vy -= GRAVITY * dt; state.y = Math.max(0, state.y + state.vy * dt);
      player.visual.rotation.x -= dt * 7; player.visual.rotation.z += dt * 5;
      if (state.crashTimer <= 0) respawnAtCheckpoint();
    } else if (state.mode === 'finished') {
      state.s = Math.min(totalLen - 10, state.s + state.speed * dt);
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

  loadLevel(activeLevel);
  hud.hideLoading();

  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  let lastTime = performance.now();
  let accumulator = 0;
  let elapsed = 0;
  const shadowTexelWorld = (48 * 2) / 2048;

  function loop(now: number): void {
    requestAnimationFrame(loop);
    const frameDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += frameDt;

    if (activeLevel === 'delhi' && delhiGame) {
      const dragNorm = input.consumeDragNormalized();
      const res = delhiGame.step(
        frameDt,
        elapsed,
        dragNorm,
        input.keyDirection(),
        player.root,
        (steerTilt, vy, spd, squash, invuln, ducking, idle, boosting, shield) => {
          player.updatePose(frameDt, steerTilt, vy, spd, squash, invuln, ducking, idle, elapsed, boosting, shield);
        },
        camera,
        pipeline.sunLight
      );
      player.shadowBlob.position.set(res.snap.x, 0.045, res.snap.z);
      player.shadowBlob.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
      player.shadowBlob.scale.set(0.62, 1.48, 1);
      delhiGame.drawMinimap(hud.getMinimapCanvas());
      hud.tickToast(frameDt);
      audio.updateAmbience(res.snap.speedKmh / 3.4, 0, res.snap.mode === 'playing', false, delhiGame.weather === 'barish', false);
      pipeline.render(res.boostAmt, res.speedNorm, res.crashFlash);
      return;
    }

    if (state.mode === 'playing') {
      const dragNorm = input.consumeDragNormalized();
      if (Math.abs(dragNorm) > 0) {
        const gain = activeLevel === 'indian-subway' ? 25.0 : 15.2;
        state.targetX = Math.max(-limitX, Math.min(limitX, state.targetX + dragNorm * gain));
      }
    } else input.consumeDragNormalized();

    accumulator += frameDt;
    while (accumulator >= FIXED_DT) {
      stepPhysics(FIXED_DT);
      accumulator -= FIXED_DT;
    }

    if (subwayWorld) subwayWorld.update(frameDt, elapsed, state.s);
    snowFactory?.updateAnimations(elapsed, frameDt);
    snowTrackWorld?.water?.update(elapsed);
    hud.tickToast(frameDt);

    const pf = spline.place(player.root, state.s, state.x, state.y);
    if (state.mode !== 'crashed' && state.mode !== 'finished') {
      player.updatePose(frameDt, state.steerTilt, state.vy, state.speed, state.squash, state.invulnTimer, state.ducking, state.mode === 'title', elapsed, state.boostTimer > 0, false);
    }

    if (state.mode === 'playing') {
      // Twin nitro flames / dust rooster-tail behind mufflers & tire!
      if (state.boostTimer > 0) {
        for (const ex of [-0.24, 0.24]) {
          const ep = pf.pos.clone().addScaledVector(pf.right, state.x + ex).addScaledVector(pf.fwd, -1.25).addScaledVector(pf.up, state.y + 0.92);
          particles.spawn(ep, { x: (Math.random() - 0.5) * 0.8, y: 0.4 + Math.random() * 0.6, z: (Math.random() - 0.5) * 0.8 }, Math.random() > 0.4 ? '#ffaa22' : '#ffef88', 0.18);
        }
      } else if (state.y < 0.14 && (Math.abs(state.vx) > 2.5 || state.inWater)) {
        const rearP = pf.pos.clone().addScaledVector(pf.right, state.x + (Math.random() - 0.5) * 0.25).addScaledVector(pf.fwd, -0.95).addScaledVector(pf.up, 0.16);
        if (state.inWater) particles.spawn(rearP, { x: (Math.random() - 0.5) * 4, y: 2.8 + Math.random() * 3.5, z: (Math.random() - 0.5) * 3 }, '#8ce0f5', 0.36);
        else particles.spawn(rearP, { x: -state.vx * 0.2 + (Math.random() - 0.5) * 1.4, y: 0.7 + Math.random() * 1.1, z: (Math.random() - 0.5) * 1.2 }, activeLevel === 'indian-subway' ? '#a69e94' : '#eef5fc', 0.32);
      }

      state.trailTick += frameDt;
      if (state.trailTick >= 0.032) { state.trailTick = 0; trail.push(pf, state.x, state.y, false); }
      hud.updateStats(state.timer, (state.s / trackLength) * 100, state.speed, state.boostTimer > 0);
    }

    player.shadowBlob.position.copy(pf.pos).addScaledVector(pf.right, state.x).addScaledVector(pf.up, 0.045);
    player.shadowBlob.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pf.up);
    const shS = Math.max(0.42, 1.0 - state.y * 0.09);
    player.shadowBlob.scale.set(0.6 * shS, 1.45 * shS, 1);

    const snapX = Math.round(pf.pos.x / shadowTexelWorld) * shadowTexelWorld;
    const snapY = Math.round(pf.pos.y / shadowTexelWorld) * shadowTexelWorld;
    const snapZ = Math.round(pf.pos.z / shadowTexelWorld) * shadowTexelWorld;
    pipeline.sunLight.target.position.set(snapX, snapY, snapZ);
    pipeline.sunLight.position.set(snapX, snapY, snapZ).addScaledVector(sky.sunDirection, 64);
    pipeline.sunLight.target.updateMatrixWorld();

    const isSubway = activeLevel === 'indian-subway';
    const backDist = state.mode === 'title'
      ? (isSubway ? 8.2 : 5.6)
      : (isSubway ? 8.5 : 6.6) + Math.max(0, state.speed - baseSpeed) * 0.05;
    const camHeight = state.mode === 'title'
      ? (isSubway ? 4.85 : 2.65)
      : (isSubway ? 5.1 : 3.2) + state.y * 0.28;
    const lookAhead = state.mode === 'title' ? 36 : 29 + state.speed * 0.14;
    const fAhead = spline.getFrame(Math.min(totalLen, state.s + lookAhead));

    // Portrait-safe tight lateral tracking: keeps bike dead-center even on outer roads (±12.6)
    // AND keeps camera completely clear of steel gantry columns (±8.55) & Track 0/3 trains (±7.52)!
    const camFollow = isSubway ? 0.90 : 0.78;
    const lookFollow = isSubway ? 0.86 : 0.56;
    const targetPos = pf.pos.clone()
      .addScaledVector(pf.fwd, -backDist)
      .addScaledVector(pf.right, state.x * camFollow)
      .addScaledVector(pf.up, camHeight);
    const targetLook = fAhead.pos.clone()
      .addScaledVector(fAhead.right, state.x * lookFollow)
      .addScaledVector(fAhead.up, isSubway ? 1.85 + state.y * 0.22 : 1.45 + state.y * 0.25);

    if (!camInit) { camPos.copy(targetPos); camLook.copy(targetLook); camInit = true; }
    else {
      // Extra snappy follow so fast swipes never lag the bike outside the portrait edges
      const posK = 1 - Math.exp(-15.5 * frameDt);
      const lookK = 1 - Math.exp(-17.0 * frameDt);
      camPos.lerp(targetPos, posK);
      camLook.lerp(targetLook, lookK);
    }

    // Subtle camera shudder when an express train rushes closely past adjacent track
    const nearTrain = isSubway && state.mode === 'playing' && subwayWorld
      ? subwayWorld.trains.some((tr) => tr.s - state.s < 8 && tr.s + tr.length - state.s > -4 && Math.abs(tr.x - state.x) < 4.5)
      : false;
    const shake = (state.shakeTimer > 0 ? state.shakeTimer * 0.65 : 0) + (nearTrain ? 0.055 : 0);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - frameDt);
    camera.position.copy(camPos);
    if (shake > 0) {
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
    }
    camera.lookAt(camLook);

    const desiredRoll = -state.steerTilt * 0.048 + pf.bank * 0.24;
    state.smoothRoll = THREE.MathUtils.lerp(state.smoothRoll, desiredRoll, 1 - Math.exp(-9 * frameDt));
    camera.rotateZ(state.smoothRoll);

    const baseFov = isSubway ? 66 : 62;
    const targetFov = state.mode === 'playing'
      ? baseFov + Math.max(0, (state.speed - baseSpeed) * 0.58) + (state.boostTimer > 0 ? 5.5 : 0)
      : (isSubway ? 63 : 59);
    if (Math.abs(camera.fov - targetFov) > 0.04) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-7 * frameDt));
      camera.updateProjectionMatrix();
    }

    sky.update(elapsed, camera.position);
    particles.update(frameDt, elapsed, pf.pos, pf.fwd);

    const inBarn = activeLevel === 'snowy-farm' && Math.abs(state.s - (LEVEL_1_FARM.barnPassThroughS ?? -999)) < 9.5;
    audio.updateAmbience(state.speed, Math.abs(state.vx), state.mode === 'playing', state.y > 0.3, state.inWater, inBarn);

    const boostAmt = state.boostTimer > 0 ? Math.min(1, state.boostTimer * 1.15) : 0;
    const speedNorm = state.mode === 'playing' ? Math.min(1, Math.max(0, (state.speed - 18) / 32)) : 0;
    pipeline.render(boostAmt, speedNorm, state.crashFlash);
  }

  (window as unknown as { __GAME__: unknown }).__GAME__ = {
    getState: () => ({
      level: activeLevel, mode: state.mode, s: Number(state.s.toFixed(2)), x: Number(state.x.toFixed(2)),
      y: Number(state.y.toFixed(2)), speed: Number(state.speed.toFixed(2)), coins: state.coins,
      score: Math.floor(state.score), combo: state.combo, magnet: Number(state.magnetTimer.toFixed(1)),
      timer: Number(state.timer.toFixed(2)), quality
    }),
    start: startGame,
    switchLevel,
    setX: (x: number) => { state.targetX = Math.max(-limitX, Math.min(limitX, x)); state.x = state.targetX; state.vx = 0; }
  };

  requestAnimationFrame(loop);
}

bootstrap().catch((err) => { console.error('Failed to initialize game:', err); });
