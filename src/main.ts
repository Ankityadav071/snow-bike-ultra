import './ui/style.css';
import * as THREE from 'three';
import type { QualityPreset } from './levels/types';
import {
  BARN_PASS_S,
  BIOMES,
  CHECKPOINT_S,
  PLAYER_LIMIT_X,
  RIVER_RANGE,
  TOTAL_LENGTH,
  TRACK_LENGTH,
  buildJourneyWorld,
  getBiomeIndexAt,
  getBlendedLighting
} from './levels/journey-world';
import { createRenderPipeline } from './engine/Renderer';
import { createPhysicalSky } from './engine/SkyShader';
import { loadAllTextures } from './engine/Textures';
import { ParticleSystem } from './engine/ParticleSystem';
import { AudioEngine } from './engine/AudioEngine';
import { InputManager } from './engine/InputManager';
import { PlayerRig, type BikeLiveryId } from './entities/Player';
import { TrailRibbon } from './entities/TrailRibbon';
import { HUD } from './ui/HUD';

const BIKE_HALF_WIDTH = 0.48;
const GRAVITY = 31;
const JUMP_VY = 12.2;
const BASE_SPEED = 24;
const MAX_BOOST_SPEED = 47;
const MAX_NITRO_SPEED = 51;
const FIXED_DT = 1 / 120;
const BEST_TIME_KEY = 'dilli_to_himalaya_best_v1';
const BEST_SCORE_KEY = 'dilli_to_himalaya_score_v1';
const LIVERY_KEY = 'dilli_to_himalaya_livery_v1';

