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
import { PlayerRig } from './entities/Player';
import { TrailRibbon } from './entities/TrailRibbon';
import { HUD, type ActiveLevelId } from './ui/HUD';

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

const SUBWAY_CONTROL_PTS = [
  new THREE.Vector3(0, 0, 14),
  new THREE.Vector3(0, 0, -140),
  new THREE.Vector3(14, 0, -340),
  new THREE.Vector3(18, 0, -560),
  new THREE.Vector3(-12, 0, -780),
  new THREE.Vector3(-14, 0, -980),
  new THREE.Vector3(-14, 0, -1140)
];

function bestKeyFor(id: ActiveLevelId): string {
  return id === 'indian-subway' ? 'indian_subway_ultra_best_v1' : 'snow_bike_ultra_lvl1_best_v1';
}

async function bootstrap(): Promise<void> {
  const shell = document.getElementById('app')!;
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const hudRoot = document.getElementById('hud-root')!;

  let activeLevel: ActiveLevelId = 'indian-subway';
  let quality: QualityPreset = 'ultra';

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#8e7b70', 0.0024);

  const camera = new THREE.PerspectiveCamera(58, 9 / 16, 0.2, 650);
  const pipeline = createRenderPipeline(canvas, scene, camera, quality);
  const sky = createPhysicalSky(activeLevel);
  scene.add(sky.mesh);
  scene.environment = sky.setTheme(activeLevel, pipeline.renderer);

  const audio = new AudioEngine();
  const hud = new HUD(hudRoot, activeLevel, quality, {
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
    },
    onSelectLevel: (id) => {
      if (id === activeLevel) return;
      switchLevel(id);
    }
  });

  const textures = await loadAllTextures(pipeline.renderer);
  const particles = new ParticleSystem(textures.particlePuff, 300, 380);
  scene.add(particles.points);
  scene.add(particles.snowfall);

  const trail = new TrailRibbon();
  scene.add(trail.mesh);

  const player = new PlayerRig();
  scene.add(player.root);
  scene.add(player.shadowBlob);

  // Active level containers
  let worldGroup = new THREE.Group();
  scene.add(worldGroup);

  let spline: TrackSpline;
  let trackLength = SUBWAY_LENGTH;
  let totalLen = SUBWAY_TOTAL;
  let limitX = SUBWAY_LIMIT_X;
  let baseSpeed = 32;
  let maxBoostSpeed = 52;

  let snowTrackWorld: TrackWorld | null = null;
  let snowFactory: AssetsFactory | null = null;
  let snowRamps: LiveRamp[] = [];
  let snowObstacles: LiveObstacle[] = [];
  let snowCheckpoints: CheckpointSpec[] = [];
  let subwayWorld: IndianSubwayWorld | null = null;

  const state = {
    mode: 'title' as 'title' | 'playing' | 'crashed' | 'finished',
    s: 8, x: 0, targetX: 0, y: 0, vx: 0, vy: 0, speed: 0,
    boostTimer: 0, timer: 0,
    bestTime: 0,
    boostCount: 0, crashCount: 0, checkpointS: 8,
    invulnTimer: 0, crashTimer: 0, shakeTimer: 0, crashFlash: 0,
    squash: 0, inWater: false, tractorBonusGiven: false, trailTick: 0,
    steerTilt: 0, smoothRoll: 0
  };

  let camInit = false;

  function loadLevel(id: ActiveLevelId): void {
    activeLevel = id;
    scene.remove(worldGroup);
    worldGroup = new THREE.Group();
    scene.add(worldGroup);

    snowTrackWorld = null;
    snowFactory = null;
    snowRamps = [];
    snowObstacles = [];
    snowCheckpoints = [];
    subwayWorld = null;

    if (id === 'indian-subway') {
      scene.environment = sky.setTheme('indian-subway', pipeline.renderer);
      scene.fog = new THREE.FogExp2('#967c6b', 0.0022);
      pipeline.sunLight.color.set('#ffd29d');
      pipeline.sunLight.intensity = 2.0;
      particles.snowfall.visible = false;
      pipeline.bloomPass.strength = 0.22;
      (trail.mesh.material as THREE.MeshBasicMaterial).opacity = 0.14;

      spline = new TrackSpline(SUBWAY_CONTROL_PTS, SUBWAY_TOTAL);
      trackLength = SUBWAY_LENGTH;
      totalLen = SUBWAY_LENGTH + SUBWAY_RUNOUT;
      limitX = SUBWAY_LIMIT_X;
      baseSpeed = 32;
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
      particles.snowfall.visible = true;
      pipeline.bloomPass.strength = quality === 'ultra' ? 0.34 : 0.22;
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
          seg.scale.set(1, 0.74, 1);
          spline.place(seg, s, fx, 0);
          seg.rotateY(Math.PI / 2);
          worldGroup.add(seg);
        }
        if (s % 24 === 18) {
          for (const fx of [-hw + 0.25, hw - 0.25]) {
            const post = snowFactory.createGuidePost();
            spline.place(post, s, fx, 0.14);
            worldGroup.add(post);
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
          dummy.scale.setScalar(0.95 + h1 * 0.65);
          dummy.updateMatrix();
          forestPlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s + side * 3) });
          if (s % 22 < 11) {
            const h2 = Math.cos(s * 0.91 + side * 1.7) * 0.5 + 0.5;
            spline.place(dummy, s + 5, side * (hw + 17.5 + h2 * 18), 3.3);
            dummy.scale.setScalar(1.22 + h2 * 0.85);
            dummy.updateMatrix();
            forestPlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s * 2 + side) });
          }
        }
      }
      worldGroup.add(snowFactory.buildInstancedSpruceForest(forestPlacements));

      for (const b of lv.barns) {
        const barn = snowFactory.createBlueBarnDecorative(b.scale ?? 1);
        spline.place(barn, b.s, b.x, b.y ?? 2.3);
        if (b.rotY) barn.rotateY(b.rotY);
        worldGroup.add(barn);
      }
      for (const siloSpec of lv.silos) {
        const silo = snowFactory.createSilo(siloSpec.scale ?? 1);
        spline.place(silo, siloSpec.s, siloSpec.x, siloSpec.y ?? 2.4);
        worldGroup.add(silo);
      }
      if (lv.windmillPlacement) {
        const wm = snowFactory.createWindmill();
        spline.place(wm, lv.windmillPlacement.s, lv.windmillPlacement.x, lv.windmillPlacement.y ?? 2.2);
        if (lv.windmillPlacement.rotY) wm.rotateY(lv.windmillPlacement.rotY);
        worldGroup.add(wm);
      }

      const startArch = snowFactory.createArch(false, '#1969c7', 6.1, 13.0, false);
      spline.place(startArch.group, 28, 0, 0);
      worldGroup.add(startArch.group);

      if (lv.barnPassThroughS !== undefined) {
        const barnTunnel = snowFactory.createPassThroughBarn();
        spline.place(barnTunnel, lv.barnPassThroughS, 0, 0);
        worldGroup.add(barnTunnel);
        snowObstacles.push({ s: lv.barnPassThroughS, x: -5.2, halfW: 1.0, halfL: 8.6, clearH: 9.0, type: 'wall' });
        snowObstacles.push({ s: lv.barnPassThroughS, x: 5.2, halfW: 1.0, halfL: 8.6, clearH: 9.0, type: 'wall' });
      }
      if (stream) {
        for (let s = stream.start; s <= stream.end; s += 6.5) {
          for (const rx of [-hw - 0.45, hw + 0.45]) {
            const rock = snowFactory.createRock(0.95 + Math.random() * 0.4);
            spline.place(rock, s, rx, 0);
            worldGroup.add(rock);
          }
        }
      }
      for (let s = 32; s < lv.trackLength; s += 38) {
        const side = s % 76 < 38 ? -1 : 1;
        const hay = snowFactory.createHayBale(1.0);
        spline.place(hay, s, side * (hw + 2.5), 0.35);
        hay.rotateY(0.45);
        worldGroup.add(hay);
        const pk = snowFactory.createPumpkin(1.08);
        spline.place(pk, s + 6, -side * (hw + 2.1), 0.35);
        worldGroup.add(pk);
      }

      snowCheckpoints = lv.checkpoints.map((cp) => {
        const arch = snowFactory!.createArch(false, '#e6b21e', 6.2, 13.0, true);
        spline.place(arch.group, cp.s, 0, 0);
        worldGroup.add(arch.group);
        return { id: cp.id, s: cp.s, reached: false, bannerMat: arch.bannerMat, flagMat: arch.flagMat };
      });

      const finishArch = snowFactory.createArch(true, '#c42b2b', 6.9, 13.2, false);
      spline.place(finishArch.group, lv.trackLength, 0, 0);
      worldGroup.add(finishArch.group);

      snowRamps = lv.ramps.map((r) => {
        const mesh = snowFactory!.createBoostRamp(r.width, r.length, r.height);
        spline.place(mesh, r.s, r.x, 0);
        worldGroup.add(mesh);
        return { ...r, halfW: r.width * 0.56, triggered: false };
      });

      for (const spec of lv.obstacles) {
        const scale = spec.scale ?? 1;
        let mesh: THREE.Object3D;
        let halfW = 0.85 * scale; let halfL = 0.85 * scale; let clearH = 1.2 * scale;
        if (spec.type === 'spruce') {
          mesh = snowFactory.createSpruceTree(scale, Math.floor(spec.s));
          halfW = 0.95 * scale; halfL = 0.95 * scale; clearH = 6.5 * scale;
        } else if (spec.type === 'hay') {
          mesh = snowFactory.createHayBale(scale);
          halfW = 0.85 * scale; halfL = 0.85 * scale; clearH = 1.65 * scale;
        } else if (spec.type === 'pumpkin') {
          mesh = snowFactory.createPumpkin(scale);
          halfW = 0.72 * scale; halfL = 0.72 * scale; clearH = 1.05 * scale;
        } else if (spec.type === 'rock') {
          mesh = snowFactory.createRock(scale);
          halfW = 0.92 * scale; halfL = 0.85 * scale; clearH = 1.2 * scale;
        } else if (spec.type === 'wall') {
          const w = spec.width ?? 3.4;
          mesh = snowFactory.createWoodWall(w);
          halfW = w * 0.48; halfL = 0.45; clearH = 1.25;
        } else {
          mesh = snowFactory.createTractor();
          halfW = 1.3; halfL = 2.25; clearH = 2.85;
        }
        spline.place(mesh, spec.s, spec.x, 0);
        if (spec.rotY) mesh.rotateY(spec.rotY);
        worldGroup.add(mesh);
        snowObstacles.push({ s: spec.s, x: spec.x, halfW, halfL, clearH, type: spec.type });
      }

      hud.configureLevel('snowy-farm', trackLength, snowCheckpoints.map((c) => c.s));
    }

    state.bestTime = parseFloat(localStorage.getItem(bestKeyFor(id)) || '0') || 0;
    hud.setBestTime(state.bestTime);
    camInit = false;
    resetRun(false);
  }

  function switchLevel(id: ActiveLevelId): void {
    audio.unlock();
    loadLevel(id);
  }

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
    state.speed = play ? 18 : 0;
    state.boostTimer = 0; state.timer = 0; state.boostCount = 0; state.crashCount = 0;
    state.checkpointS = 8; state.invulnTimer = 0; state.crashTimer = 0;
    state.shakeTimer = 0; state.crashFlash = 0; state.squash = 0;
    state.inWater = false; state.tractorBonusGiven = false; state.steerTilt = 0;

    subwayWorld?.resetDynamic(8);
    snowRamps.forEach((r) => { r.triggered = false; });
    snowCheckpoints.forEach((cp) => {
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

  function triggerCrash(msg = 'CRASH! RETRY'): void {
    state.mode = 'crashed';
    state.crashTimer = 0.72;
    state.shakeTimer = 0.36;
    state.crashFlash = 0.95;
    state.crashCount += 1;
    state.boostTimer = 0;
    state.vy = 5.8;
    state.speed = 6;
    audio.crash();
    input.vibrate([45, 30, 65]);
    const f = spline.getFrame(state.s);
    const hitPos = f.pos.clone().addScaledVector(f.right, state.x).addScaledVector(f.up, state.y + 0.8);
    particles.burst(hitPos, 28, '#eef5fc', 10, 6, 0.7);
    particles.burst(hitPos, 10, '#f5c84b', 8, 5, 0.55);
    hud.showToast(state.checkpointS > 20 ? 'CHECKPOINT' : msg, 'crash', 0.9);
    hud.setTrainWarning(false);
    trail.push(f, state.x, state.y, true);
  }

  function respawnAtCheckpoint(): void {
    state.mode = 'playing';
    state.s = state.checkpointS;
    const safeX = activeLevel === 'indian-subway' ? 11.0 : 0; // Respawn safely on right asphalt road in Indian Subway!
    state.x = safeX; state.targetX = safeX; state.y = 0.2; state.vx = 0; state.vy = 0;
    state.speed = 20; state.invulnTimer = 1.25;
    state.boostTimer = 0; state.inWater = false; state.crashFlash = 0;
    player.visual.rotation.set(0, 0, 0);
    if (subwayWorld) {
      subwayWorld.ramps.forEach((r) => { if (r.s >= state.checkpointS - 5) r.triggered = false; });
      subwayWorld.trains.forEach((tr) => {
        if (tr.s < state.checkpointS + 90 && tr.s + tr.length > state.checkpointS - 10) {
          tr.s = state.checkpointS + 165 + Math.random() * 80;
          tr.hornPlayed = false; tr.passPlayed = false;
        }
      });
    } else {
      snowRamps.forEach((r) => { if (r.s >= state.checkpointS - 5) r.triggered = false; });
    }
    trail.push(spline.getFrame(state.s), safeX, 0, true);
  }

  function triggerFinish(): void {
    state.mode = 'finished';
    audio.finish();
    input.vibrate([30, 40, 30, 40, 80]);
    const t = state.timer;
    let isNewBest = false;
    if (state.bestTime === 0 || t < state.bestTime) {
      state.bestTime = t;
      localStorage.setItem(bestKeyFor(activeLevel), t.toFixed(3));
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

      const kDir = input.keyDirection();
      if (kDir !== 0) {
        state.targetX = Math.max(-limitX, Math.min(limitX, state.targetX + kDir * 17.5 * dt));
      }

      // Critically-damped spring steering (liquid smooth across phones & trackpads!)
      const force = (state.targetX - state.x) * 125 - state.vx * 21;
      state.vx += force * dt;
      state.x += state.vx * dt;
      if (state.x < -limitX) { state.x = -limitX; state.targetX = state.x; state.vx = 0; }
      if (state.x > limitX) { state.x = limitX; state.targetX = state.x; state.vx = 0; }

      const targetTilt = Math.max(-1, Math.min(1, state.vx * 0.08 + kDir * 0.14));
      state.steerTilt = THREE.MathUtils.lerp(state.steerTilt, targetTilt, 1 - Math.exp(-14 * dt));

      if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);

      const stream = activeLevel === 'snowy-farm' ? LEVEL_1_FARM.streamRange : undefined;
      const nowInWater = Boolean(stream && state.s >= stream.start && state.s <= stream.end && state.y < 0.35);
      if (nowInWater && !state.inWater) {
        audio.splash(); input.vibrate(28); hud.showToast('SPLASH', 'water', 0.72);
      }
      state.inWater = nowInWater;

      const targetSpeed = state.boostTimer > 0 ? maxBoostSpeed : nowInWater ? baseSpeed * 0.9 : baseSpeed;
      state.speed = THREE.MathUtils.lerp(state.speed, targetSpeed, 1 - Math.exp(-(targetSpeed > state.speed ? 6.5 : 3.2) * dt));
      state.s += state.speed * dt;

      const wasAir = state.y > 0.06;
      if (state.y > 0 || state.vy > 0) {
        state.vy -= GRAVITY * dt;
        state.y += state.vy * dt;
        if (state.y <= 0) {
          state.y = 0;
          if (wasAir && state.vy < -5) {
            state.squash = Math.min(0.28, Math.abs(state.vy) * 0.015);
            audio.land(); input.vibrate(20);
            const lf = spline.getFrame(state.s);
            particles.burst(lf.pos.clone().addScaledVector(lf.right, state.x).addScaledVector(lf.up, 0.25), 14, activeLevel === 'snowy-farm' ? '#e8f1fa' : '#c8bfb2', 6.5, 2.5, 0.44);
          }
          state.vy = 0;
        }
      }

      if (subwayWorld) {
        // Subway ramps
        for (const r of subwayWorld.ramps) {
          const ds = state.s - r.s;
          if (!r.triggered && Math.abs(ds) < r.length * 0.52 && Math.abs(state.x - r.x) < r.halfW + BIKE_HALF_WIDTH && state.y < r.height + 0.9) {
            const prog = Math.min(1, Math.max(0, (ds + r.length * 0.5) / r.length));
            if (state.y < prog * r.height) state.y = prog * r.height;
            if (prog > 0.55) {
              r.triggered = true; state.vy = r.launchVy; state.speed = Math.max(state.speed, r.boostSpeed);
              state.boostTimer = Math.max(state.boostTimer, 1.65); state.boostCount += 1;
              audio.boost(); input.vibrate([20, 20, 35]); hud.showToast('BOOST', 'boost', 0.85);
            }
          }
        }

        // Road obstacles (autos, barricades, concrete blocks)
        if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
        else {
          for (const obs of subwayWorld.obstacles) {
            if (Math.abs(state.s - obs.s) > obs.halfL + 0.65) continue;
            if (Math.abs(state.x - obs.x) > obs.halfW + BIKE_HALF_WIDTH) continue;
            if (state.y < obs.clearH - 0.15) {
              triggerCrash(obs.type === 'auto' ? 'AUTO HIT!' : 'CRASH! RETRY');
              return;
            }
          }
        }

        // Oncoming Indian Trains — horn warning, close pass whoosh, rooftop jump bonus & collision!
        let warnTrain = false;
        for (const tr of subwayWorld.trains) {
          const distAhead = tr.s - state.s;
          const inSameLane = Math.abs(state.x - tr.x) < tr.halfW + BIKE_HALF_WIDTH + 0.25;
          if (inSameLane && distAhead > 0 && distAhead < 130) {
            warnTrain = true;
            if (!tr.hornPlayed && distAhead < 115) {
              tr.hornPlayed = true;
              audio.trainHorn();
            }
          }
          // Passing beside an oncoming train triggers thrilling wind whoosh
          if (!tr.passPlayed && tr.s < state.s + 2 && tr.s + tr.length > state.s - 2 && Math.abs(state.x - tr.x) < 4.5) {
            tr.passPlayed = true;
            audio.trainPass();
          }
          // Check player overlap with train length (tr.s .. tr.s + tr.length)
          if (state.s + 0.7 > tr.s && state.s - 0.7 < tr.s + tr.length && Math.abs(state.x - tr.x) < tr.halfW + BIKE_HALF_WIDTH - 0.08) {
            if (state.y >= tr.clearH - 0.15) {
              if (!tr.jumpBonusGiven) {
                tr.jumpBonusGiven = true;
                audio.bonus();
                hud.showToast('TRAIN JUMP!', 'bonus', 1.15);
              }
            } else if (state.invulnTimer <= 0) {
              triggerCrash('TRAIN HIT!');
              return;
            }
          }
        }
        hud.setTrainWarning(warnTrain);

        subwayWorld.checkpoints.forEach((cp, idx) => {
          if (!cp.reached && state.s >= cp.s) {
            cp.reached = true; state.checkpointS = cp.s;
            cp.bannerMat.color.set('#1eb96d'); cp.bannerMat.emissive.set('#14804a');
            cp.flagMat.color.set('#1eb96d');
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

  // Load default featured level: Indian Subway!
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

    if (state.mode === 'playing') {
      const dragNorm = input.consumeDragNormalized();
      if (Math.abs(dragNorm) > 0) {
        const gain = activeLevel === 'indian-subway' ? 24.0 : 15.2;
        state.targetX = Math.max(-limitX, Math.min(limitX, state.targetX + dragNorm * gain));
      }
    } else {
      input.consumeDragNormalized();
    }

    accumulator += frameDt;
    while (accumulator >= FIXED_DT) {
      stepPhysics(FIXED_DT);
      accumulator -= FIXED_DT;
    }

    // Update oncoming Indian trains even on title screen so the world feels alive!
    if (subwayWorld) subwayWorld.update(frameDt, elapsed, state.s);
    snowFactory?.updateAnimations(elapsed, frameDt);
    snowTrackWorld?.water?.update(elapsed);
    hud.tickToast(frameDt);

    const pf = spline.place(player.root, state.s, state.x, state.y);
    if (state.mode !== 'crashed' && state.mode !== 'finished') {
      player.updatePose(frameDt, state.steerTilt, state.vy, state.speed, state.squash, state.invulnTimer, state.mode === 'title', elapsed);
    }

    if (state.mode === 'playing') {
      if (state.y < 0.14 && (Math.abs(state.vx) > 2.2 || state.inWater || state.boostTimer > 0 || state.speed > 18)) {
        const rearP = pf.pos.clone()
          .addScaledVector(pf.right, state.x + (Math.random() - 0.5) * 0.32)
          .addScaledVector(pf.fwd, -0.95)
          .addScaledVector(pf.up, 0.18);
        if (state.inWater) {
          particles.spawn(rearP, { x: (Math.random() - 0.5) * 4.5, y: 3.0 + Math.random() * 4.2, z: (Math.random() - 0.5) * 3.5 }, '#8ce0f5', 0.42);
        } else if (state.boostTimer > 0) {
          particles.spawn(rearP, { x: (Math.random() - 0.5) * 2.8, y: 1.4 + Math.random() * 2.0, z: (Math.random() - 0.5) * 2.5 }, '#f5c84b', 0.3);
        } else {
          const dustCol = activeLevel === 'indian-subway' ? '#a69888' : '#eef5fc';
          particles.spawn(rearP, { x: -state.vx * 0.24 + (Math.random() - 0.5) * 1.8, y: 0.8 + Math.random() * 1.5, z: (Math.random() - 0.5) * 1.4 }, dustCol, 0.34);
        }
      }

      state.trailTick += frameDt;
      if (state.trailTick >= 0.032) {
        state.trailTick = 0;
        trail.push(pf, state.x, state.y, false);
      }

      hud.updateStats(state.timer, (state.s / trackLength) * 100, state.speed, state.boostTimer > 0);
    }

    player.shadowBlob.position.copy(pf.pos).addScaledVector(pf.right, state.x).addScaledVector(pf.up, 0.045);
    player.shadowBlob.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pf.up);
    const shS = Math.max(0.45, 1.0 - state.y * 0.09);
    player.shadowBlob.scale.set(0.62 * shS, 1.42 * shS, 1);

    const snapX = Math.round(pf.pos.x / shadowTexelWorld) * shadowTexelWorld;
    const snapY = Math.round(pf.pos.y / shadowTexelWorld) * shadowTexelWorld;
    const snapZ = Math.round(pf.pos.z / shadowTexelWorld) * shadowTexelWorld;
    pipeline.sunLight.target.position.set(snapX, snapY, snapZ);
    pipeline.sunLight.position.set(snapX, snapY, snapZ).addScaledVector(sky.sunDirection, 64);
    pipeline.sunLight.target.updateMatrixWorld();

    const isSubway = activeLevel === 'indian-subway';
    const backDist = state.mode === 'title' ? (isSubway ? 6.8 : 5.6) : (isSubway ? 7.6 : 6.6) + Math.max(0, state.speed - baseSpeed) * 0.06;
    const camHeight = state.mode === 'title' ? (isSubway ? 3.55 : 2.65) : (isSubway ? 3.85 : 3.2) + state.y * 0.32;
    const lookAhead = state.mode === 'title' ? 30 : 21 + state.speed * 0.16;
    const fAhead = spline.getFrame(Math.min(totalLen, state.s + lookAhead));

    const targetPos = pf.pos.clone()
      .addScaledVector(pf.fwd, -backDist)
      .addScaledVector(pf.right, state.x * (isSubway ? 0.56 : 0.72))
      .addScaledVector(pf.up, camHeight);
    const targetLook = fAhead.pos.clone()
      .addScaledVector(fAhead.right, state.x * (isSubway ? 0.38 : 0.45))
      .addScaledVector(fAhead.up, 1.65 + state.y * 0.25);

    if (!camInit) {
      camPos.copy(targetPos); camLook.copy(targetLook); camInit = true;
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

    const desiredRoll = -state.steerTilt * 0.05 + pf.bank * 0.28;
    state.smoothRoll = THREE.MathUtils.lerp(state.smoothRoll, desiredRoll, 1 - Math.exp(-9 * frameDt));
    camera.rotateZ(state.smoothRoll);

    const targetFov = state.mode === 'playing'
      ? 61 + Math.max(0, (state.speed - baseSpeed) * 0.75) + (state.boostTimer > 0 ? 5 : 0)
      : 58;
    if (Math.abs(camera.fov - targetFov) > 0.04) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-7 * frameDt));
      camera.updateProjectionMatrix();
    }

    sky.update(elapsed, camera.position);
    particles.update(frameDt, elapsed, pf.pos, pf.fwd);

    const inBarn = activeLevel === 'snowy-farm' && Math.abs(state.s - (LEVEL_1_FARM.barnPassThroughS ?? -999)) < 9.5;
    audio.updateAmbience(state.speed, Math.abs(state.vx), state.mode === 'playing', state.y > 0.3, state.inWater, inBarn);

    const boostAmt = state.boostTimer > 0 ? Math.min(1, state.boostTimer * 1.15) : 0;
    const speedNorm = state.mode === 'playing' ? Math.min(1, Math.max(0, (state.speed - 18) / 30)) : 0;
    pipeline.render(boostAmt, speedNorm, state.crashFlash);
  }

  (window as unknown as { __GAME__: unknown }).__GAME__ = {
    getState: () => ({
      level: activeLevel, mode: state.mode, s: Number(state.s.toFixed(2)), x: Number(state.x.toFixed(2)),
      y: Number(state.y.toFixed(2)), speed: Number(state.speed.toFixed(2)), timer: Number(state.timer.toFixed(2)),
      quality, boostCount: state.boostCount, crashCount: state.crashCount, bestTime: state.bestTime
    }),
    start: startGame,
    switchLevel
  };

  requestAnimationFrame(loop);
}

bootstrap().catch((err) => {
  console.error('Failed to initialize game:', err);
});
