import './ui/style.css';
import * as THREE from 'three';
import { LEVEL_1_FARM } from './levels/level1-farm';
import type { CheckpointSpec, QualityPreset, RampSpec } from './levels/types';
import { createRenderPipeline } from './engine/Renderer';
import { createPhysicalSky } from './engine/SkyShader';
import { loadAllTextures } from './engine/Textures';
import { ParticleSystem } from './engine/ParticleSystem';
import { AudioEngine } from './engine/AudioEngine';
import { InputManager } from './engine/InputManager';
import { TrackSpline } from './track/TrackSpline';
import { buildTrackWorld } from './track/TrackMesh';
import { AssetsFactory } from './entities/AssetsFactory';
import { PlayerRig } from './entities/Player';
import { TrailRibbon } from './entities/TrailRibbon';
import { HUD } from './ui/HUD';

interface LiveRamp extends RampSpec {
  halfW: number;
  triggered: boolean;
}

interface LiveObstacle {
  s: number;
  x: number;
  halfW: number;
  halfL: number;
  clearH: number;
  type: string;
}

const BIKE_HALF_WIDTH = 0.48;
const GRAVITY = 31;
const FIXED_DT = 1 / 120;
const BEST_KEY = 'snow_bike_ultra_lvl1_best_v1';

async function bootstrap(): Promise<void> {
  const shell = document.getElementById('app')!;
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const hudRoot = document.getElementById('hud-root')!;
  const level = LEVEL_1_FARM;

  let quality: QualityPreset = 'ultra';
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#b6cfe6', 0.0029);

  const camera = new THREE.PerspectiveCamera(58, 9 / 16, 0.2, 620);
  const pipeline = createRenderPipeline(canvas, scene, camera, quality);
  const sky = createPhysicalSky();
  scene.add(sky.mesh);
  scene.environment = sky.bakeEnvironment(pipeline.renderer);

  const audio = new AudioEngine();
  const hud = new HUD(
    hudRoot,
    level.name,
    'Ride the alpine snow pass, hit boost ramps & clear the tractor',
    level.trackLength,
    level.checkpoints.map((c) => c.s),
    quality,
    {
      onPlay: () => startGame(),
      onRestart: () => startGame(),
      onToggleMute: () => {
        audio.unlock();
        audio.setMuted(!audio.muted);
        hud.setMuted(audio.muted);
      },
      onToggleQuality: () => {
        quality = quality === 'ultra' ? 'high' : 'ultra';
        pipeline.setQuality(quality);
        hud.setQuality(quality);
      }
    }
  );

  const textures = await loadAllTextures(pipeline.renderer);
  const spline = new TrackSpline(level.controlPoints, level.trackLength + level.runoutLength);
  const trackWorld = buildTrackWorld(level, spline, textures, sky.sunDirection);
  scene.add(trackWorld.group);

  const factory = new AssetsFactory(textures, sky.sunDirection);
  const particles = new ParticleSystem(textures.particlePuff, 300, 380);
  scene.add(particles.points);
  scene.add(particles.snowfall);

  const trail = new TrailRibbon();
  scene.add(trail.mesh);

  const player = new PlayerRig();
  scene.add(player.root);
  scene.add(player.shadowBlob);

  // Build world scenery
  const hw = level.trackHalfWidth;
  const stream = level.streamRange;
  const barnS = level.barnPassThroughS ?? -999;

  // Continuous weathered timber fences + reflective alpine road guideposts
  for (let s = 18; s < level.trackLength; s += 8) {
    if (stream && s > stream.start - 6 && s < stream.end + 6) continue;
    if (s > barnS - 18 && s < barnS + 18) continue;
    for (const fx of [-hw - 0.55, hw + 0.55]) {
      const seg = factory.createWoodWall(8.15);
      seg.scale.set(1, 0.74, 1);
      spline.place(seg, s, fx, 0);
      seg.rotateY(Math.PI / 2);
      scene.add(seg);
    }
    if (s % 24 === 18) {
      for (const fx of [-hw + 0.25, hw - 0.25]) {
        const post = factory.createGuidePost();
        spline.place(post, s, fx, 0.14);
        scene.add(post);
      }
    }
  }

  // Instanced alpha-cutout frosted spruce forest (2 draw calls total!)
  const totalLen = level.trackLength + level.runoutLength;
  const forestPlacements: { matrix: THREE.Matrix4; seed: number }[] = [];
  const tempDummy = new THREE.Object3D();
  for (let s = 8; s < totalLen; s += 11) {
    if (s > barnS - 15 && s < barnS + 15) continue;
    for (const side of [-1, 1]) {
      const h1 = Math.sin(s * 1.37 + side * 2.1) * 0.5 + 0.5;
      spline.place(tempDummy, s + (h1 - 0.5) * 4, side * (hw + 4.8 + h1 * 10.5), 1.35);
      tempDummy.scale.setScalar(0.95 + h1 * 0.65);
      tempDummy.updateMatrix();
      forestPlacements.push({ matrix: tempDummy.matrix.clone(), seed: Math.floor(s + side * 3) });

      if (s % 22 < 11) {
        const h2 = Math.cos(s * 0.91 + side * 1.7) * 0.5 + 0.5;
        spline.place(tempDummy, s + 5, side * (hw + 17.5 + h2 * 18), 3.3);
        tempDummy.scale.setScalar(1.22 + h2 * 0.85);
        tempDummy.updateMatrix();
        forestPlacements.push({ matrix: tempDummy.matrix.clone(), seed: Math.floor(s * 2 + side) });
      }
    }
  }
  scene.add(factory.buildInstancedSpruceForest(forestPlacements));

  for (const b of level.barns) {
    const barn = factory.createBlueBarnDecorative(b.scale ?? 1);
    spline.place(barn, b.s, b.x, b.y ?? 2.3);
    if (b.rotY) barn.rotateY(b.rotY);
    scene.add(barn);
  }
  for (const siloSpec of level.silos) {
    const silo = factory.createSilo(siloSpec.scale ?? 1);
    spline.place(silo, siloSpec.s, siloSpec.x, siloSpec.y ?? 2.4);
    scene.add(silo);
  }
  if (level.windmillPlacement) {
    const wm = factory.createWindmill();
    spline.place(wm, level.windmillPlacement.s, level.windmillPlacement.x, level.windmillPlacement.y ?? 2.2);
    if (level.windmillPlacement.rotY) wm.rotateY(level.windmillPlacement.rotY);
    scene.add(wm);
  }

  const startArch = factory.createArch(false, '#1969c7', 6.1, 13.0, false);
  spline.place(startArch.group, 28, 0, 0);
  scene.add(startArch.group);

  const liveObstacles: LiveObstacle[] = [];
  if (level.barnPassThroughS !== undefined) {
    const barnTunnel = factory.createPassThroughBarn();
    spline.place(barnTunnel, level.barnPassThroughS, 0, 0);
    scene.add(barnTunnel);
    liveObstacles.push({ s: level.barnPassThroughS, x: -5.2, halfW: 1.0, halfL: 8.6, clearH: 9.0, type: 'wall' });
    liveObstacles.push({ s: level.barnPassThroughS, x: 5.2, halfW: 1.0, halfL: 8.6, clearH: 9.0, type: 'wall' });
  }

  if (stream) {
    for (let s = stream.start; s <= stream.end; s += 6.5) {
      for (const rx of [-hw - 0.45, hw + 0.45]) {
        const rock = factory.createRock(0.95 + Math.random() * 0.4);
        spline.place(rock, s, rx, 0);
        scene.add(rock);
      }
    }
  }

  for (let s = 32; s < level.trackLength; s += 38) {
    const side = s % 76 < 38 ? -1 : 1;
    const hay = factory.createHayBale(1.0);
    spline.place(hay, s, side * (hw + 2.5), 0.35);
    hay.rotateY(0.45);
    scene.add(hay);
    const pk = factory.createPumpkin(1.08);
    spline.place(pk, s + 6, -side * (hw + 2.1), 0.35);
    scene.add(pk);
  }

  const checkpoints: CheckpointSpec[] = level.checkpoints.map((cp) => {
    const arch = factory.createArch(false, '#e6b21e', 6.2, 13.0, true);
    spline.place(arch.group, cp.s, 0, 0);
    scene.add(arch.group);
    return { id: cp.id, s: cp.s, reached: false, bannerMat: arch.bannerMat, flagMat: arch.flagMat };
  });

  const finishArch = factory.createArch(true, '#c42b2b', 6.9, 13.2, false);
  spline.place(finishArch.group, level.trackLength, 0, 0);
  scene.add(finishArch.group);

  const liveRamps: LiveRamp[] = level.ramps.map((r) => {
    const mesh = factory.createBoostRamp(r.width, r.length, r.height);
    spline.place(mesh, r.s, r.x, 0);
    scene.add(mesh);
    return { ...r, halfW: r.width * 0.56, triggered: false };
  });

  for (const spec of level.obstacles) {
    const scale = spec.scale ?? 1;
    let mesh: THREE.Object3D;
    let halfW = 0.85 * scale;
    let halfL = 0.85 * scale;
    let clearH = 1.2 * scale;
    if (spec.type === 'spruce') {
      mesh = factory.createSpruceTree(scale, Math.floor(spec.s));
      halfW = 0.95 * scale; halfL = 0.95 * scale; clearH = 6.5 * scale;
    } else if (spec.type === 'hay') {
      mesh = factory.createHayBale(scale);
      halfW = 0.85 * scale; halfL = 0.85 * scale; clearH = 1.65 * scale;
    } else if (spec.type === 'pumpkin') {
      mesh = factory.createPumpkin(scale);
      halfW = 0.72 * scale; halfL = 0.72 * scale; clearH = 1.05 * scale;
    } else if (spec.type === 'rock') {
      mesh = factory.createRock(scale);
      halfW = 0.92 * scale; halfL = 0.85 * scale; clearH = 1.2 * scale;
    } else if (spec.type === 'wall') {
      const w = spec.width ?? 3.4;
      mesh = factory.createWoodWall(w);
      halfW = w * 0.48; halfL = 0.45; clearH = 1.25;
    } else {
      mesh = factory.createTractor();
      halfW = 1.3; halfL = 2.25; clearH = 2.85;
    }
    spline.place(mesh, spec.s, spec.x, 0);
    if (spec.rotY) mesh.rotateY(spec.rotY);
    scene.add(mesh);
    liveObstacles.push({ s: spec.s, x: spec.x, halfW, halfL, clearH, type: spec.type });
  }

  // Smooth spring-driven physics state (eliminates touch & frame jitter!)
  const state = {
    mode: 'title' as 'title' | 'playing' | 'crashed' | 'finished',
    s: 6, x: 0, targetX: 0, y: 0, vx: 0, vy: 0, speed: 0,
    boostTimer: 0, timer: 0,
    bestTime: parseFloat(localStorage.getItem(BEST_KEY) || '0') || 0,
    boostCount: 0, crashCount: 0, checkpointS: 6,
    invulnTimer: 0, crashTimer: 0, shakeTimer: 0, crashFlash: 0,
    squash: 0, inWater: false, tractorBonusGiven: false, trailTick: 0,
    steerTilt: 0, smoothRoll: 0
  };

  hud.setBestTime(state.bestTime);

  const input = new InputManager(
    shell,
    () => audio.unlock(),
    () => startGame(),
    () => { if (state.mode === 'title' || state.mode === 'finished') startGame(); }
  );

  function resetRun(play: boolean): void {
    state.mode = play ? 'playing' : 'title';
    state.s = 6; state.x = 0; state.targetX = 0; state.y = 0; state.vx = 0; state.vy = 0;
    state.speed = play ? 18 : 0;
    state.boostTimer = 0; state.timer = 0; state.boostCount = 0; state.crashCount = 0;
    state.checkpointS = 6; state.invulnTimer = 0; state.crashTimer = 0;
    state.shakeTimer = 0; state.crashFlash = 0; state.squash = 0;
    state.inWater = false; state.tractorBonusGiven = false; state.steerTilt = 0;
    liveRamps.forEach((r) => { r.triggered = false; });
    checkpoints.forEach((cp) => {
      cp.reached = false;
      cp.bannerMat?.color.set('#e6b21e');
      cp.bannerMat?.emissive.set('#e6b21e');
      cp.flagMat?.color.set('#e6b21e');
      cp.flagMat?.emissive.set('#e6b21e');
    });
    trail.reset();
    hud.resetProgress();
    hud.setMode(state.mode);
  }

  function startGame(): void {
    audio.unlock();
    resetRun(true);
    audio.jump();
    input.vibrate(20);
  }

  function triggerCrash(): void {
    state.mode = 'crashed';
    state.crashTimer = 0.72;
    state.shakeTimer = 0.32;
    state.crashFlash = 0.95;
    state.crashCount += 1;
    state.boostTimer = 0;
    state.vy = 5.8;
    state.speed = 6;
    audio.crash();
    input.vibrate([40, 30, 60]);
    const f = spline.getFrame(state.s);
    const hitPos = f.pos.clone().addScaledVector(f.right, state.x).addScaledVector(f.up, state.y + 0.8);
    particles.burst(hitPos, 28, '#eef5fc', 10, 6, 0.7);
    particles.burst(hitPos, 10, '#f5c84b', 8, 5, 0.55);
    hud.showToast(state.checkpointS > 20 ? 'CHECKPOINT' : 'CRASH! RETRY', 'crash', 0.9);
    trail.push(f, state.x, state.y, true);
  }

  function respawnAtCheckpoint(): void {
    state.mode = 'playing';
    state.s = state.checkpointS;
    state.x = 0; state.targetX = 0; state.y = 0.2; state.vx = 0; state.vy = 0;
    state.speed = 20; state.invulnTimer = 1.15;
    state.boostTimer = 0; state.inWater = false; state.crashFlash = 0;
    player.visual.rotation.set(0, 0, 0);
    liveRamps.forEach((r) => { if (r.s >= state.checkpointS - 5) r.triggered = false; });
    trail.push(spline.getFrame(state.s), 0, 0, true);
  }

  function triggerFinish(): void {
    state.mode = 'finished';
    audio.finish();
    input.vibrate([30, 40, 30, 40, 80]);
    const t = state.timer;
    let isNewBest = false;
    if (state.bestTime === 0 || t < state.bestTime) {
      state.bestTime = t;
      localStorage.setItem(BEST_KEY, t.toFixed(3));
      isNewBest = true;
    }
    hud.showFinish(t, state.bestTime, isNewBest, state.boostCount, state.crashCount);
    const f = spline.getFrame(state.s);
    const origin = f.pos.clone().addScaledVector(f.right, state.x).addScaledVector(f.up, state.y + 1.8);
    ['#f5c84b', '#e03131', '#1eb96d', '#1969c7', '#ffffff'].forEach((col) => {
      particles.burst(origin, 14, col, 10, 8, 1.3);
    });
  }

  function stepPhysics(dt: number): void {
    if (state.mode === 'playing') {
      state.timer += dt;

      // Keyboard moves targetX smoothly
      const kDir = input.keyDirection();
      if (kDir !== 0) {
        state.targetX = Math.max(-level.playerLimitX, Math.min(level.playerLimitX, state.targetX + kDir * 15.5 * dt));
      }

      // Critically-damped spring steering (zero snapping / liquid smooth on phones & desktop!)
      const stiffness = 125;
      const damping = 21;
      const force = (state.targetX - state.x) * stiffness - state.vx * damping;
      state.vx += force * dt;
      state.x += state.vx * dt;
      if (state.x < -level.playerLimitX) { state.x = -level.playerLimitX; state.targetX = state.x; state.vx = 0; }
      if (state.x > level.playerLimitX) { state.x = level.playerLimitX; state.targetX = state.x; state.vx = 0; }

      const targetTilt = Math.max(-1, Math.min(1, state.vx * 0.085 + kDir * 0.15));
      state.steerTilt = THREE.MathUtils.lerp(state.steerTilt, targetTilt, 1 - Math.exp(-14 * dt));

      if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
      const nowInWater = Boolean(stream && state.s >= stream.start && state.s <= stream.end && state.y < 0.35);
      if (nowInWater && !state.inWater) {
        audio.splash();
        input.vibrate(28);
        hud.showToast('SPLASH', 'water', 0.72);
      }
      state.inWater = nowInWater;

      const targetSpeed = state.boostTimer > 0
        ? level.maxBoostSpeed
        : nowInWater ? level.baseSpeed * 0.9 : level.baseSpeed;
      const speedRate = targetSpeed > state.speed ? 6.5 : 3.2;
      state.speed = THREE.MathUtils.lerp(state.speed, targetSpeed, 1 - Math.exp(-speedRate * dt));
      state.s += state.speed * dt;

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
            input.vibrate(20);
            const lf = spline.getFrame(state.s);
            particles.burst(lf.pos.clone().addScaledVector(lf.right, state.x).addScaledVector(lf.up, 0.25), 14, '#e8f1fa', 6.5, 2.5, 0.44);
          }
          state.vy = 0;
        }
      }

      // Boost ramps
      for (const r of liveRamps) {
        const ds = state.s - r.s;
        if (!r.triggered && Math.abs(ds) < r.length * 0.52 && Math.abs(state.x - r.x) < r.halfW + BIKE_HALF_WIDTH && state.y < r.height + 0.9) {
          const prog = Math.min(1, Math.max(0, (ds + r.length * 0.5) / r.length));
          if (state.y < prog * r.height) state.y = prog * r.height;
          if (prog > 0.56) {
            r.triggered = true;
            state.vy = r.launchVy;
            state.speed = Math.max(state.speed, r.boostSpeed);
            state.boostTimer = Math.max(state.boostTimer, 1.6);
            state.boostCount += 1;
            audio.boost();
            input.vibrate([20, 20, 35]);
            hud.showToast(r.isTractorLaunch ? 'BIG BOOST' : 'BOOST', 'boost', 0.9);
            const rf = spline.getFrame(state.s);
            particles.burst(rf.pos.clone().addScaledVector(rf.right, state.x).addScaledVector(rf.up, state.y + 0.45), 18, '#f5c84b', 8, 4.5, 0.5);
          }
        }
      }

      if (
        !state.tractorBonusGiven &&
        level.tractorS !== undefined &&
        Math.abs(state.s - level.tractorS) < 3.0 &&
        Math.abs(state.x - (level.tractorX ?? 0)) < 2.1 &&
        state.y > 2.3
      ) {
        state.tractorBonusGiven = true;
        audio.bonus();
        hud.showToast('CLEARED TRACTOR', 'bonus', 1.2);
      }

      if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
      else {
        for (const obs of liveObstacles) {
          if (Math.abs(state.s - obs.s) > obs.halfL + 0.65) continue;
          if (Math.abs(state.x - obs.x) > obs.halfW + BIKE_HALF_WIDTH) continue;
          if (state.y < obs.clearH - 0.15) {
            triggerCrash();
            break;
          }
        }
      }

      checkpoints.forEach((cp, idx) => {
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
          hud.showToast(`CHECKPOINT ${idx + 1}`, 'checkpoint', 1.1);
        }
      });

      if (state.s >= level.trackLength) triggerFinish();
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

  hud.hideLoading();

  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  let camInit = false;
  let lastTime = performance.now();
  let accumulator = 0;
  let elapsed = 0;

  // Shadow texel snap size prevents shadow crawling/shimmering on snow!
  const shadowTexelWorld = (48 * 2) / 2048;

  function loop(now: number): void {
    requestAnimationFrame(loop);
    const frameDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += frameDt;

    // Feed touch drag into smooth targetX instead of snapping state.x!
    if (state.mode === 'playing') {
      const dragNorm = input.consumeDragNormalized();
      if (Math.abs(dragNorm) > 0) {
        state.targetX = Math.max(
          -level.playerLimitX,
          Math.min(level.playerLimitX, state.targetX + dragNorm * 15.2)
        );
      }
    } else {
      input.consumeDragNormalized();
    }

    // Fixed-timestep physics loop (120Hz internal step = buttery consistent motion!)
    accumulator += frameDt;
    while (accumulator >= FIXED_DT) {
      stepPhysics(FIXED_DT);
      accumulator -= FIXED_DT;
    }

    factory.updateAnimations(elapsed, frameDt);
    trackWorld.water?.update(elapsed);
    hud.tickToast(frameDt);

    // Update snow bike world placement & spinning/leaning rig
    const pf = spline.place(player.root, state.s, state.x, state.y);
    if (state.mode !== 'crashed' && state.mode !== 'finished') {
      player.updatePose(
        frameDt,
        state.steerTilt,
        state.vy,
        state.speed,
        state.squash,
        state.invulnTimer,
        state.mode === 'title',
        elapsed
      );
    }

    // Tire rut trail + rear tire rooster-tail snow spray
    if (state.mode === 'playing') {
      const fNow = pf;
      if (state.y < 0.14 && (Math.abs(state.vx) > 2.2 || state.inWater || state.boostTimer > 0 || state.speed > 18)) {
        const rearP = fNow.pos.clone()
          .addScaledVector(fNow.right, state.x + (Math.random() - 0.5) * 0.35)
          .addScaledVector(fNow.fwd, -0.95)
          .addScaledVector(fNow.up, 0.18);
        if (state.inWater) {
          particles.spawn(rearP, { x: (Math.random() - 0.5) * 4.5, y: 3.0 + Math.random() * 4.2, z: (Math.random() - 0.5) * 3.5 }, '#8ce0f5', 0.42);
        } else if (state.boostTimer > 0) {
          particles.spawn(rearP, { x: (Math.random() - 0.5) * 2.8, y: 1.4 + Math.random() * 2.0, z: (Math.random() - 0.5) * 2.5 }, '#f5c84b', 0.3);
          particles.spawn(rearP, { x: -state.vx * 0.2, y: 1.5 + Math.random() * 1.6, z: (Math.random() - 0.5) * 2.0 }, '#eef5fc', 0.42);
        } else {
          particles.spawn(rearP, { x: -state.vx * 0.24 + (Math.random() - 0.5) * 1.8, y: 1.0 + Math.random() * 1.7, z: (Math.random() - 0.5) * 1.4 }, '#eef5fc', 0.38);
        }
      }

      state.trailTick += frameDt;
      if (state.trailTick >= 0.03) {
        state.trailTick = 0;
        trail.push(fNow, state.x, state.y, false);
      }

      hud.updateStats(state.timer, (state.s / level.trackLength) * 100, state.speed, state.boostTimer > 0);
    }

    // Elongated motorcycle contact shadow
    player.shadowBlob.position.copy(pf.pos).addScaledVector(pf.right, state.x).addScaledVector(pf.up, 0.04);
    player.shadowBlob.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pf.up);
    const shS = Math.max(0.45, 1.0 - state.y * 0.09);
    player.shadowBlob.scale.set(0.62 * shS, 1.42 * shS, 1);

    // Texel-snapped sun shadow frustum (zero shadow swimming!)
    const snapX = Math.round(pf.pos.x / shadowTexelWorld) * shadowTexelWorld;
    const snapY = Math.round(pf.pos.y / shadowTexelWorld) * shadowTexelWorld;
    const snapZ = Math.round(pf.pos.z / shadowTexelWorld) * shadowTexelWorld;
    pipeline.sunLight.target.position.set(snapX, snapY, snapZ);
    pipeline.sunLight.position.set(snapX, snapY, snapZ).addScaledVector(sky.sunDirection, 64);
    pipeline.sunLight.target.updateMatrixWorld();

    // Silky smooth frame-rate-independent chase camera behind the bike
    const backDist = state.mode === 'title' ? 5.6 : 6.6 + Math.max(0, state.speed - level.baseSpeed) * 0.06;
    const camHeight = state.mode === 'title' ? 2.65 : 3.2 + state.y * 0.32;
    const lookAhead = state.mode === 'title' ? 24 : 19 + state.speed * 0.16;
    const fAhead = spline.getFrame(Math.min(totalLen, state.s + lookAhead));

    const targetPos = pf.pos.clone()
      .addScaledVector(pf.fwd, -backDist)
      .addScaledVector(pf.right, state.x * 0.72)
      .addScaledVector(pf.up, camHeight);
    const targetLook = fAhead.pos.clone()
      .addScaledVector(fAhead.right, state.x * 0.45)
      .addScaledVector(fAhead.up, 1.4 + state.y * 0.25);

    if (!camInit) {
      camPos.copy(targetPos);
      camLook.copy(targetLook);
      camInit = true;
    } else {
      const kPos = 1 - Math.exp(-10.5 * frameDt);
      const kLook = 1 - Math.exp(-12.5 * frameDt);
      camPos.lerp(targetPos, kPos);
      camLook.lerp(targetLook, kLook);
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
      ? 59 + Math.max(0, (state.speed - level.baseSpeed) * 0.8) + (state.boostTimer > 0 ? 5 : 0)
      : 56;
    if (Math.abs(camera.fov - targetFov) > 0.04) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-7 * frameDt));
      camera.updateProjectionMatrix();
    }

    sky.update(elapsed, camera.position);
    particles.update(frameDt, elapsed, pf.pos, pf.fwd);

    const inBarn = Math.abs(state.s - barnS) < 9.5;
    audio.updateAmbience(state.speed, Math.abs(state.vx), state.mode === 'playing', state.y > 0.3, state.inWater, inBarn);

    const boostAmt = state.boostTimer > 0 ? Math.min(1, state.boostTimer * 1.15) : 0;
    const speedNorm = state.mode === 'playing' ? Math.min(1, Math.max(0, (state.speed - 18) / 30)) : 0;
    pipeline.render(boostAmt, speedNorm, state.crashFlash);
  }

  (window as unknown as { __GAME__: unknown }).__GAME__ = {
    getState: () => ({
      mode: state.mode, s: Number(state.s.toFixed(2)), x: Number(state.x.toFixed(2)),
      y: Number(state.y.toFixed(2)), speed: Number(state.speed.toFixed(2)),
      timer: Number(state.timer.toFixed(2)), quality,
      boostCount: state.boostCount, crashCount: state.crashCount, bestTime: state.bestTime
    }),
    start: startGame,
    restart: startGame
  };

  requestAnimationFrame(loop);
}

bootstrap().catch((err) => {
  console.error('Failed to initialize Snow Bike Ultra:', err);
});