async function bootstrap(): Promise<void> {
  const shell = document.getElementById('app')!;
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const hudRoot = document.getElementById('hud-root')!;

  const params = new URLSearchParams(window.location.search);
  const startSParam = parseFloat(params.get('s') || '');
  const initialS = Number.isFinite(startSParam)
    ? Math.max(6, Math.min(TRACK_LENGTH - 20, startSParam))
    : 18;

  const savedLivery = (localStorage.getItem(LIVERY_KEY) as BikeLiveryId | null) || 'blue';
  let currentLivery: BikeLiveryId = savedLivery === 'saffron' || savedLivery === 'emerald' ? savedLivery : 'blue';

  let quality: QualityPreset = 'ultra';
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(BIOMES[0].fogColor, BIOMES[0].fogDensity);

  // camera.far >= 720 ensures the 520m physical SkyShader dome & distant peaks never clip!
  const camera = new THREE.PerspectiveCamera(58, 9 / 16, 0.2, 820);
  const pipeline = createRenderPipeline(canvas, scene, camera, quality);
  const sky = createPhysicalSky();
  scene.add(sky.mesh);
  scene.environment = sky.bakeEnvironment(pipeline.renderer);

  const audio = new AudioEngine();
  const player = new PlayerRig();
  player.setLivery(currentLivery);
  scene.add(player.root);
  scene.add(player.shadowBlob);

  let input: InputManager;

  const hud = new HUD(
    hudRoot,
    '5-Biome Indian Journey',
    'DILLI TO<br/>HIMALAYA',
    'Delhi → Farms → Temples → Mountains → Snow',
    TRACK_LENGTH,
    CHECKPOINT_S,
    quality,
    currentLivery,
    {
      onPlay: () => startGame(),
      onRestart: () => startGame(false),
      onToggleMute: () => {
        audio.unlock();
        audio.setMuted(!audio.muted);
        hud.setMuted(audio.muted);
      },
      onToggleQuality: () => {
        quality = quality === 'ultra' ? 'high' : 'ultra';
        pipeline.setQuality(quality);
        hud.setQuality(quality);
      },
      onSelectLivery: (id) => {
        currentLivery = id;
        player.setLivery(id);
        localStorage.setItem(LIVERY_KEY, id);
        audio.unlock();
        audio.jump();
      },
      onHorn: () => { audio.unlock(); input?.queueHorn(); },
      onJump: () => { audio.unlock(); input?.queueJump(); },
      onNitro: () => { audio.unlock(); input?.queueNitro(); }
    }
  );

  const textures = await loadAllTextures(pipeline.renderer);
  const world = buildJourneyWorld(textures, sky.sunDirection);
  scene.add(world.group);

  const particles = new ParticleSystem(textures.particlePuff, 340, 440);
  scene.add(particles.points);
  scene.add(particles.snowfall);

  const trail = new TrailRibbon();
  scene.add(trail.mesh);

  const state = {
    mode: 'title' as 'title' | 'playing' | 'crashed' | 'finished',
    s: initialS,
    x: 0,
    targetX: 0,
    y: 0,
    vx: 0,
    vy: 0,
    speed: 0,
    boostTimer: 0,
    nitroActive: 0,
    nitroCharge: 25,
    timer: 0,
    score: 0,
    bottles: 0,
    bottleCombo: 0,
    bottleComboTimer: 0,
    bestTime: parseFloat(localStorage.getItem(BEST_TIME_KEY) || '0') || 0,
    bestScore: parseInt(localStorage.getItem(BEST_SCORE_KEY) || '0', 10) || 0,
    boostCount: 0,
    crashCount: 0,
    checkpointS: initialS,
    lastBiomeIdx: getBiomeIndexAt(initialS),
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

  hud.setBest(state.bestTime, state.bestScore);

  input = new InputManager(
    shell,
    () => audio.unlock(),
    () => startGame(false),
    () => { if (state.mode === 'title' || state.mode === 'finished') startGame(false); }
  );

  function addNitro(amount: number): void {
    state.nitroCharge = Math.min(100, state.nitroCharge + amount);
  }

  function addScore(points: number): void {
    const mult = Math.min(5, Math.max(1, state.bottleCombo));
    state.score += points * mult;
    hud.setScoreCombo(state.score, state.bottleCombo);
  }

  function applyAtmosphere(s: number): void {
    const p = Math.max(0, Math.min(1, s / TRACK_LENGTH));
    sky.setProgress(p);
    const lit = getBlendedLighting(s);
    const fog = scene.fog as THREE.FogExp2;
    fog.color.copy(lit.fogColor);
    fog.density = lit.fogDensity;

    world.water.material.uniforms.uFogColor.value.copy(lit.fogColor);
    world.water.material.uniforms.uFogDensity.value = lit.fogDensity;
    world.water.material.uniforms.uSunDir.value.copy(sky.sunDirection);

    pipeline.sunLight.color.copy(lit.sunColor);
    pipeline.sunLight.intensity = lit.sunIntensity;
    pipeline.hemiLight.color.copy(lit.hemiSky);
    pipeline.hemiLight.groundColor.copy(lit.hemiGround);
    pipeline.hemiLight.intensity = lit.hemiIntensity;
    pipeline.renderer.toneMappingExposure = lit.exposure;

    player.setHeadlightStrength(lit.headlight);
    particles.snowfall.visible = lit.snowfall > 0.08;
    trail.mesh.visible = s > 2090;
    hud.setBiome(lit.biome.label, lit.biome.timeLabel);
    if (state.mode === 'title') {
      hud.updateStats(0, (s / TRACK_LENGTH) * 100, 0, false, state.nitroCharge);
    }
  }

  applyAtmosphere(state.s);

  function resetRun(play: boolean, useUrlStart = false): void {
    const startS = useUrlStart ? initialS : 18;
    state.mode = play ? 'playing' : 'title';
    state.s = startS;
    state.x = 0; state.targetX = 0; state.y = 0; state.vx = 0; state.vy = 0;
    state.speed = play ? BASE_SPEED * 0.85 : 0;
    state.boostTimer = 0; state.nitroActive = 0; state.nitroCharge = 35;
    state.timer = 0; state.score = 0;
    state.bottles = 0; state.bottleCombo = 0; state.bottleComboTimer = 0;
    state.boostCount = 0; state.crashCount = 0;
    state.checkpointS = startS;
    state.lastBiomeIdx = getBiomeIndexAt(startS);
    state.invulnTimer = 0; state.crashTimer = 0;
    state.shakeTimer = 0; state.crashFlash = 0; state.squash = 0;
    state.inWater = false; state.steerTilt = 0; state.coyoteTimer = 0; state.hornCooldown = 0;
    world.resetCollectibles();
    world.resetTraffic();
    world.resetRampsFrom(0);
    world.checkpoints.forEach((cp, idx) => {
      cp.reached = cp.s <= startS;
      const col = cp.reached ? '#1eb96d' : ['#52c41a', '#ff9922', '#9c6ade', '#55b4ff'][idx];
      cp.bannerMat?.color.set(col);
      cp.bannerMat?.emissive.set(col);
      cp.flagMat?.color.set(col);
      cp.flagMat?.emissive.set(col);
    });
    player.visual.rotation.set(0, 0, 0);
    trail.reset();
    hud.resetProgress();
    world.checkpoints.forEach((cp, idx) => { if (cp.reached) hud.markCheckpoint(idx); });
    applyAtmosphere(state.s);
    hud.setMode(state.mode);
  }

  function startGame(useUrlStart = initialS > 6): void {
    audio.unlock();
    resetRun(true, useUrlStart);
    audio.jump();
    input.vibrate(20);
  }

  function triggerCrash(): void {
    state.mode = 'crashed';
    state.crashTimer = 0.72;
    state.shakeTimer = 0.34;
    state.crashFlash = 0.95;
    state.crashCount += 1;
    state.boostTimer = 0;
    state.nitroActive = 0;
    state.bottleCombo = 0;
    state.vy = 5.6;
    state.speed = 6;
    audio.crash();
    input.vibrate([40, 30, 60]);
    const f = world.spline.getFrame(state.s);
    const hitPos = f.pos.clone().addScaledVector(f.right, state.x).addScaledVector(f.up, state.y + 0.8);
    particles.burst(hitPos, 24, '#f5c84b', 9, 5, 0.55);
    particles.burst(hitPos, 16, '#eef5fc', 8, 4, 0.6);
    hud.showToast(state.checkpointS > 20 ? 'CHECKPOINT' : 'CRASH! RETRY', 'crash', 0.9);
    hud.setScoreCombo(state.score, 1);
    trail.push(f, state.x, state.y, true);
  }

  function respawnAtCheckpoint(): void {
    state.mode = 'playing';
    state.s = state.checkpointS;
    state.x = 0; state.targetX = 0; state.y = 0.2; state.vx = 0; state.vy = 0;
    state.speed = BASE_SPEED * 0.9; state.invulnTimer = 1.25;
    state.boostTimer = 0; state.nitroActive = 0; state.inWater = false; state.crashFlash = 0;
    player.visual.rotation.set(0, 0, 0);
    world.resetRampsFrom(state.checkpointS - 5);
    trail.push(world.spline.getFrame(state.s), 0, 0, true);
  }

  function triggerFinish(): void {
    state.mode = 'finished';
    audio.finish();
    input.vibrate([30, 40, 30, 40, 80]);
    const t = state.timer;
    let isNewBest = false;
    if (state.bestTime === 0 || t < state.bestTime) {
      state.bestTime = t;
      localStorage.setItem(BEST_TIME_KEY, t.toFixed(3));
    }
    if (state.score > state.bestScore) {
      state.bestScore = Math.floor(state.score);
      localStorage.setItem(BEST_SCORE_KEY, String(state.bestScore));
      isNewBest = true;
    }
    hud.showFinish(t, state.bestTime, state.score, state.bestScore, isNewBest, state.bottles);
    const f = world.spline.getFrame(state.s);
    const origin = f.pos.clone().addScaledVector(f.right, state.x).addScaledVector(f.up, state.y + 1.8);
    ['#f5c84b', '#e03131', '#1eb96d', '#1969c7', '#ffffff'].forEach((col) => {
      particles.burst(origin, 14, col, 10, 8, 1.3);
    });
  }

  function stepPhysics(dt: number): void {
    if (state.mode === 'playing') {
      state.timer += dt;
      if (state.hornCooldown > 0) state.hornCooldown = Math.max(0, state.hornCooldown - dt);

      const kDir = input.keyDirection();
      if (kDir !== 0) {
        state.targetX = Math.max(-PLAYER_LIMIT_X, Math.min(PLAYER_LIMIT_X, state.targetX + kDir * 16.5 * dt));
      }

      // Critically-damped spring steering
      const force = (state.targetX - state.x) * 130 - state.vx * 21.5;
      state.vx += force * dt;
      state.x += state.vx * dt;
      if (state.x < -PLAYER_LIMIT_X) { state.x = -PLAYER_LIMIT_X; state.targetX = state.x; state.vx = 0; }
      if (state.x > PLAYER_LIMIT_X) { state.x = PLAYER_LIMIT_X; state.targetX = state.x; state.vx = 0; }

      const targetTilt = Math.max(-1, Math.min(1, state.vx * 0.085 + kDir * 0.15));
      state.steerTilt = THREE.MathUtils.lerp(state.steerTilt, targetTilt, 1 - Math.exp(-14 * dt));

      // Coyote-time Jump
      if (state.y <= 0.04 && state.vy <= 0.1) state.coyoteTimer = 0.09;
      else state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);

      if (input.consumeJump() && state.coyoteTimer > 0) {
        state.vy = JUMP_VY;
        state.coyoteTimer = 0;
        state.squash = 0.16;
        audio.jump();
        input.vibrate(14);
        const jf = world.spline.getFrame(state.s);
        particles.burst(
          jf.pos.clone().addScaledVector(jf.right, state.x).addScaledVector(jf.up, 0.2),
          8,
          state.s > 2090 ? '#eef5fc' : '#e6d8be',
          4.5, 2.0, 0.35
        );
      }

      // Delhi Twin-Tone Horn (`📣` / `H` — nudges nearby autos out of your lane!)
      if (input.consumeHorn() && state.hornCooldown <= 0) {
        state.hornCooldown = 0.65;
        audio.horn(false);
        player.triggerHornPulse();
        input.vibrate([15, 20, 15]);
        if (world.honkNear(state.s, state.x)) {
          setTimeout(() => audio.horn(true), 180);
          hud.showToast('SIDE BHAI!', 'biome', 0.72);
          addScore(40);
        }
      }

      // Active Nitro Trigger (`⚡` / Double-Tap / Shift / E)
      if (input.consumeNitro() && state.nitroCharge >= 30 && state.nitroActive <= 0) {
        state.nitroActive = 1.65 + (state.nitroCharge / 100) * 1.1;
        state.nitroCharge = Math.max(0, state.nitroCharge - 35);
        state.boostTimer = Math.max(state.boostTimer, state.nitroActive);
        state.shakeTimer = 0.18;
        audio.nitro();
        input.vibrate([25, 20, 45]);
        hud.showToast('NITRO OVERDRIVE!', 'boost', 1.0);
      }

      if (state.nitroActive > 0) {
        state.nitroActive = Math.max(0, state.nitroActive - dt);
        state.nitroCharge = Math.max(0, state.nitroCharge - dt * 16);
      }
      if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
      if (state.bottleComboTimer > 0) {
        state.bottleComboTimer = Math.max(0, state.bottleComboTimer - dt);
        if (state.bottleComboTimer === 0) {
          state.bottleCombo = 0;
          hud.setScoreCombo(state.score, 1);
        }
      }

      const nowInWater = state.s >= RIVER_RANGE.start && state.s <= RIVER_RANGE.end && state.y < 0.35;
      if (nowInWater && !state.inWater) {
        audio.splash();
        input.vibrate(28);
        hud.showToast('RIVER SPLASH', 'water', 0.72);
      }
      state.inWater = nowInWater;

      const isNitro = state.nitroActive > 0;
      const targetSpeed = isNitro
        ? MAX_NITRO_SPEED
        : state.boostTimer > 0
          ? MAX_BOOST_SPEED
          : nowInWater ? BASE_SPEED * 0.88 : BASE_SPEED;
      const speedRate = targetSpeed > state.speed ? 7.2 : 3.2;
      state.speed = THREE.MathUtils.lerp(state.speed, targetSpeed, 1 - Math.exp(-speedRate * dt));
      const dsMove = state.speed * dt;
      state.s += dsMove;
      state.score += dsMove * (isNitro ? 2.4 : 1.1);

      // Vertical jump & suspension squash
      const wasAir = state.y > 0.06;
      if (state.y > 0 || state.vy > 0) {
        state.vy -= GRAVITY * dt;
        state.y += state.vy * dt;
        if (state.y <= 0) {
          state.y = 0;
          if (wasAir && state.vy < -5) {
            state.squash = Math.min(0.28, Math.abs(state.vy) * 0.015);
            audio.land();
            input.vibrate(18);
            const lf = world.spline.getFrame(state.s);
            particles.burst(
              lf.pos.clone().addScaledVector(lf.right, state.x).addScaledVector(lf.up, 0.2),
              12,
              state.s > 2090 ? '#e8f1fa' : '#d8ccb8',
              6.0, 2.2, 0.42
            );
          }
          state.vy = 0;
        }
      }

      // Collect Glass Bottles (`🍾`)
      for (let i = 0; i < world.bottles.length; i++) {
        const b = world.bottles[i];
        if (b.collected) continue;
        if (Math.abs(state.s - b.s) > 1.85) continue;
        if (Math.abs(state.x - b.x) > 1.42) continue;
        if (Math.abs(state.y + 0.85 - b.y) > 1.55) continue;
        b.collected = true;
        b.mesh.visible = false;
        state.bottles += 1;
        state.bottleCombo = Math.min(5, state.bottleCombo + 1);
        state.bottleComboTimer = 2.4;
        addNitro(9);
        addScore(50);
        audio.bottle(state.bottleCombo);
        input.vibrate(10);
        hud.setBottles(state.bottles, true);
        particles.burst(b.basePos, 8, '#62f09a', 5.2, 3.0, 0.36);
      }

      // Boost ramps
      for (const r of world.ramps) {
        const ds = state.s - r.s;
        if (!r.triggered && Math.abs(ds) < r.length * 0.52 && Math.abs(state.x - r.x) < r.halfW + BIKE_HALF_WIDTH && state.y < r.height + 0.9) {
          const prog = Math.min(1, Math.max(0, (ds + r.length * 0.5) / r.length));
          if (state.y < prog * r.height) state.y = prog * r.height;
          if (prog > 0.56) {
            r.triggered = true;
            state.vy = r.launchVy;
            state.speed = Math.max(state.speed, r.boostSpeed);
            state.boostTimer = Math.max(state.boostTimer, 1.65);
            state.boostCount += 1;
            addNitro(14);
            addScore(100);
            audio.boost();
            input.vibrate([20, 20, 35]);
            hud.showToast(r.label || 'NITRO BOOST', 'boost', 0.95);
            const rf = world.spline.getFrame(state.s);
            particles.burst(rf.pos.clone().addScaledVector(rf.right, state.x).addScaledVector(rf.up, state.y + 0.45), 18, '#f5c84b', 8, 4.5, 0.5);
          }
        }
      }

      // Obstacle collisions, Nitro Smash, Jump-Over & Near-Miss bonuses!
      if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
      else {
        for (const obs of world.obstacles) {
          if (obs.smashed) continue;
          const ds = Math.abs(state.s - obs.s);
          const dx = Math.abs(state.x - obs.x);

          // Near-miss reward when slicing tightly past an auto or truck!
          if (
            !obs.nearMissGiven &&
            (obs.type === 'auto' || obs.type === 'truck') &&
            ds < obs.halfL + 0.5 &&
            dx > obs.halfW + BIKE_HALF_WIDTH &&
            dx < obs.halfW + BIKE_HALF_WIDTH + 1.35 &&
            state.y < 1.2
          ) {
            obs.nearMissGiven = true;
            addNitro(18);
            addScore(150);
            audio.nearMiss();
            input.vibrate(18);
            hud.showToast('CLOSE CALL! +150', 'bonus', 0.78);
          }

          if (ds > obs.halfL + 0.65) continue;
          if (dx > obs.halfW + BIKE_HALF_WIDTH) continue;

          if (state.y < obs.clearH - 0.16) {
            // Active Nitro smashes cleanly through barricades, hay & pumpkins!
            if (isNitro && (obs.type === 'barricade' || obs.type === 'hay' || obs.type === 'pumpkin')) {
              obs.smashed = true;
              if (obs.mesh) obs.mesh.visible = false;
              state.shakeTimer = 0.2;
              addScore(120);
              audio.smash();
              input.vibrate([20, 15, 25]);
              hud.showToast('SMASH! +120', 'boost', 0.7);
              const sf = world.spline.getFrame(obs.s);
              particles.burst(sf.pos.clone().addScaledVector(sf.right, obs.x).addScaledVector(sf.up, 0.9), 20, '#f5c84b', 10, 6, 0.55);
            } else {
              triggerCrash();
              break;
            }
          } else if (!obs.clearedGiven && (obs.type === 'auto' || obs.type === 'truck' || obs.type === 'tractor' || obs.type === 'barricade')) {
            obs.clearedGiven = true;
            addNitro(16);
            audio.bonus();
            if (obs.type === 'truck') { addScore(300); hud.showToast('TRUCK CLEARED! +300', 'bonus', 1.15); }
            else if (obs.type === 'tractor') { addScore(250); hud.showToast('TRACTOR CLEARED! +250', 'bonus', 1.15); }
            else if (obs.type === 'auto') { addScore(180); hud.showToast('AUTO CLEARED! +180', 'bonus', 0.95); }
            else { addScore(100); hud.showToast('CLEAN JUMP!', 'bonus', 0.7); }
          }
        }
      }

      world.checkpoints.forEach((cp, idx) => {
        if (!cp.reached && state.s >= cp.s) {
          cp.reached = true;
          state.checkpointS = cp.s;
          cp.bannerMat?.color.set('#1eb96d');
          cp.bannerMat?.emissive.set('#14804a');
          cp.flagMat?.color.set('#1eb96d');
          cp.flagMat?.emissive.set('#14804a');
          hud.markCheckpoint(idx);
          audio.checkpoint();
          input.vibrate(25);
        }
      });

      const curBiomeIdx = getBiomeIndexAt(state.s);
      if (curBiomeIdx !== state.lastBiomeIdx) {
        state.lastBiomeIdx = curBiomeIdx;
        const b = BIOMES[curBiomeIdx];
        hud.showToast(`${b.label} · ${b.timeLabel}`, 'biome', 1.4);
      }

      if (state.s >= TRACK_LENGTH) triggerFinish();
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
      state.s = Math.min(TOTAL_LENGTH - 12, state.s + state.speed * dt);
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

  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  let camInit = false;
  let lastTime = performance.now();
  let accumulator = 0;
  let elapsed = 0;
  const shadowTexelWorld = (48 * 2) / 2048;

  function loop(now: number): void {
    requestAnimationFrame(loop);
    const frameDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += frameDt;

    if (state.mode === 'playing') {
      const dragNorm = input.consumeDragNormalized();
      if (Math.abs(dragNorm) > 0) {
        state.targetX = Math.max(
          -PLAYER_LIMIT_X,
          Math.min(PLAYER_LIMIT_X, state.targetX + dragNorm * 15.2)
        );
      }
    } else {
      input.consumeDragNormalized();
    }

    accumulator += frameDt;
    while (accumulator >= FIXED_DT) {
      stepPhysics(FIXED_DT);
      accumulator -= FIXED_DT;
    }

    applyAtmosphere(state.s);
    hud.tickToast(frameDt);

    const pf = world.spline.place(player.root, state.s, state.x, state.y);
    world.update(elapsed, frameDt, pf.pos, pf.fwd, state.s);

    const boosting = state.boostTimer > 0 || state.nitroActive > 0;
    if (state.mode !== 'crashed' && state.mode !== 'finished') {
      player.updatePose(
        frameDt,
        state.steerTilt,
        state.vy,
        state.speed,
        state.squash,
        state.invulnTimer,
        state.mode === 'title',
        elapsed,
        boosting
      );
    }

    if (state.mode === 'playing') {
      if (state.y < 0.14 && (Math.abs(state.vx) > 2.2 || state.inWater || boosting || state.s > 2090)) {
        const rearP = pf.pos.clone()
          .addScaledVector(pf.right, state.x + (Math.random() - 0.5) * 0.3)
          .addScaledVector(pf.fwd, -0.95)
          .addScaledVector(pf.up, 0.18);
        if (state.inWater) {
          particles.spawn(rearP, { x: (Math.random() - 0.5) * 4.2, y: 3.0 + Math.random() * 4.0, z: (Math.random() - 0.5) * 3.0 }, '#8ce0f5', 0.42);
        } else if (boosting) {
          particles.spawn(rearP, { x: (Math.random() - 0.5) * 2.8, y: 1.5 + Math.random() * 2.2, z: (Math.random() - 0.5) * 2.2 }, state.nitroActive > 0 ? '#7cf5ff' : '#f5c84b', 0.3);
        } else if (state.s > 2090) {
          particles.spawn(rearP, { x: -state.vx * 0.24, y: 1.1 + Math.random() * 1.5, z: (Math.random() - 0.5) * 1.4 }, '#eef5fc', 0.36);
        }
      }

      if (state.s > 2090) {
        state.trailTick += frameDt;
        if (state.trailTick >= 0.03) {
          state.trailTick = 0;
          trail.push(pf, state.x, state.y, false);
        }
      }

      hud.updateStats(state.timer, (state.s / TRACK_LENGTH) * 100, state.speed, boosting, state.nitroCharge);
      hud.setScoreCombo(state.score, state.bottleCombo);
    }

    player.shadowBlob.position.copy(pf.pos).addScaledVector(pf.right, state.x).addScaledVector(pf.up, 0.04);
    player.shadowBlob.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pf.up);
    const shS = Math.max(0.45, 1.0 - state.y * 0.09);
    player.shadowBlob.scale.set(0.62 * shS, 1.42 * shS, 1);

    const snapX = Math.round(pf.pos.x / shadowTexelWorld) * shadowTexelWorld;
    const snapY = Math.round(pf.pos.y / shadowTexelWorld) * shadowTexelWorld;
    const snapZ = Math.round(pf.pos.z / shadowTexelWorld) * shadowTexelWorld;
    pipeline.sunLight.target.position.set(snapX, snapY, snapZ);
    pipeline.sunLight.position.set(snapX, snapY, snapZ).addScaledVector(sky.sunDirection, 64);
    pipeline.sunLight.target.updateMatrixWorld();

    const backDist = state.mode === 'title' ? 5.9 : 6.7 + Math.max(0, state.speed - BASE_SPEED) * 0.06;
    const camHeight = state.mode === 'title' ? 2.75 : 3.35 + state.y * 0.34;
    const lookAhead = state.mode === 'title' ? 26 : 21 + state.speed * 0.16;
    const fAhead = world.spline.getFrame(Math.min(TOTAL_LENGTH, state.s + lookAhead));

    const targetPos = pf.pos.clone()
      .addScaledVector(pf.fwd, -backDist)
      .addScaledVector(pf.right, state.x * 0.80)
      .addScaledVector(pf.up, camHeight);
    const targetLook = fAhead.pos.clone()
      .addScaledVector(fAhead.right, state.x * 0.52)
      .addScaledVector(fAhead.up, 1.5 + state.y * 0.24);

    if (!camInit) {
      camPos.copy(targetPos);
      camLook.copy(targetLook);
      camInit = true;
    } else {
      camPos.lerp(targetPos, 1 - Math.exp(-10.5 * frameDt));
      camLook.lerp(targetLook, 1 - Math.exp(-12.5 * frameDt));
    }

    const shake = state.shakeTimer > 0 ? state.shakeTimer * 0.75 : 0;
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - frameDt);
    camera.position.copy(camPos);
    if (shake > 0) {
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
    }
    camera.lookAt(camLook);

    const desiredRoll = -state.steerTilt * 0.055 + pf.bank * 0.3;
    state.smoothRoll = THREE.MathUtils.lerp(state.smoothRoll, desiredRoll, 1 - Math.exp(-9 * frameDt));
    camera.rotateZ(state.smoothRoll);

    const targetFov = state.mode === 'playing'
      ? 60 + Math.max(0, (state.speed - BASE_SPEED) * 0.72) + (state.nitroActive > 0 ? 7.5 : boosting ? 4.5 : 0)
      : 57;
    if (Math.abs(camera.fov - targetFov) > 0.04) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-7 * frameDt));
      camera.updateProjectionMatrix();
    }

    sky.update(elapsed, camera.position);
    particles.update(frameDt, elapsed, pf.pos, pf.fwd);

    const inBarn = Math.abs(state.s - BARN_PASS_S) < 9.5;
    audio.updateAmbience(state.speed, Math.abs(state.vx), state.mode === 'playing', state.y > 0.3, state.inWater, inBarn, boosting);

    const boostAmt = boosting ? Math.min(1, Math.max(state.boostTimer, state.nitroActive) * 1.15) : 0;
    const speedNorm = state.mode === 'playing' ? Math.min(1, Math.max(0, (state.speed - 20) / 30)) : 0;
    pipeline.render(boostAmt, speedNorm, state.crashFlash);
  }

  (window as unknown as { __GAME__: unknown }).__GAME__ = {
    getState: () => ({
      mode: state.mode,
      biome: BIOMES[getBiomeIndexAt(state.s)].id,
      s: Number(state.s.toFixed(2)),
      x: Number(state.x.toFixed(2)),
      y: Number(state.y.toFixed(2)),
      speed: Number(state.speed.toFixed(2)),
      bottles: state.bottles,
      score: Math.floor(state.score),
      combo: state.bottleCombo,
      nitro: Math.round(state.nitroCharge),
      livery: currentLivery,
      timer: Number(state.timer.toFixed(2)),
      quality,
      crashCount: state.crashCount
    }),
    start: () => startGame(false),
    restart: () => startGame(false),
    jumpTo: (s: number) => {
      state.s = Math.max(6, Math.min(TRACK_LENGTH - 20, s));
      state.checkpointS = state.s;
      state.lastBiomeIdx = getBiomeIndexAt(state.s);
      camInit = false;
      applyAtmosphere(state.s);
    }
  };

  requestAnimationFrame(loop);
}

bootstrap().catch((err) => {
  console.error('Failed to initialize Dilli to Himalaya:', err);
});
