import * as THREE from 'three';
import type { PBRTextureSet } from '../engine/Textures';
import { createSnowMaterial } from '../engine/SnowMaterial';
import { createWaterMaterial, type WaterSystem } from '../engine/WaterMaterial';
import { TrackSpline } from '../track/TrackSpline';
import { AssetsFactory } from '../entities/AssetsFactory';
import {
  LEVEL_METAS,
  type BiomeId,
  type LevelId,
  type LevelMeta
} from './levels-data';
import {
  createCityBus,
  createDiamondRefs,
  createGoldCoinRefs,
  createRiotBruiser,
  createRubblePile,
  createSedanCar,
  createSpeedBreaker,
  createSurgePowerUpRefs,
  createSyndicateDrone,
  createWetPuddle
} from '../entities/TrafficAndEnemies';

export { LEVEL_METAS, type BiomeId, type LevelId, type LevelMeta };

export interface BiomePalette {
  id: BiomeId;
  label: string;
  timeLabel: string;
  skyProgress: number; // 0=morning, 0.24=day, 0.52=sunset, 0.72=dusk, 0.85=night
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  exposure: number;
  headlight: number;
  snowfall: number;
  rainfall: number;
  petals: number;
}

export const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  delhi: {
    id: 'delhi', label: 'DELHI', timeLabel: 'MORNING', skyProgress: 0.02,
    fogColor: '#c3d9ee', fogDensity: 0.0019, sunColor: '#ffe8bf', sunIntensity: 2.55,
    hemiSky: '#9ec8f2', hemiGround: '#6e6456', hemiIntensity: 0.88, exposure: 1.02,
    headlight: 0.0, snowfall: 0.0, rainfall: 0.0, petals: 0.0
  },
  desert: {
    id: 'desert', label: 'THAR DESERT', timeLabel: 'AFTERNOON', skyProgress: 0.34,
    fogColor: '#e6c596', fogDensity: 0.0022, sunColor: '#ffdfa0', sunIntensity: 2.75,
    hemiSky: '#f2d9ad', hemiGround: '#b88848', hemiIntensity: 0.86, exposure: 1.0,
    headlight: 0.0, snowfall: 0.0, rainfall: 0.0, petals: 0.0
  },
  farm: {
    id: 'farm', label: 'FARMS', timeLabel: 'DAY', skyProgress: 0.22,
    fogColor: '#b7d4ec', fogDensity: 0.0019, sunColor: '#fff5dc', sunIntensity: 2.65,
    hemiSky: '#98c8f2', hemiGround: '#5f7d3a', hemiIntensity: 0.92, exposure: 1.04,
    headlight: 0.0, snowfall: 0.0, rainfall: 0.0, petals: 0.0
  },
  coastal: {
    id: 'coastal', label: 'GOA COAST', timeLabel: 'SUNSET', skyProgress: 0.49,
    fogColor: '#e09d6e', fogDensity: 0.002, sunColor: '#ffb56e', sunIntensity: 2.5,
    hemiSky: '#efa87a', hemiGround: '#6e5c44', hemiIntensity: 0.8, exposure: 1.03,
    headlight: 0.2, snowfall: 0.0, rainfall: 0.0, petals: 0.0
  },
  temple: {
    id: 'temple', label: 'TEMPLES', timeLabel: 'SUNSET', skyProgress: 0.56,
    fogColor: '#d18452', fogDensity: 0.0023, sunColor: '#ffaa64', sunIntensity: 2.35,
    hemiSky: '#e89862', hemiGround: '#5b3c28', hemiIntensity: 0.72, exposure: 1.02,
    headlight: 0.36, snowfall: 0.0, rainfall: 0.0, petals: 1.0
  },
  monsoon: {
    id: 'monsoon', label: 'WESTERN GHATS', timeLabel: 'MONSOON', skyProgress: 0.76,
    fogColor: '#1f2d3a', fogDensity: 0.0032, sunColor: '#8aaad0', sunIntensity: 1.15,
    hemiSky: '#3b5268', hemiGround: '#1b2628', hemiIntensity: 0.58, exposure: 1.15,
    headlight: 1.0, snowfall: 0.0, rainfall: 1.0, petals: 0.0
  },
  mountain: {
    id: 'mountain', label: 'MOUNTAINS', timeLabel: 'DUSK', skyProgress: 0.70,
    fogColor: '#2c2c52', fogDensity: 0.0026, sunColor: '#c2a6dc', sunIntensity: 1.38,
    hemiSky: '#4e5b96', hemiGround: '#242a40', hemiIntensity: 0.58, exposure: 1.12,
    headlight: 0.78, snowfall: 0.14, rainfall: 0.0, petals: 0.6
  },
  snow: {
    id: 'snow', label: 'SNOW PASS', timeLabel: 'NIGHT', skyProgress: 0.85,
    fogColor: '#122238', fogDensity: 0.0025, sunColor: '#a6c6f2', sunIntensity: 1.1,
    hemiSky: '#284266', hemiGround: '#192a40', hemiIntensity: 0.56, exposure: 1.16,
    headlight: 1.0, snowfall: 1.0, rainfall: 0.0, petals: 0.0
  },
  london: {
    id: 'london', label: 'LONDON ROOFS', timeLabel: 'RAIN', skyProgress: 0.72,
    fogColor: '#6f8194', fogDensity: 0.0028, sunColor: '#d7e3f0', sunIntensity: 1.55,
    hemiSky: '#8fa4ba', hemiGround: '#2e3540', hemiIntensity: 0.76, exposure: 1.08,
    headlight: 0.52, snowfall: 0.0, rainfall: 0.48, petals: 0.0
  }
};

export interface BiomeSegment {
  id: BiomeId;
  palette: BiomePalette;
  start: number;
  end: number;
}

export const TRACK_HALF_WIDTH = 7.6;
export const PLAYER_LIMIT_X = 6.2;
export const RUNOUT_LENGTH = 110;
export const RAMP_BOOST_SPEED = 38; // Consistent predictable speed on EVERY ramp!

export interface JourneyRamp {
  s: number;
  x: number;
  width: number;
  length: number;
  height: number;
  launchVy: number;
  halfW: number;
  triggered: boolean;
  label?: string;
}

export interface JourneyObstacle {
  s: number;
  x: number;
  halfW: number;
  halfL: number;
  clearH: number;
  type:
    | 'auto'
    | 'truck'
    | 'bus'
    | 'car'
    | 'scooter'
    | 'zombie'
    | 'bruiser'
    | 'drone'
    | 'barricade'
    | 'tractor'
    | 'hay'
    | 'pumpkin'
    | 'rock'
    | 'wall'
    | 'overhead'
    | 'window'
    | 'bomb'
    | 'speedbump'
    | 'puddle';
  clearedGiven?: boolean;
  nearMissGiven?: boolean;
  smashed?: boolean;
  hp?: number;
  maxHp?: number;
  blinkerTimer?: number;
  laneSwitchDone?: boolean;
  mesh?: THREE.Object3D;
  baseS?: number;
  baseX?: number;
  moveSpeed?: number;
  targetX?: number;
  minS?: number;
  maxS?: number;
  dodgeTilt?: number;
}

export interface JourneyBoss {
  name: string;
  mesh: THREE.Group;
  beaconMat: THREE.MeshBasicMaterial;
  startS: number;
  endS: number;
  x: number;
  targetX: number;
  hp: number;
  maxHp: number;
  active: boolean;
  defeated: boolean;
  hitFlash: number;
  taunt66: boolean;
  taunt33: boolean;
  weakSpotActive: boolean;
  weakSpotTimer: number;
  weakSpotCooldown: number;
  bombCooldown: number;
}

export interface JourneyBottle {
  kind: 'coin' | 'diamond';
  value: number;
  scoreVal: number;
  s: number;
  x: number;
  y: number;
  collected: boolean;
  mesh: THREE.Object3D;
  basePos: THREE.Vector3;
  origPos: THREE.Vector3;
  origS: number;
  origX: number;
  phase: number;
}

export interface JourneyPowerUp {
  type: 'magnet' | 'shield' | 'surge';
  s: number;
  x: number;
  y: number;
  collected: boolean;
  mesh: THREE.Object3D;
  basePos: THREE.Vector3;
  phase: number;
}

export interface JourneyCheckpoint {
  id: number;
  s: number;
  biome: BiomeId;
  reached: boolean;
  bannerMat?: THREE.MeshStandardMaterial;
  flagMat?: THREE.MeshStandardMaterial;
}

export interface JourneyWorld {
  level: LevelMeta;
  isEndless: boolean;
  trackLength: number;
  totalLength: number;
  segments: BiomeSegment[];
  spline: TrackSpline;
  group: THREE.Group;
  factory: AssetsFactory;
  water: WaterSystem;
  ambientFx: THREE.Points;
  ramps: JourneyRamp[];
  obstacles: JourneyObstacle[];
  bottles: JourneyBottle[];
  powerups: JourneyPowerUp[];
  checkpoints: JourneyCheckpoint[];
  boss?: JourneyBoss;
  riverRanges: { start: number; end: number }[];
  barnRanges: { s: number }[];
  getSegmentAt(s: number): BiomeSegment;
  getBlendedAtmosphere(s: number): {
    biome: BiomePalette;
    skyProgress: number;
    fogColor: THREE.Color;
    fogDensity: number;
    sunColor: THREE.Color;
    sunIntensity: number;
    hemiSky: THREE.Color;
    hemiGround: THREE.Color;
    hemiIntensity: number;
    exposure: number;
    headlight: number;
    snowfall: number;
    rainfall: number;
    petals: number;
  };
  update(time: number, dt: number, playerPos?: THREE.Vector3, playerFwd?: THREE.Vector3, playerS?: number): void;
  honkNear(playerS: number, playerX: number): boolean;
  spawnBossBomb(s: number, x: number): boolean;
  clearBossBombs(): void;
  resetCollectibles(): void;
  resetTraffic(): void;
  resetRampsFrom(s: number): void;
  dispose(): void;
}

function buildSplineControlPoints(totalLength: number, seed: number): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const steps = Math.max(30, Math.round(totalLength / 68));
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const z = -u * totalLength;
    let x = Math.sin(u * Math.PI * (4.4 + seed * 0.7)) * 36 + Math.sin(u * Math.PI * 2.1 + seed) * 22;
    if (u < 0.045) x *= u / 0.045;
    let y = 0;
    if (seed === 2) {
      // Desert -> Coastal -> Monsoon rolling coastal ghats
      if (u < 0.35) y = Math.sin(u * 16) * 3.5;
      else if (u < 0.68) y = -3.0 + Math.sin(u * 10) * 1.4;
      else y = -2.0 + (u - 0.68) * 65 + Math.sin(u * 20) * 3.0;
    } else {
      if (u < 0.22) y = -u * 30;
      else if (u < 0.45) y = -6.6 + Math.sin((u - 0.22) * 14) * 2.8;
      else if (u < 0.72) y = -7 + (u - 0.45) * 66 + Math.sin(u * 22) * 2.8;
      else y = 10 + (1 - u) * 28 - (u - 0.72) * 110;
    }
    pts.push(new THREE.Vector3(x, y, z));
  }
  return pts;
}

/**
 * Wide, non-self-intersecting closed scenic loop (circumference ~4000m) for Endless Mode!
 */
function buildEndlessControlPoints(): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const count = 24;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    // Gentle organic kidney/oval wobble so curves feel like a real highway without kinks
    const r = 636 + Math.sin(a * 3) * 38 + Math.cos(a * 2) * 26;
    const x = Math.cos(a) * r;
    const z = -Math.sin(a) * r;
    const y = Math.sin(a * 2) * 9 + Math.cos(a * 4) * 3.5;
    pts.push(new THREE.Vector3(x, y, z));
  }
  return pts;
}

function buildRoadStrip(
  spline: TrackSpline,
  s0: number,
  s1: number,
  halfWidth: number,
  stepMeters: number,
  uvRepeatMeters: number,
  yOffset = 0,
  dipRange?: { start: number; end: number; depth: number }
): THREE.BufferGeometry {
  const segs = Math.max(2, Math.ceil((s1 - s0) / stepMeters));
  const cols = 4;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const s = s0 + ((s1 - s0) * i) / segs;
    const f = spline.getFrame(s);
    const v = (s - s0) / uvRepeatMeters;
    let dip = 0;
    if (dipRange && s > dipRange.start && s < dipRange.end) {
      dip = Math.sin(((s - dipRange.start) / (dipRange.end - dipRange.start)) * Math.PI) * dipRange.depth;
    }
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      const x = (u - 0.5) * 2 * halfWidth;
      const p = f.pos.clone().addScaledVector(f.right, x).addScaledVector(f.up, yOffset - dip);
      positions.push(p.x, p.y, p.z);
      normals.push(f.up.x, f.up.y, f.up.z);
      uvs.push(u, v);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = (i + 1) * (cols + 1) + j;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function buildTerrainFlanks(
  spline: TrackSpline,
  s0: number,
  s1: number,
  innerHalfW: number,
  outerW: number,
  stepMeters: number,
  riseFn: (side: number, frac: number, s: number) => number,
  uvMeters = 28,
  sides: number[] = [-1, 1]
): THREE.BufferGeometry {
  const segs = Math.max(2, Math.ceil((s1 - s0) / stepMeters));
  const rings = 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (const side of sides) {
    const baseVertex = positions.length / 3;
    for (let i = 0; i <= segs; i++) {
      const s = s0 + ((s1 - s0) * i) / segs;
      const f = spline.getFrame(s);
      for (let j = 0; j <= rings; j++) {
        const frac = j / rings;
        const dist = innerHalfW + frac * outerW;
        const y = riseFn(side, frac, s);
        const p = f.pos.clone().addScaledVector(f.right, side * dist).addScaledVector(f.up, y);
        positions.push(p.x, p.y, p.z);
        uvs.push(frac * (outerW / uvMeters), (s - s0) / uvMeters);
      }
    }
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < rings; j++) {
        const a = baseVertex + i * (rings + 1) + j;
        const b = a + 1;
        const c = baseVertex + (i + 1) * (rings + 1) + j;
        const d = c + 1;
        if (side === 1) indices.push(a, b, d, a, d, c);
        else indices.push(a, d, b, a, c, d);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createAutoRickshaw(shared: {
  matGreen: THREE.MeshPhysicalMaterial; matYellow: THREE.MeshPhysicalMaterial;
  matRubber: THREE.MeshStandardMaterial; matRim: THREE.MeshStandardMaterial;
  matDark: THREE.MeshStandardMaterial; matGlass: THREE.MeshPhysicalMaterial;
  matHeadlight: THREE.MeshBasicMaterial; matTaillight: THREE.MeshBasicMaterial;
  matShadow: THREE.MeshBasicMaterial;
}): THREE.Group {
  const g = new THREE.Group();
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.6), shared.matShadow);
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);

  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 2.15), shared.matGreen);
  tub.position.set(0, 0.62, 0.36); tub.castShadow = true; tub.receiveShadow = true; g.add(tub);
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.16, 2.18), shared.matYellow);
  band.position.set(0, 0.94, 0.36); g.add(band);
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 0.88, 12), shared.matGreen);
  nose.scale.set(1.0, 1.0, 0.85); nose.position.set(0, 0.72, -0.92); nose.rotation.x = 0.16; nose.castShadow = true; g.add(nose);
  const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.72), shared.matYellow);
  frontFender.position.set(0, 0.44, -1.16); g.add(frontFender);
  const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), shared.matHeadlight);
  hl.rotation.x = Math.PI / 2; hl.position.set(0, 0.92, -1.32); g.add(hl);

  const pillarGeo = new THREE.CylinderGeometry(0.036, 0.04, 0.92, 6);
  [[-0.72, 1.38, -0.44], [0.72, 1.38, -0.44], [-0.74, 1.38, 1.36], [0.74, 1.38, 1.36]].forEach(([px, py, pz]) => {
    const p = new THREE.Mesh(pillarGeo, shared.matDark); p.position.set(px, py, pz); g.add(p);
  });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.96, 0.14), shared.matGreen);
  backWall.position.set(0, 1.36, 1.38); backWall.castShadow = true; g.add(backWall);
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.42, 0.17), shared.matGlass);
  rearWin.position.set(0, 1.46, 1.39); g.add(rearWin);

  // Side mirrors + spare wheel on rear (real Delhi CNG auto details!)
  [-0.86, 0.86].forEach((mx) => {
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.06), shared.matDark);
    mir.position.set(mx, 1.36, -0.48); g.add(mir);
  });
  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12), shared.matRubber);
  spare.rotation.x = Math.PI / 2; spare.position.set(-0.46, 0.58, 1.48); g.add(spare);

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.84, 0); roofShape.quadraticCurveTo(-0.84, 0.28, -0.52, 0.34);
  roofShape.lineTo(0.52, 0.34); roofShape.quadraticCurveTo(0.84, 0.28, 0.84, 0); roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 2.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 3 });
  roofGeo.translate(0, 0, -1.09);
  const roof = new THREE.Mesh(roofGeo, shared.matYellow);
  roof.position.set(0, 1.72, 0.32); roof.castShadow = true; g.add(roof);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.56, 0.06), shared.matGlass);
  windshield.position.set(0, 1.36, -0.58); windshield.rotation.x = -0.22; g.add(windshield);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.28, 0.56), shared.matDark);
  seat.position.set(0, 0.82, 0.92); g.add(seat);
  const dTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.28, 6, 10), shared.matDark);
  dTorso.position.set(0, 1.12, 0.02); g.add(dTorso);
  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), shared.matDark);
  dHead.position.set(0, 1.44, 0.02); g.add(dHead);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 0.16), shared.matDark);
  bumper.position.set(0, 0.42, 1.48); g.add(bumper);
  [-0.58, 0.58].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), shared.matTaillight);
    tl.position.set(tx, 0.78, 1.46); g.add(tl);
  });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.06), shared.matYellow);
  plate.position.set(0.18, 0.62, 1.47); g.add(plate);

  const makeWheel = (r: number) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.2, 16), shared.matRubber);
    tire.rotation.z = Math.PI / 2; tire.castShadow = true; wg.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.22, 12), shared.matRim);
    rim.rotation.z = Math.PI / 2; wg.add(rim);
    return wg;
  };
  const fw = makeWheel(0.28); fw.position.set(0, 0.28, -1.16); g.add(fw);
  [-0.78, 0.78].forEach((wx) => { const rw = makeWheel(0.30); rw.position.set(wx, 0.30, 0.94); g.add(rw); });
  return g;
}

function createIndianTruck(
  shared: {
    matRubber: THREE.MeshStandardMaterial; matDark: THREE.MeshStandardMaterial;
    matGlass: THREE.MeshPhysicalMaterial; matHeadlight: THREE.MeshBasicMaterial;
    matTaillight: THREE.MeshBasicMaterial; matShadow: THREE.MeshBasicMaterial;
  },
  truckRearMat: THREE.MeshStandardMaterial,
  cabColor = '#e65a18', bodyColor = '#1e5b8c', accentColor = '#f5c226'
): THREE.Group {
  const g = new THREE.Group();
  const matCab = new THREE.MeshPhysicalMaterial({ color: cabColor, roughness: 0.34, metalness: 0.22, clearcoat: 0.65 });
  const matBody = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.72, metalness: 0.08 });
  const matTrim = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45, metalness: 0.25 });
  const matTarp = new THREE.MeshStandardMaterial({ color: '#294e3b', roughness: 0.88 });
  const matMarker = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 1.9, 0.3) });

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 8.2), shared.matShadow);
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 7.2), shared.matDark);
  chassis.position.set(0, 0.78, 0.1); g.add(chassis);
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.48, 1.85, 4.95), matBody);
  cargo.position.set(0, 1.85, 1.15); cargo.castShadow = true; cargo.receiveShadow = true; g.add(cargo);
  const rearStripe = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.34, 4.98), matTrim);
  rearStripe.position.set(0, 1.48, 1.15); g.add(rearStripe);
  const topStripe = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.22, 4.98), matCab);
  topStripe.position.set(0, 2.52, 1.15); g.add(topStripe);

  // Real-world painted "HORN OK PLEASE" rear tailgate art!
  const rearArt = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 1.5), truckRearMat);
  rearArt.position.set(0, 1.92, 3.64); g.add(rearArt);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.24, 0.18), shared.matDark);
  bumper.position.set(0, 0.66, 3.68); g.add(bumper);

  // Arched canvas tarpaulin roof lengthwise over cargo bed
  const tarpShape = new THREE.Shape();
  tarpShape.moveTo(-1.24, 0); tarpShape.quadraticCurveTo(-1.24, 0.42, -0.78, 0.52);
  tarpShape.lineTo(0.78, 0.52); tarpShape.quadraticCurveTo(1.24, 0.42, 1.24, 0); tarpShape.closePath();
  const tarpGeo = new THREE.ExtrudeGeometry(tarpShape, { depth: 4.88, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 });
  tarpGeo.translate(0, 0, -2.44);
  const tarp = new THREE.Mesh(tarpGeo, matTarp);
  tarp.position.set(0, 2.74, 1.15); tarp.castShadow = true; g.add(tarp);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.34, 2.05, 1.95), matCab);
  cab.position.set(0, 1.88, -2.36); cab.castShadow = true; g.add(cab);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.42, 0.85), matTrim);
  crown.position.set(0, 3.04, -2.02); g.add(crown);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.82, 0.08), shared.matGlass);
  windshield.position.set(0, 2.25, -3.35); g.add(windshield);

  [-0.95, 0.95].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), shared.matTaillight);
    tl.position.set(tx, 0.96, 3.66); g.add(tl);
    const mk = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), matMarker);
    mk.position.set(tx * 1.15, 2.72, 3.64); g.add(mk);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.08), shared.matHeadlight);
    hl.position.set(tx * 0.82, 1.15, -3.36); g.add(hl);
  });

  const wGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 16); wGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12); rimGeo.rotateZ(Math.PI / 2);
  for (const wz of [-2.35, 0.92, 2.26]) {
    for (const wx of [-1.14, 1.14]) {
      const tire = new THREE.Mesh(wGeo, shared.matRubber); tire.position.set(wx, 0.46, wz); tire.castShadow = true; g.add(tire);
      const rim = new THREE.Mesh(rimGeo, matTrim); rim.position.set(wx, 0.46, wz); g.add(rim);
    }
  }
  return g;
}

function createBarricade(matYellow: THREE.MeshStandardMaterial, matDark: THREE.MeshStandardMaterial, matReflect: THREE.MeshBasicMaterial, width = 3.2): THREE.Group {
  const g = new THREE.Group();
  const legGeo = new THREE.BoxGeometry(0.14, 1.08, 0.14);
  [-width / 2 + 0.18, width / 2 - 0.18].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, matDark); leg.position.set(lx, 0.54, 0); leg.castShadow = true; g.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.62), matDark); foot.position.set(lx, 0.04, 0); g.add(foot);
  });
  const bar1 = new THREE.Mesh(new THREE.BoxGeometry(width, 0.26, 0.12), matYellow); bar1.position.set(0, 0.88, 0); bar1.castShadow = true; g.add(bar1);
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, 0.12), matDark); bar2.position.set(0, 0.5, 0); bar2.castShadow = true; g.add(bar2);
  for (let i = 0; i < Math.floor(width / 0.52); i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.27, 0.13), matDark);
    st.position.set(-width / 2 + 0.34 + i * 0.52, 0.88, 0); g.add(st);
  }
  [-width / 2 + 0.22, width / 2 - 0.22].forEach((rx) => {
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), matReflect);
    beacon.position.set(rx, 1.15, 0); g.add(beacon);
  });
  return g;
}

/**
 * Low Overhead Barrier / Laser Slide Gate — rider MUST Slide (↓) underneath!
 */
function createOverheadGate(
  matDark: THREE.MeshStandardMaterial,
  matSign: THREE.MeshStandardMaterial,
  matLaser: THREE.MeshBasicMaterial,
  matReflect: THREE.MeshBasicMaterial,
  width = 5.4
): THREE.Group {
  const g = new THREE.Group();
  const colGeo = new THREE.BoxGeometry(0.26, 3.6, 0.28);
  const footGeo = new THREE.BoxGeometry(0.46, 0.14, 0.72);
  [-width / 2, width / 2].forEach((px) => {
    const col = new THREE.Mesh(colGeo, matDark);
    col.position.set(px, 1.8, 0); col.castShadow = true; g.add(col);
    const foot = new THREE.Mesh(footGeo, matDark);
    foot.position.set(px, 0.07, 0); g.add(foot);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), matReflect);
    beacon.position.set(px, 3.68, 0); g.add(beacon);
  });
  // Top warning board ("SLIDE ↓") leaving clear gap underneath at y = 0..1.55
  const board = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.92, 0.24), matSign);
  board.position.set(0, 2.38, 0); board.castShadow = true; g.add(board);
  // Lower glowing red-amber laser beam (visual danger bar at standing rider head/chest height)
  const laser = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.16, 0.12), matLaser);
  laser.position.set(0, 1.66, 0); g.add(laser);
  // Thin top structural bar
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.22, 0.32), matDark);
  topBar.position.set(0, 3.05, 0); g.add(topBar);
  return g;
}

/**
 * Glowing Red Boss Hazard Bomb Barrel with pulsing ground telegraph ring!
 */
function createBombBarrel(): { group: THREE.Group; ring: THREE.Mesh; capMat: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  const matBody = new THREE.MeshStandardMaterial({ color: '#b51818', emissive: '#5a0909', emissiveIntensity: 0.45, roughness: 0.36, metalness: 0.42 });
  const matBand = new THREE.MeshStandardMaterial({ color: '#f5c226', roughness: 0.42, metalness: 0.35 });
  const capMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 0.9, 0.2) });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 1.15, 14), matBody);
  body.position.y = 0.58; body.castShadow = true; g.add(body);
  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.14, 14), matBand);
  band1.position.y = 0.35; g.add(band1);
  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.14, 14), matBand);
  band2.position.y = 0.85; g.add(band2);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), capMat);
  cap.position.y = 1.24; g.add(cap);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1.34, 24),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(3.2, 0.35, 0.2),
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);
  return { group: g, ring, capMat };
}

/**
 * Glowing Red-Silver Horseshoe Bottle Magnet power-up
 */
function createMagnetMeshRefs() {
  const matRed = new THREE.MeshPhysicalMaterial({ color: '#e62e4d', emissive: '#a8122f', emissiveIntensity: 0.65, roughness: 0.2, metalness: 0.4, clearcoat: 1.0 });
  const matTip = new THREE.MeshStandardMaterial({ color: '#eef4fa', emissive: '#78d8ff', emissiveIntensity: 0.55, roughness: 0.16, metalness: 0.92 });
  const matRing = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.55, 1.1), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const gCanvas = document.createElement('canvas'); gCanvas.width = 64; gCanvas.height = 64;
  const gCtx = gCanvas.getContext('2d')!;
  const rg = gCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  rg.addColorStop(0.0, 'rgba(255, 92, 168, 0.8)'); rg.addColorStop(0.45, 'rgba(80, 210, 255, 0.32)'); rg.addColorStop(1.0, 'rgba(0,0,0,0)');
  gCtx.fillStyle = rg; gCtx.fillRect(0, 0, 64, 64);
  const matGlow = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gCanvas), transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
  const archGeo = new THREE.TorusGeometry(0.42, 0.135, 10, 20, Math.PI);
  const legGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.34, 10);
  const tipGeo = new THREE.CylinderGeometry(0.142, 0.142, 0.22, 10);
  const haloGeo = new THREE.PlaneGeometry(2.1, 2.1);
  const ringGeo = new THREE.TorusGeometry(0.76, 0.032, 8, 28);
  return () => {
    const g = new THREE.Group();
    const u = new THREE.Group();
    const arch = new THREE.Mesh(archGeo, matRed); arch.position.y = 0.06; u.add(arch);
    [-0.42, 0.42].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, matRed); leg.position.set(lx, -0.1, 0); u.add(leg);
      const tip = new THREE.Mesh(tipGeo, matTip); tip.position.set(lx, -0.36, 0); u.add(tip);
    });
    u.rotation.set(0.14, 0, Math.PI * 0.14);
    g.add(u);
    const ring = new THREE.Mesh(ringGeo, matRing); g.add(ring);
    const halo = new THREE.Mesh(haloGeo, matGlow); halo.rotation.x = -Math.PI / 2; halo.position.y = -0.78; g.add(halo);
    g.scale.setScalar(1.18);
    return g;
  };
}

/**
 * Glowing Cyan-Gold Shield Armor power-up
 */
function createShieldMeshRefs() {
  const matCore = new THREE.MeshPhysicalMaterial({ color: '#1fb6ff', emissive: '#0c7ad6', emissiveIntensity: 0.72, roughness: 0.12, metalness: 0.38, clearcoat: 1.0 });
  const matRim = new THREE.MeshStandardMaterial({ color: '#ffd24d', emissive: '#e09a12', emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.92 });
  const matBubble = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 1.85, 2.4), wireframe: true, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false });
  const sShape = new THREE.Shape();
  sShape.moveTo(0, 0.58);
  sShape.quadraticCurveTo(0.48, 0.52, 0.52, 0.22);
  sShape.quadraticCurveTo(0.48, -0.28, 0, -0.62);
  sShape.quadraticCurveTo(-0.48, -0.28, -0.52, 0.22);
  sShape.quadraticCurveTo(-0.48, 0.52, 0, 0.58);
  const coreGeo = new THREE.ExtrudeGeometry(sShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 });
  coreGeo.translate(0, 0, -0.08);
  const rimGeo = new THREE.TorusGeometry(0.76, 0.038, 8, 28);
  const bubbleGeo = new THREE.IcosahedronGeometry(0.68, 1);
  const gCanvas = document.createElement('canvas'); gCanvas.width = 64; gCanvas.height = 64;
  const gCtx = gCanvas.getContext('2d')!;
  const rg = gCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  rg.addColorStop(0.0, 'rgba(90, 224, 255, 0.85)'); rg.addColorStop(0.5, 'rgba(255, 212, 92, 0.28)'); rg.addColorStop(1.0, 'rgba(0,0,0,0)');
  gCtx.fillStyle = rg; gCtx.fillRect(0, 0, 64, 64);
  const matGlow = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gCanvas), transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
  const haloGeo = new THREE.PlaneGeometry(2.1, 2.1);
  return () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(coreGeo, matCore));
    g.add(new THREE.Mesh(rimGeo, matRim));
    g.add(new THREE.Mesh(bubbleGeo, matBubble));
    const halo = new THREE.Mesh(haloGeo, matGlow); halo.rotation.x = -Math.PI / 2; halo.position.y = -0.82; g.add(halo);
    g.scale.setScalar(1.06);
    return g;
  };
}

/**
 * Sculpted Indian Street Scooter (Activa/Chetak-inspired) with helmeted commuter rider
 */
function createScooter(
  shared: {
    matRubber: THREE.MeshStandardMaterial; matRim: THREE.MeshStandardMaterial;
    matDark: THREE.MeshStandardMaterial; matHeadlight: THREE.MeshBasicMaterial;
    matTaillight: THREE.MeshBasicMaterial; matShadow: THREE.MeshBasicMaterial;
  },
  bodyColor = '#d6dce2',
  shirtColor = '#326ea8'
): THREE.Group {
  const g = new THREE.Group();
  const matBody = new THREE.MeshPhysicalMaterial({ color: bodyColor, roughness: 0.26, metalness: 0.35, clearcoat: 0.85, envMapIntensity: 1.5 });
  const matShirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.78 });
  const matHelmet = new THREE.MeshPhysicalMaterial({ color: '#1b2029', roughness: 0.22, clearcoat: 0.85 });

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.35), shared.matShadow);
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);

  // Rear body pod & curved floorboard + front apron
  const rear = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.72, 6, 12), matBody);
  rear.rotation.x = Math.PI / 2; rear.scale.set(0.95, 1.0, 0.82); rear.position.set(0, 0.56, 0.44); rear.castShadow = true; g.add(rear);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.65), shared.matDark);
  deck.position.set(0, 0.34, -0.06); g.add(deck);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.66, 0.26), matBody);
  apron.position.set(0, 0.66, -0.46); apron.rotation.x = -0.2; apron.castShadow = true; g.add(apron);
  const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.14), shared.matDark);
  handlebar.position.set(0, 1.08, -0.42); g.add(handlebar);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), shared.matHeadlight);
  hl.position.set(0, 1.08, -0.52); g.add(hl);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.06), shared.matTaillight);
  tl.position.set(0, 0.74, 0.94); g.add(tl);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.68), shared.matDark);
  seat.position.set(0, 0.82, 0.38); g.add(seat);

  // Commuter rider
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 6, 10), matShirt);
  torso.position.set(0, 1.18, 0.22); torso.rotation.x = 0.14; torso.castShadow = true; g.add(torso);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), matHelmet);
  helmet.position.set(0, 1.56, 0.14); helmet.castShadow = true; g.add(helmet);

  const wGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14); wGeo.rotateZ(Math.PI / 2);
  [[-0.64], [0.64]].forEach(([wz]) => {
    const w = new THREE.Mesh(wGeo, shared.matRubber); w.position.set(0, 0.22, wz); w.castShadow = true; g.add(w);
  });
  return g;
}

/**
 * Authentic Indian NH Yellow-and-White Kilometer Milestone Stone
 */
function createMilestoneStone(topText: string, mainText: string): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 128; c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2f0ea'; ctx.fillRect(0, 0, 128, 192);
  ctx.fillStyle = '#efb312'; ctx.fillRect(0, 0, 128, 72);
  ctx.fillStyle = '#181a1f';
  ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(topText, 64, 38);
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(mainText, 64, 124);
  ctx.font = 'bold 16px sans-serif'; ctx.fillStyle = '#4c525c';
  ctx.fillText('NH-44', 64, 162);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const matFront = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  const matSide = new THREE.MeshStandardMaterial({ color: '#e6e2d8', roughness: 0.9 });
  const matTop = new THREE.MeshStandardMaterial({ color: '#eab012', roughness: 0.78 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 0.28), [matSide, matSide, matTop, matSide, matFront, matFront]);
  base.position.y = 0.48; base.castShadow = true; base.receiveShadow = true; g.add(base);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.28, 12, 1, false, 0, Math.PI), matTop);
  cap.rotation.x = Math.PI / 2; cap.rotation.z = Math.PI / 2; cap.scale.set(1, 0.65, 1); cap.position.y = 0.96; g.add(cap);
  return g;
}

/**
 * Instanced Reflective Orange-and-White Construction Cones (2 draw calls total!)
 */
function buildInstancedCones(placements: THREE.Matrix4[]): THREE.Group {
  const g = new THREE.Group();
  if (placements.length === 0) return g;
  const matOrange = new THREE.MeshStandardMaterial({ color: '#f25c16', roughness: 0.42, metalness: 0.08 });
  const matReflectW = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.85, 1.85, 1.85) });
  const coneGeo = new THREE.ConeGeometry(0.24, 0.68, 10); coneGeo.translate(0, 0.34, 0);
  const bandGeo = new THREE.CylinderGeometry(0.115, 0.165, 0.14, 10, 1, true); bandGeo.translate(0, 0.4, 0);
  const cInst = new THREE.InstancedMesh(coneGeo, matOrange, placements.length);
  const bInst = new THREE.InstancedMesh(bandGeo, matReflectW, placements.length);
  cInst.castShadow = true;
  placements.forEach((m, i) => { cInst.setMatrixAt(i, m); bInst.setMatrixAt(i, m); });
  cInst.instanceMatrix.needsUpdate = true; bInst.instanceMatrix.needsUpdate = true;
  g.add(cInst, bInst);
  return g;
}

/**
 * Subtle sagging black overhead power/cable wires along Delhi streetlamps
 */
function buildOverheadWires(spline: TrackSpline, start: number, end: number, halfW: number, matCable: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const poleX = halfW + 1.1;
  for (let s = start + 18; s < end - 46; s += 34) {
    for (const side of [-1, 1]) {
      const sNext = s + 34;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 4; k++) {
        const t = k / 4;
        const ss = s + (sNext - s) * t;
        const f = spline.getFrame(ss);
        const sag = Math.sin(t * Math.PI) * 0.72;
        pts.push(f.pos.clone().addScaledVector(f.right, side * poleX).addScaledVector(f.up, 5.95 - sag));
      }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.025, 4, false), matCable));
    }
  }
  return g;
}

/**
 * Authentic roadside Indian SHARMA DHABA · CHAI stall with striped awning & warm glowing lantern
 */
function createChaiDhaba(matWood: THREE.MeshStandardMaterial, matLamp: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c8341c'; ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#fff5d6'; ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('SHARMA DHABA · CHAI', 128, 34);
  const signTex = new THREE.CanvasTexture(c); signTex.colorSpace = THREE.SRGBColorSpace;
  const matSign = new THREE.MeshStandardMaterial({ map: signTex, emissive: '#5a1608', emissiveIntensity: 0.35, roughness: 0.6 });
  const matAwning = new THREE.MeshStandardMaterial({ color: '#e66c1a', roughness: 0.72 });
  const matAwning2 = new THREE.MeshStandardMaterial({ color: '#f5e6bd', roughness: 0.78 });
  const matStool = new THREE.MeshStandardMaterial({ color: '#1b6dc8', roughness: 0.55 });

  // Counter & back wall
  const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.2, 1.4), matWood);
  counter.position.set(0, 0.6, 0.7); counter.castShadow = true; counter.receiveShadow = true; g.add(counter);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.2, 0.4), matAwning2);
  backWall.position.set(0, 1.6, -1.2); backWall.castShadow = true; g.add(backWall);
  // 4 bamboo corner poles
  [[-2.7, -1.1], [2.7, -1.1], [-2.7, 1.25], [2.7, 1.25]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.3, 6), matWood);
    p.position.set(px, 1.65, pz); g.add(p);
  });
  // Striped corrugated awning roof
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 3.2), i % 2 === 0 ? matAwning : matAwning2);
    slat.position.set(-2.55 + i * 1.02, 3.32, 0.1); slat.rotation.x = 0.14; slat.castShadow = true; g.add(slat);
  }
  const sign = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.0, 0.14), matSign);
  sign.position.set(0, 3.92, 1.45); g.add(sign);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), matLamp);
  bulb.position.set(0, 2.95, 1.22); g.add(bulb);
  // Roadside plastic stools
  [-1.5, 1.5].forEach((sx) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.56, 8), matStool);
    s.position.set(sx, 0.28, 2.05); g.add(s);
  });
  return g;
}

/**
 * Iconic colorful Himalayan Prayer Flags draped across mountain & snow passes
 */
function buildPrayerFlags(spline: TrackSpline, sList: number[], halfW: number, matCable: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  if (sList.length === 0) return g;
  const colors = ['#1e6fd9', '#f2f5f8', '#dc2f2f', '#1fb25a', '#f5c623'];
  const mats = colors.map((col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.78, side: THREE.DoubleSide }));
  const triGeo = new THREE.ConeGeometry(0.32, 0.62, 3);
  triGeo.rotateX(Math.PI);
  triGeo.scale(1.0, 1.0, 0.12);
  const flagsPerStrand = 15;
  const dummy = new THREE.Object3D();

  for (const s of sList) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < flagsPerStrand; i++) {
      const t = i / (flagsPerStrand - 1);
      const x = (t - 0.5) * 2 * (halfW + 1.0);
      const y = 7.6 - Math.sin(t * Math.PI) * 1.35;
      pts.push(new THREE.Vector3(x, y, 0));
      const f = new THREE.Mesh(triGeo, mats[i % mats.length]);
      spline.place(dummy, s, x, y - 0.3);
      f.position.copy(dummy.position);
      f.quaternion.copy(dummy.quaternion);
      f.rotateZ(Math.sin(s + i) * 0.12);
      g.add(f);
    }
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.032, 4, false), matCable);
    spline.place(wire, s, 0, 0);
    g.add(wire);
  }
  return g;
}

/**
 * Painted yellow-and-white warning chevron / zebra bars flat on road ahead of obstacles/ramps
 */
function createWarningStrip(width = 3.6): THREE.Mesh {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(245, 200, 62, 0.72)' : 'rgba(242, 245, 248, 0.68)';
    ctx.fillRect(i * 44, 6, 28, 52);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 1.35),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/**
 * Sculpted Monster Zombie road-blocker with glowing eyes & swaying raised arms
 */
function createZombie(matShadow: THREE.MeshBasicMaterial, variant = 0): THREE.Group {
  const g = new THREE.Group();
  const skinColor = variant % 2 === 0 ? '#5c7f52' : '#4a6b58';
  const clothColor = variant % 2 === 0 ? '#3a2b3d' : '#4c332b';
  const matSkin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.88 });
  const matCloth = new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.94 });
  const matEye = new THREE.MeshBasicMaterial({ color: variant % 2 === 0 ? new THREE.Color(0.8, 3.0, 0.9) : new THREE.Color(3.0, 0.4, 0.3) });

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), matShadow);
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);

  const legGeo = new THREE.CapsuleGeometry(0.11, 0.48, 5, 8);
  [-0.18, 0.18].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, matCloth); leg.position.set(lx, 0.42, 0); leg.castShadow = true; g.add(leg);
  });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.42, 6, 10), matCloth);
  torso.position.set(0, 1.06, -0.05); torso.rotation.x = 0.24; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), matSkin);
  head.position.set(0, 1.56, -0.14); head.castShadow = true; g.add(head);
  // Glowing zombie eyes facing player (+Z)
  [-0.075, 0.075].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), matEye);
    eye.position.set(ex, 1.58, 0.045); g.add(eye);
  });
  // Raised outstretched menacing arms
  [-0.3, 0.3].forEach((ax, idx) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.44, 5, 8), matSkin);
    arm.position.set(ax, 1.24, 0.22); arm.rotation.x = Math.PI * 0.42 + (idx === 0 ? -0.18 : 0.12);
    arm.castShadow = true; g.add(arm);
  });
  g.scale.setScalar(1.08);
  return g;
}

/**
 * South-Cinema Villain Boss Armored Monster SUV ("Bhoot Biker" / "Chakra Don" / "Don Bhairava")
 */
function createBossSUV(accentColor = '#e62a2a'): { mesh: THREE.Group; beaconMat: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  const matArmor = new THREE.MeshPhysicalMaterial({ color: '#11141a', roughness: 0.28, metalness: 0.72, clearcoat: 0.9, envMapIntensity: 1.6 });
  const matGold = new THREE.MeshStandardMaterial({ color: '#f0b826', roughness: 0.24, metalness: 0.88 });
  const matGlass = new THREE.MeshPhysicalMaterial({ color: '#450e12', roughness: 0.1, metalness: 0.8, clearcoat: 1.0 });
  const matRubber = new THREE.MeshStandardMaterial({ color: '#14161a', roughness: 0.92 });
  const matRed = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.3, 0.25) });
  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.45, 0.2) });
  const matTrim = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35, metalness: 0.4 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.95, 1.08, 5.4), matArmor);
  chassis.position.set(0, 1.06, 0); chassis.castShadow = true; chassis.receiveShadow = true; g.add(chassis);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.95, 3.0), matArmor);
  cabin.position.set(0, 1.98, 0.25); cabin.castShadow = true; g.add(cabin);
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.56, 0.12), matGlass);
  rearWin.position.set(0, 2.02, 1.76); g.add(rearWin);
  // Racing stripes & menacing golden bullbar spikes on rear facing the chasing hero
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 5.46), matTrim);
  stripe.position.set(0, 1.62, 0); g.add(stripe);
  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.32, 0.28), matGold);
  rearBar.position.set(0, 0.72, 2.75); g.add(rearBar);
  [-1.2, -0.4, 0.4, 1.2].forEach((sx) => {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 6), matGold);
    spike.rotation.x = Math.PI / 2; spike.position.set(sx, 0.74, 3.02); g.add(spike);
  });
  // Twin glowing red taillight bars + roof siren/beacon
  [-0.95, 0.95].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.12), matRed);
    tl.position.set(tx, 1.22, 2.72); g.add(tl);
  });
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.36), beaconMat);
  beacon.position.set(0, 2.58, 0.25); g.add(beacon);

  const wGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.48, 16); wGeo.rotateZ(Math.PI / 2);
  const rGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.5, 10); rGeo.rotateZ(Math.PI / 2);
  for (const wz of [-1.72, 1.72]) {
    for (const wx of [-1.52, 1.52]) {
      const w = new THREE.Mesh(wGeo, matRubber); w.position.set(wx, 0.58, wz); w.castShadow = true; g.add(w);
      const r = new THREE.Mesh(rGeo, matGold); r.position.set(wx, 0.58, wz); g.add(r);
    }
  }
  return { mesh: g, beaconMat };
}

/**
 * Stylized Saffron-Gold Rescue Figure ("Meera") waving beside the Story Finish Rescue Arch!
 */
function createMeera(): THREE.Group {
  const g = new THREE.Group();
  const matSari = new THREE.MeshPhysicalMaterial({ color: '#f5a623', emissive: '#a85a08', emissiveIntensity: 0.35, roughness: 0.45, clearcoat: 0.6 });
  const matBlouse = new THREE.MeshStandardMaterial({ color: '#e62e5c', emissive: '#78102b', emissiveIntensity: 0.32, roughness: 0.55 });
  const matSkin = new THREE.MeshStandardMaterial({ color: '#d89b72', roughness: 0.7 });
  const matHair = new THREE.MeshStandardMaterial({ color: '#1b1718', roughness: 0.85 });
  const matGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 0.7), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false });

  // Flowing skirt base (flat top meets waist seamlessly)
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.46, 0.96, 14), matSari);
  skirt.position.y = 0.48; skirt.castShadow = true; g.add(skirt);
  // Connected waist & upper blouse/shoulders
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.28, 6, 12), matBlouse);
  torso.position.y = 1.14; torso.castShadow = true; g.add(torso);
  // Diagonal dupatta sash draped across shoulder
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 6, 14), matSari);
  sash.rotation.set(Math.PI / 2 - 0.55, 0.3, 0.25); sash.position.set(0.02, 1.18, 0.04); g.add(sash);
  // Connected neck + head + hair
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.16, 8), matSkin);
  neck.position.set(0, 1.44, 0); g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), matSkin);
  head.position.set(0, 1.62, 0); head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), matHair);
  hair.position.set(0, 1.66, -0.02); g.add(hair);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), matHair);
  bun.position.set(0, 1.56, -0.19); g.add(bun);
  // Connected resting left arm + waving right arm
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 4, 8), matSkin);
  leftArm.position.set(-0.24, 1.12, 0); leftArm.rotation.z = 0.24; g.add(leftArm);
  const waveArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.44, 4, 8), matSkin);
  waveArm.position.set(0.29, 1.42, 0.02); waveArm.rotation.z = -0.58; g.add(waveArm);
  // Warm golden beacon halo on ground
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.88, 24), matGlow);
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.08; g.add(halo);
  g.scale.setScalar(1.32);
  return g;
}

function createTempleTower(matStone: THREE.MeshStandardMaterial, matGold: THREE.MeshStandardMaterial, matGlow: THREE.MeshBasicMaterial, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.2, 9.6), matStone); plinth.position.y = 1.1; plinth.castShadow = true; plinth.receiveShadow = true; g.add(plinth);
  const sanctum = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.4, 7.2), matStone); sanctum.position.y = 4.9; sanctum.castShadow = true; sanctum.receiveShadow = true; g.add(sanctum);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.1, 0.4), matGlow); door.position.set(0, 3.8, 3.55); g.add(door);
  [
    { y: 8.3, w: 6.4, h: 1.8 }, { y: 10.0, w: 5.5, h: 1.8 }, { y: 11.7, w: 4.5, h: 1.8 },
    { y: 13.3, w: 3.5, h: 1.7 }, { y: 14.8, w: 2.5, h: 1.5 }, { y: 16.0, w: 1.7, h: 1.2 }
  ].forEach((t) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.w), matStone); b.position.y = t.y; b.castShadow = true; g.add(b);
    const band = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.35, 0.24, t.w + 0.35), matGold); band.position.y = t.y - t.h * 0.42; g.add(band);
  });
  const amalaka = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.32, 8, 16), matGold); amalaka.rotation.x = Math.PI / 2; amalaka.position.y = 16.8; g.add(amalaka);
  const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), matGold); kalash.position.y = 17.6; g.add(kalash);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.0, 10), matGold); spire.position.y = 18.85; g.add(spire);
  g.scale.setScalar(scale);
  return g;
}

function createTempleGate(matStone: THREE.MeshStandardMaterial, matGold: THREE.MeshStandardMaterial, matMarigold: THREE.MeshStandardMaterial, matFlame: THREE.MeshBasicMaterial, width = 14.8, height = 7.2): THREE.Group {
  const g = new THREE.Group();
  [-width / 2, width / 2].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), matStone); base.position.set(px, 0.6, 0); base.castShadow = true; g.add(base);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.54, height - 1.2, 10), matStone); col.position.set(px, 1.2 + (height - 1.2) / 2, 0); col.castShadow = true; g.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 1.4), matGold); cap.position.set(px, height + 0.15, 0); g.add(cap);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), matFlame); flame.position.set(px + (px > 0 ? -0.95 : 0.95), 1.48, 0.45); g.add(flame);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(width + 2.2, 0.95, 1.25), matStone); lintel.position.y = height + 0.72; lintel.castShadow = true; g.add(lintel);
  const crest = new THREE.Mesh(new THREE.BoxGeometry(width * 0.48, 0.72, 0.85), matGold); crest.position.y = height + 1.52; g.add(crest);
  const garland = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.8, 2.2), matMarigold); garland.position.set(0, height - 0.72, 0.2); g.add(garland);
  return g;
}

/**
 * Carved Rajasthani Jaisalmer Sandstone Fort / Haveli with domes & crenellations!
 */
function createDesertFort(matFort: THREE.MeshStandardMaterial, matGold: THREE.MeshStandardMaterial, matGlow: THREE.MeshBasicMaterial, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.BoxGeometry(14, 7.6, 10), matFort);
  main.position.y = 3.8; main.castShadow = true; main.receiveShadow = true; g.add(main);
  // Corner domed chhatri turrets
  [[-6.2, -4.2], [6.2, -4.2], [-6.2, 4.2], [6.2, 4.2]].forEach(([tx, tz]) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.85, 9.6, 10), matFort);
    t.position.set(tx, 4.8, tz); t.castShadow = true; g.add(t);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.65, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matGold);
    dome.position.set(tx, 9.5, tz); g.add(dome);
  });
  const archDoor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.8, 0.45), matGlow);
  archDoor.position.set(0, 2.1, 5.05); g.add(archDoor);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Goa wooden beach shack with slanted thatched roof & warm glowing bulb!
 */
function createBeachShack(matWood: THREE.MeshStandardMaterial, matRoof: THREE.MeshStandardMaterial, matBulb: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.8, 5.8), matWood);
  base.position.y = 1.9; base.castShadow = true; base.receiveShadow = true; g.add(base);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.6, 4), matRoof);
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.18, 1.0, 0.96); roof.position.y = 4.9; roof.castShadow = true; g.add(roof);
  [-2.2, 0, 2.2].forEach((bx) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), matBulb);
    bulb.position.set(bx, 3.65, 3.1); g.add(bulb);
  });
  return g;
}

function buildInstancedNeemForest(placements: { matrix: THREE.Matrix4; seed: number }[], matBark: THREE.MeshStandardMaterial, matLeaf: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  if (placements.length === 0) return group;
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 4.4, 7); trunkGeo.translate(0, 2.2, 0);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, matBark, placements.length);
  trunkInst.castShadow = true; trunkInst.receiveShadow = true;
  const cardGeo = new THREE.PlaneGeometry(5.6, 5.2);
  const cardsPerTree = 5;
  const cardInst = new THREE.InstancedMesh(cardGeo, matLeaf, placements.length * cardsPerTree);
  cardInst.castShadow = true; cardInst.receiveShadow = true;
  const localMat = new THREE.Matrix4(), finalMat = new THREE.Matrix4(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), quat = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  let ci = 0;
  const offsets = [
    { x: 0, y: 5.5, z: 0, rx: 0, ry: 0, s: 1.05 }, { x: 0.4, y: 5.7, z: 0.2, rx: 0.15, ry: Math.PI * 0.35, s: 0.96 },
    { x: -0.4, y: 5.4, z: -0.2, rx: -0.14, ry: Math.PI * 0.72, s: 0.92 }, { x: 0, y: 6.7, z: 0, rx: 1.18, ry: 0.4, s: 0.98 },
    { x: 0, y: 5.8, z: 0.1, rx: -0.95, ry: 1.6, s: 0.85 }
  ];
  placements.forEach((p, idx) => {
    trunkInst.setMatrixAt(idx, p.matrix);
    for (let k = 0; k < cardsPerTree; k++) {
      const o = offsets[k];
      euler.set(o.rx, o.ry + (p.seed % 11) * 0.3, 0); quat.setFromEuler(euler); pos.set(o.x, o.y, o.z); scl.setScalar(o.s);
      localMat.compose(pos, quat, scl); finalMat.multiplyMatrices(p.matrix, localMat);
      cardInst.setMatrixAt(ci++, finalMat);
    }
  });
  trunkInst.instanceMatrix.needsUpdate = true; cardInst.instanceMatrix.needsUpdate = true;
  group.add(trunkInst, cardInst);
  return group;
}

/**
 * Instanced realistic swaying Coconut Palm Trees for Goa Coast & Thar Oasis (2 draw calls!)
 */
function buildInstancedPalmForest(placements: { matrix: THREE.Matrix4; seed: number }[], matBark: THREE.MeshStandardMaterial, matFrond: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  if (placements.length === 0) return group;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 9.5, 7); trunkGeo.translate(0, 4.75, 0);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, matBark, placements.length);
  trunkInst.castShadow = true; trunkInst.receiveShadow = true;
  const frondGeo = new THREE.PlaneGeometry(3.4, 5.2, 1, 2);
  frondGeo.translate(0, 2.6, 0);
  const fp = frondGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fp.count; i++) {
    const y = fp.getY(i);
    const t = y / 5.2;
    fp.setZ(i, -t * t * 1.4);
  }
  frondGeo.computeVertexNormals();
  const frondsPerPalm = 6;
  const frondInst = new THREE.InstancedMesh(frondGeo, matFrond, placements.length * frondsPerPalm);
  frondInst.castShadow = true; frondInst.receiveShadow = true;
  const localMat = new THREE.Matrix4(), finalMat = new THREE.Matrix4(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), quat = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  let fi = 0;
  placements.forEach((p, idx) => {
    trunkInst.setMatrixAt(idx, p.matrix);
    for (let k = 0; k < frondsPerPalm; k++) {
      const yaw = (k / frondsPerPalm) * Math.PI * 2 + (p.seed % 5) * 0.4;
      euler.set(1.18 + (k % 2) * 0.16, yaw, 0); quat.setFromEuler(euler);
      pos.set(0, 9.3, 0); scl.setScalar(1.0);
      localMat.compose(pos, quat, scl); finalMat.multiplyMatrices(p.matrix, localMat);
      frondInst.setMatrixAt(fi++, finalMat);
    }
  });
  trunkInst.instanceMatrix.needsUpdate = true; frondInst.instanceMatrix.needsUpdate = true;
  group.add(trunkInst, frondInst);
  return group;
}

function buildDistantPeaks(spline: TrackSpline, totalLen: number, getSegmentId: (s: number) => BiomeId, matRock: THREE.MeshStandardMaterial, matSnow: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const count = Math.max(16, Math.round(totalLen / 100));
  for (let i = 0; i < count; i++) {
    const s = 380 + i * 95;
    if (s > totalLen) break;
    const segId = getSegmentId(s);
    const side = segId === 'coastal' ? -1 : i % 2 === 0 ? -1 : 1;
    if (segId === 'desert') continue;
    const f = spline.getFrame(s);
    const dist = 132 + (i % 4) * 32;
    const h = 68 + ((i * 37) % 66);
    const r = 58 + ((i * 23) % 34);
    const peak = new THREE.Group();
    const base = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), matRock);
    base.position.y = h * 0.45; peak.add(base);
    if (segId === 'mountain' || segId === 'snow' || segId === 'temple') {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, h * 0.42, 7), matSnow);
      cap.position.y = h * 0.72; peak.add(cap);
    }
    peak.position.copy(f.pos).addScaledVector(f.right, side * dist).addScaledVector(f.up, -14);
    peak.rotation.y = i * 0.9;
    g.add(peak);
  }
  const endSeg = getSegmentId(totalLen - 50);
  if (endSeg === 'mountain' || endSeg === 'snow' || endSeg === 'monsoon') {
    const endF = spline.getFrame(totalLen - 5);
    [-110, 0, 115].forEach((ox, idx) => {
      const h = idx === 1 ? 145 : 112;
      const r = idx === 1 ? 105 : 88;
      const peak = new THREE.Group();
      const base = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), matRock);
      base.position.y = h * 0.42; peak.add(base);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.48, h * 0.48, 8), matSnow);
      cap.position.y = h * 0.7; peak.add(cap);
      peak.position.copy(endF.pos).addScaledVector(endF.fwd, 195).addScaledVector(endF.right, ox).addScaledVector(endF.up, -18);
      g.add(peak);
    });
  }
  return g;
}

function buildFestoonLights(spline: TrackSpline, sList: number[], halfW: number, matBulb: THREE.MeshBasicMaterial, matCable: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  if (sList.length === 0) return g;
  const bulbGeo = new THREE.SphereGeometry(0.14, 7, 6);
  const bulbsPerStrand = 11;
  const bulbInst = new THREE.InstancedMesh(bulbGeo, matBulb, sList.length * bulbsPerStrand);
  const dummy = new THREE.Object3D();
  let bi = 0;
  for (const s of sList) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < bulbsPerStrand; i++) {
      const t = i / (bulbsPerStrand - 1);
      const x = (t - 0.5) * 2 * (halfW + 0.8);
      const y = 7.4 - Math.sin(t * Math.PI) * 1.15;
      pts.push(new THREE.Vector3(x, y, 0));
      spline.place(dummy, s, x, y - 0.14);
      dummy.updateMatrix();
      bulbInst.setMatrixAt(bi++, dummy.matrix);
    }
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.03, 5, false), matCable);
    spline.place(wire, s, 0, 0); g.add(wire);
  }
  bulbInst.count = bi; bulbInst.instanceMatrix.needsUpdate = true;
  g.add(bulbInst);
  return g;
}

function createAmbientPetals(count = 160): { points: THREE.Points; uniforms: { uTime: { value: number } } } {
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 38; pos[i * 3 + 1] = Math.random() * 14; pos[i * 3 + 2] = (Math.random() - 0.5) * 48;
    seed[i] = Math.random() * 100;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSeed; uniform float uTime; varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y = mod(p.y + sin(uTime * 1.1 + aSeed) * 1.6 - uTime * 0.45 + 14.0, 14.0);
        p.x += sin(uTime * 0.75 + aSeed * 1.7) * 1.8;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(82.0 / max(2.0, -mv.z), 2.0, 6.5);
        vAlpha = smoothstep(42.0, 6.0, -mv.z) * (0.48 + 0.42 * sin(uTime * 2.8 + aSeed));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard;
        gl_FragColor = vec4(1.0, 0.72, 0.24, pow(1.0 - r * 4.0, 1.8) * vAlpha);
      }
    `
  });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; points.visible = false;
  return { points, uniforms };
}

export function buildWorldForLevel(levelId: LevelId, textures: PBRTextureSet, sunDir: THREE.Vector3): JourneyWorld {
  const level = LEVEL_METAS.find((m) => m.id === levelId) ?? LEVEL_METAS[0];
  const isEndless = Boolean(level.isEndless);
  const trackLength = level.trackLength;
  const totalLength = isEndless ? trackLength : trackLength + RUNOUT_LENGTH;
  const segLen = trackLength / level.biomes.length;
  const segments: BiomeSegment[] = level.biomes.map((id, i) => ({
    id,
    palette: BIOME_PALETTES[id],
    start: i * segLen,
    end: i === level.biomes.length - 1 ? totalLength : (i + 1) * segLen
  }));

  const getSegmentAt = (s: number): BiomeSegment => {
    const ss = isEndless ? ((s % trackLength) + trackLength) % trackLength : s;
    for (let i = 0; i < segments.length; i++) if (ss < segments[i].end) return segments[i];
    return segments[segments.length - 1];
  };

  // Cached zero-GC atmosphere color buffers so per-frame updates allocate zero heap objects
  const _atmFogA = new THREE.Color();
  const _atmFogB = new THREE.Color();
  const _atmSunA = new THREE.Color();
  const _atmSunB = new THREE.Color();
  const _atmHSkyA = new THREE.Color();
  const _atmHSkyB = new THREE.Color();
  const _atmHGndA = new THREE.Color();
  const _atmHGndB = new THREE.Color();
  const _atmOut = {
    biome: segments[0].palette,
    skyProgress: 0,
    fogColor: new THREE.Color(),
    fogDensity: 0,
    sunColor: new THREE.Color(),
    sunIntensity: 0,
    hemiSky: new THREE.Color(),
    hemiGround: new THREE.Color(),
    hemiIntensity: 0,
    exposure: 0,
    headlight: 0,
    snowfall: 0,
    rainfall: 0,
    petals: 0
  };

  const getBlendedAtmosphere = (s: number) => {
    const ss = isEndless ? ((s % trackLength) + trackLength) % trackLength : s;
    let idx = segments.length - 1;
    for (let i = 0; i < segments.length; i++) {
      if (ss < segments[i].end) { idx = i; break; }
    }
    const cur = segments[idx].palette;
    let next = cur;
    let t = 0;
    const blendW = 90;
    if (idx < segments.length - 1 && ss > segments[idx].end - blendW) {
      next = segments[idx + 1].palette;
      t = THREE.MathUtils.smoothstep(ss, segments[idx].end - blendW, segments[idx].end);
    } else if (isEndless && idx === segments.length - 1 && ss > segments[idx].end - blendW) {
      // Seamless Snow Night -> Delhi Morning wrap around the closed loop!
      next = segments[0].palette;
      t = THREE.MathUtils.smoothstep(ss, segments[idx].end - blendW, segments[idx].end);
    }
    _atmOut.biome = cur;
    _atmOut.skyProgress = THREE.MathUtils.lerp(cur.skyProgress, next.skyProgress, t);
    _atmOut.fogColor.copy(_atmFogA.set(cur.fogColor)).lerp(_atmFogB.set(next.fogColor), t);
    _atmOut.fogDensity = THREE.MathUtils.lerp(cur.fogDensity, next.fogDensity, t);
    _atmOut.sunColor.copy(_atmSunA.set(cur.sunColor)).lerp(_atmSunB.set(next.sunColor), t);
    _atmOut.sunIntensity = THREE.MathUtils.lerp(cur.sunIntensity, next.sunIntensity, t);
    _atmOut.hemiSky.copy(_atmHSkyA.set(cur.hemiSky)).lerp(_atmHSkyB.set(next.hemiSky), t);
    _atmOut.hemiGround.copy(_atmHGndA.set(cur.hemiGround)).lerp(_atmHGndB.set(next.hemiGround), t);
    _atmOut.hemiIntensity = THREE.MathUtils.lerp(cur.hemiIntensity, next.hemiIntensity, t);
    _atmOut.exposure = THREE.MathUtils.lerp(cur.exposure, next.exposure, t);
    _atmOut.headlight = THREE.MathUtils.lerp(cur.headlight, next.headlight, t);
    _atmOut.snowfall = THREE.MathUtils.lerp(cur.snowfall, next.snowfall, t);
    _atmOut.rainfall = THREE.MathUtils.lerp(cur.rainfall, next.rainfall, t);
    _atmOut.petals = THREE.MathUtils.lerp(cur.petals, next.petals, t);
    return _atmOut;
  };

  const group = new THREE.Group();
  const spline = isEndless
    ? new TrackSpline(buildEndlessControlPoints(), totalLength, true)
    : new TrackSpline(buildSplineControlPoints(totalLength, levelId), totalLength, false);
  const factory = new AssetsFactory(textures, sunDir);
  const water = createWaterMaterial(sunDir);
  const hw = TRACK_HALF_WIDTH;

  const prepTex = (t: THREE.Texture, isSrgb: boolean, rx = 1, ry = 1, clampX = true) => {
    const c = t.clone(); c.needsUpdate = true;
    c.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    c.wrapS = clampX ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    return c;
  };

  // Real-world PBR wet-slicked highway tarmac (zero tin-foil glare, rich asphalt contrast!)
  const roadRough = prepTex(textures.roadRoughWet, false, 1, 1, true);
  const matDelhiRoad = new THREE.MeshPhysicalMaterial({ map: prepTex(textures.delhiAsphaltAlbedo, true), color: '#c4cad4', normalMap: prepTex(textures.delhiAsphaltNormal, false), normalScale: new THREE.Vector2(0.11, 0.11), roughnessMap: roadRough, roughness: 0.84, metalness: 0.06, clearcoat: 0.34, clearcoatRoughnessMap: roadRough, clearcoatRoughness: 0.34, envMapIntensity: 0.92 });
  const matFarmRoad = new THREE.MeshStandardMaterial({ map: prepTex(textures.farmRoadAlbedo, true), normalMap: prepTex(textures.farmRoadNormal, false), normalScale: new THREE.Vector2(0.18, 0.18), roughness: 0.9, metalness: 0.03 });
  const matTempleRoad = new THREE.MeshPhysicalMaterial({ map: prepTex(textures.templeStoneAlbedo, true, 1, 1, false), normalMap: prepTex(textures.templeStoneNormal, false, 1, 1, false), normalScale: new THREE.Vector2(0.32, 0.32), roughness: 0.78, metalness: 0.05, clearcoat: 0.22, clearcoatRoughness: 0.45, envMapIntensity: 0.95 });
  const matMountainRoad = new THREE.MeshPhysicalMaterial({ map: prepTex(textures.mountainRoadAlbedo, true), color: '#bec6d0', normalMap: prepTex(textures.mountainRoadNormal, false), normalScale: new THREE.Vector2(0.16, 0.16), roughnessMap: roadRough, roughness: 0.72, metalness: 0.1, clearcoat: 0.52, clearcoatRoughnessMap: roadRough, clearcoatRoughness: 0.26, envMapIntensity: 1.15 });
  const matDesertRoad = new THREE.MeshStandardMaterial({ map: prepTex(textures.desertRoadAlbedo, true), normalMap: prepTex(textures.desertRoadNormal, false), normalScale: new THREE.Vector2(0.22, 0.22), roughness: 0.9, metalness: 0.03 });
  const matCoastalRoad = new THREE.MeshPhysicalMaterial({ map: prepTex(textures.coastalRoadAlbedo, true), normalMap: prepTex(textures.coastalRoadNormal, false), normalScale: new THREE.Vector2(0.14, 0.14), roughnessMap: roadRough, roughness: 0.76, metalness: 0.08, clearcoat: 0.44, clearcoatRoughnessMap: roadRough, clearcoatRoughness: 0.28, envMapIntensity: 1.05 });
  const matMonsoonRoad = new THREE.MeshPhysicalMaterial({ map: prepTex(textures.monsoonRoadAlbedo, true), color: '#9eb0c4', normalMap: prepTex(textures.monsoonRoadNormal, false), normalScale: new THREE.Vector2(0.18, 0.18), roughnessMap: roadRough, roughness: 0.36, metalness: 0.2, clearcoat: 0.85, clearcoatRoughnessMap: roadRough, clearcoatRoughness: 0.14, envMapIntensity: 1.5 });
  const matSnowRoad = createSnowMaterial({ albedo: prepTex(textures.snowAlbedo, true, 2, 1, false), normal: prepTex(textures.snowNormal, false, 2, 1, false), rough: prepTex(textures.snowRough, false, 2, 1, false), sunDir, tint: '#e8f1fa', normalScale: 0.68, sparkleStrength: 1.25 });
  const matLondonRoad = new THREE.MeshPhysicalMaterial({ map: prepTex(textures.roofSlateAlbedo, true, 3, 2, false), color: '#525e6d', normalMap: prepTex(textures.roofSlateNormal, false, 3, 2, false), normalScale: new THREE.Vector2(0.18, 0.18), roughnessMap: roadRough, roughness: 0.56, metalness: 0.12, clearcoat: 0.42, clearcoatRoughnessMap: roadRough, clearcoatRoughness: 0.34, envMapIntensity: 0.72 });

  // Shared props/terrain materials
  const matSidewalk = new THREE.MeshStandardMaterial({ color: '#9c958b', roughness: 0.9, metalness: 0.03 });
  const matFarmGrass = new THREE.MeshStandardMaterial({ map: prepTex(textures.grassGroundAlbedo, true, 1, 1, false), roughness: 0.94, metalness: 0.02 });
  const matDesertSand = new THREE.MeshStandardMaterial({ map: prepTex(textures.desertSandAlbedo, true, 1, 1, false), normalMap: prepTex(textures.desertSandNormal, false, 1, 1, false), normalScale: new THREE.Vector2(0.65, 0.65), roughness: 0.92 });
  const matDesertFort = new THREE.MeshStandardMaterial({ map: prepTex(textures.desertFortAlbedo, true, 1, 1, false), normalMap: prepTex(textures.desertFortNormal, false, 1, 1, false), normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.85 });
  const matTempleGround = new THREE.MeshStandardMaterial({ color: '#9a6844', roughness: 0.88, metalness: 0.04 });
  const matJungleGround = new THREE.MeshStandardMaterial({ map: prepTex(textures.grassGroundAlbedo, true, 1, 1, false), color: '#456648', roughness: 0.92 });
  const matRockCliff = new THREE.MeshStandardMaterial({ map: textures.rockAlbedo, normalMap: textures.rockNormal, normalScale: new THREE.Vector2(1.4, 1.4), color: '#6b6a72', roughness: 0.92 });
  const matSnowFlank = createSnowMaterial({ albedo: prepTex(textures.snowAlbedo, true, 2, 1, false), normal: prepTex(textures.snowNormal, false, 2, 1, false), rough: prepTex(textures.snowRough, false, 2, 1, false), sunDir, tint: '#dfe9f4', normalScale: 0.55, sparkleStrength: 0.9 });
  const matPeakRock = new THREE.MeshStandardMaterial({ map: textures.rockAlbedo, color: '#4e596e', roughness: 0.96 });
  const matPeakSnow = new THREE.MeshStandardMaterial({ color: '#dce8f6', roughness: 0.86 });

  const matFacadeOchre = new THREE.MeshStandardMaterial({ map: textures.delhiFacadeOchre, normalMap: textures.delhiFacadeNormal, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.85 });
  const matFacadeTerra = new THREE.MeshStandardMaterial({ map: textures.delhiFacadeTerracotta, normalMap: textures.delhiFacadeNormal, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.85 });
  const matFacadeTeal = new THREE.MeshStandardMaterial({ map: textures.delhiFacadeTeal, normalMap: textures.delhiFacadeNormal, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.85 });
  const facadeMats = [matFacadeOchre, matFacadeTerra, matFacadeTeal];
  const matSintex = new THREE.MeshStandardMaterial({ color: '#1b1e24', roughness: 0.52, metalness: 0.1 });
  const matKerbY = new THREE.MeshStandardMaterial({ color: '#eab314', roughness: 0.68 });
  const matKerbB = new THREE.MeshStandardMaterial({ color: '#21242b', roughness: 0.78 });
  const matPole = new THREE.MeshStandardMaterial({ color: '#39404a', roughness: 0.42, metalness: 0.7 });
  const matLampGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.0, 1.05) });
  const matBarricadeY = new THREE.MeshStandardMaterial({ color: '#f2b81a', roughness: 0.52, metalness: 0.16 });
  const matDark = new THREE.MeshStandardMaterial({ color: '#1f2329', roughness: 0.72, metalness: 0.25 });
  const matReflect = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 1.1, 0.25) });
  const matTempleStone = new THREE.MeshStandardMaterial({ map: textures.templeStoneAlbedo, normalMap: textures.templeStoneNormal, normalScale: new THREE.Vector2(1.0, 1.0), color: '#dfa46c', roughness: 0.8 });
  const matTempleGold = new THREE.MeshStandardMaterial({ color: '#edb82c', roughness: 0.24, metalness: 0.88, envMapIntensity: 1.7 });
  const matTempleGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.45, 0.42) });
  const matMarigold = new THREE.MeshStandardMaterial({ map: textures.marigold, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.75 });
  const matNeemLeaf = new THREE.MeshStandardMaterial({ map: textures.neemLeaf, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.82 });
  const matPalmFrond = new THREE.MeshStandardMaterial({ map: textures.palmFrond, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.78 });
  const matBark = new THREE.MeshStandardMaterial({ color: '#4d3927', roughness: 0.94 });
  const matThatch = new THREE.MeshStandardMaterial({ color: '#8f7242', roughness: 0.95 });
  const matTruckRear = new THREE.MeshStandardMaterial({ map: textures.truckRearArt, roughness: 0.62 });

  const autoMats = {
    matGreen: new THREE.MeshPhysicalMaterial({ color: '#0f7337', roughness: 0.28, metalness: 0.26, clearcoat: 0.78, envMapIntensity: 1.4 }),
    matYellow: new THREE.MeshPhysicalMaterial({ color: '#f2bd1d', roughness: 0.32, metalness: 0.18, clearcoat: 0.7, envMapIntensity: 1.3 }),
    matRubber: new THREE.MeshStandardMaterial({ color: '#17191d', roughness: 0.92 }),
    matRim: new THREE.MeshStandardMaterial({ color: '#ebb61a', roughness: 0.4, metalness: 0.45 }),
    matDark,
    matGlass: new THREE.MeshPhysicalMaterial({ color: '#264056', roughness: 0.1, metalness: 0.65, clearcoat: 1.0, transparent: true, opacity: 0.76 }),
    matHeadlight: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.5, 1.7) }),
    matTaillight: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 0.32, 0.22) }),
    matShadow: new THREE.MeshBasicMaterial({ color: '#0b0e14', transparent: true, opacity: 0.45, depthWrite: false })
  };

  const obstacles: JourneyObstacle[] = [];
  const ramps: JourneyRamp[] = [];
  const bottles: JourneyBottle[] = [];
  const powerups: JourneyPowerUp[] = [];
  const conePlacements: THREE.Matrix4[] = [];
  const riverRanges: { start: number; end: number }[] = [];
  const barnRanges: { s: number }[] = [];
  const neemPlacements: { matrix: THREE.Matrix4; seed: number }[] = [];
  const palmPlacements: { matrix: THREE.Matrix4; seed: number }[] = [];
  const sprucePlacements: { matrix: THREE.Matrix4; seed: number }[] = [];
  const festoonList: number[] = [];
  const prayerFlagList: number[] = [];
  const dummy = new THREE.Object3D();
  const baseWarningStrip = createWarningStrip(3.6);
  const placeWarningStrip = (s: number, x: number) => {
    const strip = baseWarningStrip.clone();
    const f = spline.getFrame(s);
    strip.position.copy(f.pos).addScaledVector(f.right, x).addScaledVector(f.up, 0.04);
    const m = new THREE.Matrix4().makeBasis(f.right, f.up, f.fwd.clone().negate());
    strip.quaternion.setFromRotationMatrix(m);
    strip.rotateX(-Math.PI / 2);
    group.add(strip);
  };

  const pushCone = (s: number, x: number) => {
    spline.place(dummy, s, x, 0.02);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    conePlacements.push(dummy.matrix.clone());
  };

  const makeCoin = createGoldCoinRefs();
  const makeDiamond = createDiamondRefs();
  const makeMagnet = createMagnetMeshRefs();
  const makeShield = createShieldMeshRefs();
  const makeSurge = createSurgePowerUpRefs();

  const addPickup = (kind: 'coin' | 'diamond', s: number, x: number, y = 0.92) => {
    const mesh = kind === 'coin' ? makeCoin() : makeDiamond();
    const f = spline.getFrame(s);
    const basePos = f.pos.clone().addScaledVector(f.right, x).addScaledVector(f.up, y);
    mesh.position.copy(basePos);
    group.add(mesh);
    const value = kind === 'diamond' ? 25 : 1;
    const scoreVal = kind === 'diamond' ? 200 : 30;
    bottles.push({ kind, value, scoreVal, s, x, y, collected: false, mesh, basePos, origPos: basePos.clone(), origS: s, origX: x, phase: s * 0.27 });
  };
  const addCoin = (s: number, x: number, y = 0.88) => addPickup('coin', s, x, y);
  const addDiamond = (s: number, x: number, y = 1.65) => addPickup('diamond', s, x, y);
  const addCoinWeave = (s0: number, count: number, spacing: number, startX: number, endX: number, y = 0.88) => {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0;
      addCoin(s0 + i * spacing, THREE.MathUtils.lerp(startX, endX, t), y);
    }
  };
  const addPowerUp = (type: 'magnet' | 'shield' | 'surge', s: number, x: number, y = 1.02) => {
    const mesh = type === 'magnet' ? makeMagnet() : type === 'surge' ? makeSurge() : makeShield();
    const f = spline.getFrame(s);
    const basePos = f.pos.clone().addScaledVector(f.right, x).addScaledVector(f.up, y);
    mesh.position.copy(basePos);
    group.add(mesh);
    powerups.push({ type, s, x, y, collected: false, mesh, basePos, phase: s * 0.31 });
  };
  const addBottleLine = (s0: number, count: number, spacing: number, x: number, y = 0.92) => {
    for (let i = 0; i < count; i++) {
      addCoin(s0 + i * spacing, x, y);
    }
  };
  const addBottleArc = (sCenter: number, x: number, span: number, peakH: number, count = 5) => {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = 1.15 + Math.sin(t * Math.PI) * peakH;
      if (i === Math.floor(count / 2) && peakH >= 2.8) addDiamond(sCenter - span / 2 + t * span, x, y);
      else addCoin(sCenter - span / 2 + t * span, x, y);
    }
  };
  const addRamp = (s: number, x: number, launchVy = 15.2, label?: string, width = 3.6, length = 8.6, height = 2.0) => {
    const mesh = factory.createBoostRamp(width, length, height);
    spline.place(mesh, s, x, 0); group.add(mesh);
    ramps.push({ s, x, width, length, height, launchVy, halfW: width * 0.56, triggered: false, label });
    pushCone(s - length * 0.5 - 3.6, x - width * 0.58);
    pushCone(s - length * 0.5 - 3.6, x + width * 0.58);
    placeWarningStrip(s - length * 0.5 - 1.8, x);
  };
  const addAuto = (s: number, x: number, moveSpeed = 0, minS = 0, maxS = trackLength) => {
    const auto = createAutoRickshaw(autoMats);
    spline.place(auto, s, x, 0); group.add(auto);
    obstacles.push({ s, x, halfW: 0.92, halfL: 1.55, clearH: 2.02, type: 'auto', mesh: auto, baseS: s, baseX: x, moveSpeed, targetX: x, minS, maxS, dodgeTilt: 0, blinkerTimer: 0, laneSwitchDone: false });
  };
  const busPalette: Array<[string, string]> = [['#168a4b', '#f5d24b'], ['#d9541a', '#fff0a6'], ['#1b63b8', '#ffffff']];
  let busIdx = 0;
  const addBus = (s: number, x: number, moveSpeed = 5.4, minS = 0, maxS = trackLength) => {
    const [bCol, sCol] = busPalette[busIdx++ % busPalette.length];
    const bus = createCityBus(autoMats, bCol, sCol);
    spline.place(bus, s, x, 0); group.add(bus);
    obstacles.push({ s, x, halfW: 1.32, halfL: 4.75, clearH: 3.45, type: 'bus', mesh: bus, baseS: s, baseX: x, moveSpeed, targetX: x, minS, maxS, dodgeTilt: 0 });
  };
  const carPalette = ['#e24432', '#dce4ec', '#1a759f', '#f4a216'];
  let carIdx = 0;
  const addCar = (s: number, x: number, moveSpeed = 10.5, minS = 0, maxS = trackLength) => {
    const car = createSedanCar(autoMats, carPalette[carIdx++ % carPalette.length]);
    spline.place(car, s, x, 0); group.add(car);
    obstacles.push({ s, x, halfW: 0.96, halfL: 2.05, clearH: 1.82, type: 'car', mesh: car, baseS: s, baseX: x, moveSpeed, targetX: x, minS, maxS, dodgeTilt: 0 });
  };
  let zombieIdx = 0;
  const addZombie = (s: number, x: number) => {
    const z = createZombie(autoMats.matShadow, zombieIdx++);
    spline.place(z, s, x, 0); group.add(z);
    obstacles.push({ s, x, halfW: 0.56, halfL: 0.52, clearH: 1.68, type: 'zombie', hp: 1, maxHp: 1, mesh: z, baseS: s, baseX: x, targetX: x, dodgeTilt: 0 });
  };
  const addBruiser = (s: number, x: number) => {
    const br = createRiotBruiser(autoMats.matShadow);
    spline.place(br, s, x, 0); group.add(br);
    obstacles.push({ s, x, halfW: 0.72, halfL: 0.65, clearH: 2.15, type: 'bruiser', hp: 2, maxHp: 2, mesh: br, baseS: s, baseX: x, targetX: x, dodgeTilt: 0 });
  };
  const addDrone = (s: number, x: number) => {
    const dr = createSyndicateDrone();
    spline.place(dr, s, x, 0); group.add(dr);
    obstacles.push({ s, x, halfW: 0.98, halfL: 0.72, clearH: 3.1, type: 'drone', hp: 1, maxHp: 1, mesh: dr, baseS: s, baseX: x, targetX: x, dodgeTilt: 0 });
  };
  const baseBreaker = createSpeedBreaker(hw * 1.9);
  const addSpeedBreaker = (s: number) => {
    const m = baseBreaker.clone();
    spline.place(m, s, 0, 0.04); group.add(m);
    obstacles.push({ s, x: 0, halfW: hw - 0.5, halfL: 0.85, clearH: 0.25, type: 'speedbump', mesh: m });
  };
  const basePuddle = createWetPuddle();
  const addPuddle = (s: number, x: number) => {
    const m = basePuddle.clone();
    const f = spline.getFrame(s);
    m.position.copy(f.pos).addScaledVector(f.right, x).addScaledVector(f.up, 0.05);
    const mat4 = new THREE.Matrix4().makeBasis(f.right, f.up, f.fwd.clone().negate());
    m.quaternion.setFromRotationMatrix(mat4);
    m.rotateX(-Math.PI / 2);
    group.add(m);
    obstacles.push({ s, x, halfW: 1.55, halfL: 2.35, clearH: 0.2, type: 'puddle', mesh: m });
  };
  const scooterPalette = [['#d8dde4', '#2d6fa8'], ['#c22b2b', '#e2c268'], ['#1d6e58', '#f2e8dc'], ['#2a394e', '#e07a24']];
  let scooterIdx = 0;
  const addScooter = (s: number, x: number, moveSpeed = 7.5, minS = 0, maxS = trackLength) => {
    const [bCol, sCol] = scooterPalette[scooterIdx++ % scooterPalette.length];
    const sc = createScooter(autoMats, bCol, sCol);
    spline.place(sc, s, x, 0); group.add(sc);
    obstacles.push({ s, x, halfW: 0.48, halfL: 1.0, clearH: 1.72, type: 'scooter', mesh: sc, baseS: s, baseX: x, moveSpeed, targetX: x, minS, maxS, dodgeTilt: 0 });
  };
  const addTruck = (s: number, x: number, cab = '#e65a18', body = '#1e5b8c', accent = '#f5c226') => {
    const truck = createIndianTruck(autoMats, matTruckRear, cab, body, accent);
    spline.place(truck, s, x, 0); group.add(truck);
    obstacles.push({ s, x, halfW: 1.32, halfL: 3.65, clearH: 3.2, type: 'truck', mesh: truck, baseS: s, baseX: x, moveSpeed: 0, targetX: x });
  };
  // Shared painted "SLIDE ↓" overhead gate texture & glowing laser material
  const slideCanvas = document.createElement('canvas'); slideCanvas.width = 256; slideCanvas.height = 64;
  const sCtx = slideCanvas.getContext('2d')!;
  sCtx.fillStyle = '#181a20'; sCtx.fillRect(0, 0, 256, 64);
  for (let i = -1; i < 8; i++) {
    sCtx.fillStyle = '#f5b81a';
    sCtx.beginPath();
    sCtx.moveTo(i * 42, 0); sCtx.lineTo(i * 42 + 18, 0);
    sCtx.lineTo(i * 42 + 4, 64); sCtx.lineTo(i * 42 - 14, 64);
    sCtx.closePath(); sCtx.fill();
  }
  sCtx.fillStyle = 'rgba(18, 22, 28, 0.88)'; sCtx.fillRect(58, 10, 140, 44);
  sCtx.fillStyle = '#ffe159'; sCtx.font = 'bold 26px sans-serif';
  sCtx.textAlign = 'center'; sCtx.textBaseline = 'middle';
  sCtx.fillText('SLIDE ↓', 128, 34);
  const slideTex = new THREE.CanvasTexture(slideCanvas); slideTex.colorSpace = THREE.SRGBColorSpace;
  const matOverheadSign = new THREE.MeshStandardMaterial({ map: slideTex, emissive: '#5a3a08', emissiveIntensity: 0.35, roughness: 0.48 });
  const matOverheadLaser = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.48, 0.16) });

  const addBarricade = (s: number, x: number, width = 3.2) => {
    const bar = createBarricade(matBarricadeY, matDark, matReflect, width);
    spline.place(bar, s, x, 0); group.add(bar);
    obstacles.push({ s, x, halfW: width * 0.48, halfL: 0.35, clearH: 1.15, type: 'barricade', mesh: bar });
    // Real-world diagonal reflective orange-and-white warning cones + zebra paint ahead of barricade
    pushCone(s - 2.6, x - width * 0.45);
    pushCone(s - 2.6, x + width * 0.45);
    pushCone(s - 5.4, x);
    placeWarningStrip(s - 3.9, x);
  };
  const addOverhead = (s: number, x: number, width = 5.2) => {
    const gate = createOverheadGate(matDark, matOverheadSign, matOverheadLaser, matReflect, width);
    spline.place(gate, s, x, 0); group.add(gate);
    obstacles.push({ s, x, halfW: width * 0.48, halfL: 0.55, clearH: 3.1, type: 'overhead', mesh: gate });
    placeWarningStrip(s - 3.2, x);
  };

  // Pre-allocated pool of 6 Boss Hazard Bomb Barrels (zero runtime geometry allocation!)
  const bombPool: { obs: JourneyObstacle; ring: THREE.Mesh; capMat: THREE.MeshBasicMaterial }[] = [];
  for (let bi = 0; bi < 6; bi++) {
    const { group: bg, ring, capMat } = createBombBarrel();
    bg.visible = false;
    group.add(bg);
    const obs: JourneyObstacle = { s: -999, x: 0, halfW: 0.72, halfL: 0.72, clearH: 1.28, type: 'bomb', smashed: true, mesh: bg };
    obstacles.push(obs);
    bombPool.push({ obs, ring, capMat });
  }
  const spawnBossBomb = (s: number, x: number): boolean => {
    const slot = bombPool.find((p) => p.obs.smashed || !p.obs.mesh?.visible);
    if (!slot || !slot.obs.mesh) return false;
    slot.obs.s = s;
    slot.obs.x = x;
    slot.obs.smashed = false;
    slot.obs.clearedGiven = false;
    slot.obs.nearMissGiven = false;
    slot.obs.mesh.visible = true;
    spline.place(slot.obs.mesh, s, x, 0);
    return true;
  };
  const clearBossBombs = (): void => {
    for (let i = 0; i < bombPool.length; i++) {
      bombPool[i].obs.smashed = true;
      if (bombPool[i].obs.mesh) bombPool[i].obs.mesh!.visible = false;
      bombPool[i].obs.s = -999;
    }
  };
  const addHay = (s: number, x: number) => {
    const m = factory.createHayBale(1.0); spline.place(m, s, x, 0); group.add(m);
    obstacles.push({ s, x, halfW: 0.85, halfL: 0.85, clearH: 1.65, type: 'hay', mesh: m });
  };
  const addPumpkin = (s: number, x: number) => {
    const m = factory.createPumpkin(1.08); spline.place(m, s, x, 0); group.add(m);
    obstacles.push({ s, x, halfW: 0.72, halfL: 0.72, clearH: 1.05, type: 'pumpkin', mesh: m });
  };
  const addRock = (s: number, x: number, scale = 1.08) => {
    const m = factory.createRock(scale); spline.place(m, s, x, 0); group.add(m);
    obstacles.push({ s, x, halfW: 0.92 * scale, halfL: 0.85 * scale, clearH: 1.25 * scale, type: 'rock', mesh: m });
  };
  const addGantry = (s: number, signTex: THREE.Texture) => {
    const gg = new THREE.Group();
    [-hw - 0.9, hw + 0.9].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 7.6, 10), matPole);
      post.position.set(px, 3.8, 0); post.castShadow = true; gg.add(post);
    });
    const truss = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.4, 0.42, 0.42), matPole);
    truss.position.y = 7.45; gg.add(truss);
    const board = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.6, 0.25), new THREE.MeshStandardMaterial({ map: signTex, emissive: '#0c3b20', emissiveIntensity: 0.2, roughness: 0.45 }));
    board.position.set(0, 7.5, 0.18); gg.add(board);
    spline.place(gg, s, 0, 0); group.add(gg);
  };

  const matTunnelWall = new THREE.MeshStandardMaterial({
    color: '#252c37',
    roughness: 0.42,
    metalness: 0.16,
    envMapIntensity: 0.55
  });
  const matTunnelInner = new THREE.MeshStandardMaterial({
    color: '#1b222c',
    roughness: 0.34,
    metalness: 0.2,
    envMapIntensity: 0.45
  });
  const matTunnelRim = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.58, metalness: 0.25 });
  const matTunnelLed = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.0, 1.05) });
  const matTunnelChev = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 1.45, 0.2) });
  const matRubbleStone = new THREE.MeshStandardMaterial({ map: textures.rockAlbedo, normalMap: textures.rockNormal, color: '#827e78', roughness: 0.88 });

  const addWetTunnel = (centerS: number, length = 34) => {
    const tg = new THREE.Group();
    const innerR = hw + 1.42;
    const panelCount = 16;
    const arcStep = Math.PI / panelCount;
    const panelW = (innerR * arcStep) * 1.18;
    const panelGeo = new THREE.BoxGeometry(panelW, 0.72, length);
    // Solid thick concrete vault slabs wrapping smoothly 0 -> PI around the highway
    for (let i = 0; i < panelCount; i++) {
      const ang = (i + 0.5) * arcStep;
      const slab = new THREE.Mesh(panelGeo, i % 2 === 0 ? matTunnelWall : matTunnelInner);
      slab.position.set(Math.cos(ang) * (innerR + 0.34), Math.sin(ang) * (innerR + 0.34) - 0.15, 0);
      slab.rotation.z = ang - Math.PI / 2;
      slab.castShadow = true;
      slab.receiveShadow = true;
      tg.add(slab);
    }

    // Thick structural portal rings & concrete inner ribs
    for (let z = -length * 0.5; z <= length * 0.5 + 0.1; z += length / 5) {
      const isPortal = Math.abs(Math.abs(z) - length * 0.5) < 0.2;
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(innerR - 0.02, isPortal ? 0.42 : 0.22, 8, 22, Math.PI),
        matTunnelRim
      );
      rib.position.set(0, -0.15, z);
      tg.add(rib);
    }

    // Overhead sodium-warm LED strips & reflective amber side chevrons
    for (let z = -length * 0.42; z <= length * 0.42 + 0.1; z += 7.5) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 1.8), matTunnelLed);
      lamp.position.set(0, innerR - 0.22, z);
      tg.add(lamp);
      for (const side of [-1, 1]) {
        const chev = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.95), matTunnelChev);
        chev.position.set(side * (hw + 1.15), 1.65, z);
        tg.add(chev);
      }
    }

    spline.place(tg, centerS, 0, 0);
    group.add(tg);
    barnRanges.push({ s: centerS });
    // Grounded weathered rubble piles outside tunnel portal shoulders
    for (const mouth of [-length * 0.5 - 2.6, length * 0.5 + 2.6]) {
      for (const side of [-1, 1]) {
        const rp = createRubblePile(matRubbleStone, 0.85 + ((Math.abs(centerS + side) % 3) * 0.16));
        spline.place(rp, centerS + mouth, side * (hw + 1.55), 0);
        group.add(rp);
      }
    }
  };

  // Populate every biome segment cleanly with authentic props, roads, terrain & gameplay!
  segments.forEach((seg, segIdx) => {
    const { id, start, end } = seg;
    const len = end - start;
    const isEnd = segIdx === segments.length - 1;
    const safeEnd = isEnd ? trackLength - 40 : end - 30;
    const safeStart = start + 24;

    if (id === 'delhi') {
      const road = new THREE.Mesh(buildRoadStrip(spline, start, end, hw, 4, 18), matDelhiRoad);
      road.receiveShadow = true; group.add(road);
      group.add(new THREE.Mesh(buildTerrainFlanks(spline, Math.max(0, start - 2), end + 2, hw, 32, 6, (_s, frac) => (frac < 0.06 ? 0.16 : 0.2)), matSidewalk));

      // Instanced yellow-black kerbs
      const kSteps = Math.ceil((end - start) / 3) + 2;
      const kGeo = new THREE.BoxGeometry(0.45, 0.26, 2.95);
      const kY = new THREE.InstancedMesh(kGeo, matKerbY, kSteps + 2);
      const kB = new THREE.InstancedMesh(kGeo, matKerbB, kSteps + 2);
      let kyi = 0, kbi = 0;
      for (let s = start + 3; s < end - 2; s += 3) {
        const isY = Math.floor(s / 3) % 2 === 0;
        for (const side of [-1, 1]) {
          spline.place(dummy, s, side * (hw + 0.22), 0.12); dummy.updateMatrix();
          if (isY) kY.setMatrixAt(kyi++, dummy.matrix); else kB.setMatrixAt(kbi++, dummy.matrix);
        }
      }
      kY.count = kyi; kB.count = kbi; kY.instanceMatrix.needsUpdate = true; kB.instanceMatrix.needsUpdate = true;
      group.add(kY, kB);

      // Normal-mapped weathered Delhi apartments + Sintex rooftop tanks
      for (let s = start + 22; s < end - 12; s += 26) {
        for (const side of [-1, 1]) {
          const hr = Math.sin(s * 0.73 + side * 1.9) * 0.5 + 0.5;
          const bw = 11 + hr * 6, bd = 14 + ((s * 7) % 5), bh = 10 + hr * 9;
          const bg = new THREE.Group();
          const box = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), facadeMats[(Math.floor(s / 26) + (side > 0 ? 1 : 0)) % 3]);
          box.position.y = bh / 2; box.castShadow = true; box.receiveShadow = true; bg.add(box);
          const parapet = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 0.7, bd + 0.5), matSidewalk);
          parapet.position.y = bh + 0.35; bg.add(parapet);
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.8, 12), matSintex);
          tank.position.set(side * -1.8, bh + 1.5, -2.5); bg.add(tank);
          spline.place(bg, s + (side > 0 ? 8 : 0), side * (hw + 6.4 + bw * 0.5), 0.15); group.add(bg);
        }
      }
      addGantry(start + 46, textures.highwaySign);
      addWetTunnel(start + 104, 34);
      if (len > 420) addGantry(end - 56, textures.highwaySign);
      // Opening dark-mirror puddles
      addPuddle(start + 32, -2.6);
      addPuddle(start + 122, 2.2);
      const lCount = Math.ceil(len / 34) * 2 + 4;
      const lp = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 7), matPole, lCount);
      const lb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 8), matLampGlow, lCount);
      let li = 0;
      for (let s = start + 18; s < end - 12; s += 34) {
        for (const side of [-1, 1]) {
          spline.place(dummy, s, side * (hw + 1.1), 3.1); dummy.updateMatrix(); lp.setMatrixAt(li, dummy.matrix);
          spline.place(dummy, s, side * (hw + 0.5), 6.2); dummy.updateMatrix(); lb.setMatrixAt(li, dummy.matrix); li++;
        }
      }
      lp.count = li; lb.count = li; lp.instanceMatrix.needsUpdate = true; lb.instanceMatrix.needsUpdate = true; group.add(lp, lb);
      for (let s = start + 14; s < end - 8; s += 26) {
        for (const side of [-1, 1]) {
          spline.place(dummy, s, side * (hw + 3.2), 0.15);
          dummy.scale.setScalar(0.84 + (Math.sin(s * 0.4) * 0.5 + 0.5) * 0.3); dummy.updateMatrix();
          neemPlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s) });
        }
      }
      group.add(buildOverheadWires(spline, start, end, hw, matDark));
      festoonList.push(start + 120, start + 230, start + 345);
      // Gameplay
      addBottleLine(start + 30, 5, 6.2, 0);
      addScooter(start + 46, -4.1, 8.2, start + 24, safeEnd);
      addPowerUp('magnet', start + 98, 2.2);
      addAuto(start + 74, 2.2, 4.8, start + 42, safeEnd);
      addBottleLine(start + 66, 4, 6.2, -2.2);
      addBarricade(start + 122, -2.1); addBottleArc(start + 122, -2.1, 14, 1.9, 3);
      addRamp(start + 170, 0, 15.8, 'AUTO JUMP!'); addAuto(start + 184, 0, 0); addBottleArc(start + 184, 0, 22, 3.6, 5);
      addAuto(start + 240, -2.8, 5.2, start + 195, safeEnd); addBottleLine(start + 220, 5, 6.0, 2.5);
      addPowerUp('shield', start + 272, 2.5);
      addScooter(start + 308, -4.2, 7.6, start + 220, safeEnd);
      addAuto(start + 288, 2.6, 5.0, start + 210, safeEnd);
      addBarricade(start + 334, 0, 3.6); addBottleArc(start + 334, 0, 14, 2.0, 3);
      addRamp(start + 382, -1.8, 17.6, 'TRUCK OVER!', 3.8, 9.2, 2.15);
      addTruck(start + 398, -1.8, '#e65a18', '#1e5b8c', '#f5c226');
      addBottleArc(start + 398, -1.8, 24, 4.4, 5);
      if (start + 455 < safeEnd) addAuto(start + 448, 2.4, 4.5, start + 390, safeEnd);
    }

    if (id === 'desert') {
      const road = new THREE.Mesh(buildRoadStrip(spline, start, end, hw, 4, 18), matDesertRoad);
      road.receiveShadow = true; group.add(road);
      group.add(new THREE.Mesh(buildTerrainFlanks(spline, Math.max(0, start - 2), end + 2, hw, 72, 6, (side, frac, s) => frac * 3.5 + Math.sin(s * 0.035 + side) * frac * 9.5 + Math.pow(frac, 1.4) * 14, 24), matDesertSand));
      if (segIdx === 0) addGantry(start + 60, textures.highwaySignL2);

      // Jaisalmer carved sandstone forts & desert oasis palms!
      for (let s = start + 55; s < end - 30; s += 95) {
        const side = Math.floor(s / 95) % 2 === 0 ? -1 : 1;
        const fort = createDesertFort(matDesertFort, matTempleGold, matTempleGlow, 0.9 + ((s % 3) * 0.14));
        spline.place(fort, s, side * (hw + 14.5), 1.4);
        fort.rotateY(side > 0 ? -Math.PI / 2 : Math.PI / 2);
        group.add(fort);
      }
      for (let s = start + 28; s < end - 14; s += 38) {
        const side = Math.floor(s / 38) % 2 === 0 ? 1 : -1;
        spline.place(dummy, s, side * (hw + 5.2 + (Math.sin(s) * 0.5 + 0.5) * 8), 0.8);
        dummy.scale.setScalar(0.85 + (Math.cos(s * 0.5) * 0.5 + 0.5) * 0.3); dummy.updateMatrix();
        palmPlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s) });
      }
      for (let s = start + 40; s < safeEnd; s += 110) {
        addBottleLine(s, 5, 6.2, s % 220 < 110 ? 0 : -2.2);
      }
      addAuto(start + 82, 2.3, 4.8, start + 50, safeEnd);
      addBarricade(start + 150, -2.0); addBottleArc(start + 150, -2.0, 14, 2.0, 3);
      addRamp(start + 225, 0, 17.6, 'TRUCK OVER!', 3.8, 9.2, 2.15);
      addTruck(start + 241, 0, '#d95414', '#b88228', '#fff0a6');
      addBottleArc(start + 241, 0, 24, 4.4, 5);
      if (start + 380 < safeEnd) {
        addAuto(start + 340, -2.4, 5.2, start + 290, safeEnd);
        addRamp(start + 410, 1.8, 15.6, 'DUNE AIR!');
        addBottleLine(start + 430, 5, 6.5, 1.8, 2.2);
      }
      if (start + 560 < safeEnd) {
        addRock(start + 520, -2.2, 1.15);
        addAuto(start + 595, 2.2, 4.8, start + 520, safeEnd);
      }
    }

    if (id === 'farm') {
      const road = new THREE.Mesh(buildRoadStrip(spline, start, end, hw, 4, 18), matFarmRoad);
      road.receiveShadow = true; group.add(road);
      group.add(new THREE.Mesh(buildTerrainFlanks(spline, Math.max(0, start - 2), end + 2, hw, 62, 6, (side, frac, s) => frac * 4.5 + Math.sin(s * 0.03 + side) * frac * 3.8, 22), matFarmGrass));
      [0.18, 0.52, 0.8].forEach((frac, idx) => {
        const s = start + len * frac;
        const side = idx % 2 === 0 ? -1 : 1;
        const barn = factory.createBlueBarnDecorative(1.12);
        spline.place(barn, s, side * 19.5, 1.6); barn.rotateY(side * -0.42); group.add(barn);
        if (idx < 2) {
          const silo = factory.createSilo(0.92);
          spline.place(silo, s + 16, side * 14.0, 1.2); group.add(silo);
        }
      });
      const wm = factory.createWindmill(); spline.place(wm, start + len * 0.36, -18, 1.4); wm.rotateY(0.55); group.add(wm);
      for (let s = start + 22; s < end - 14; s += 28) {
        for (const side of [-1, 1]) {
          const rnd = Math.sin(s * 1.1 + side * 2.2) * 0.5 + 0.5;
          spline.place(dummy, s, side * (hw + 4.8 + rnd * 12), 0.8 + rnd * 1.4);
          dummy.scale.setScalar(1.0 + rnd * 0.55); dummy.updateMatrix();
          neemPlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s + side) });
        }
      }
      for (let s = start + 20; s < end - 16; s += 44) {
        const side = Math.floor(s / 44) % 2 === 0 ? 1 : -1;
        const hay = factory.createHayBale(1.0); spline.place(hay, s, side * (hw + 2.6), 0.25); hay.rotateY(0.5); group.add(hay);
        const pk = factory.createPumpkin(1.1); spline.place(pk, s + 8, -side * (hw + 2.2), 0.25); group.add(pk);
      }
      addHay(start + 55, -2.4); addBottleLine(start + 36, 5, 6.5, 2.2);
      addPumpkin(start + 108, 2.4); addAuto(start + 160, -2.0, 5.2, start + 100, safeEnd);
      addRamp(start + 214, 0, 17.6, 'TRACTOR JUMP!', 3.8, 9.2, 2.15);
      const tractor = factory.createTractor(); spline.place(tractor, start + 230, 0, 0); group.add(tractor);
      obstacles.push({ s: start + 230, x: 0, halfW: 1.25, halfL: 2.2, clearH: 2.85, type: 'tractor', mesh: tractor });
      addBottleArc(start + 230, 0, 24, 4.4, 5);
      if (start + 350 < safeEnd) {
        addHay(start + 306, 2.6); addBottleLine(start + 290, 5, 6.5, -2.4);
        addBarricade(start + 364, -1.8);
      }
      if (start + 490 < safeEnd) {
        addAuto(start + 428, 2.3, 4.6, start + 370, safeEnd);
        addRamp(start + 476, 0, 17.6, 'TRUCK OVER!', 3.8, 9.2, 2.15);
        addTruck(start + 492, 0, '#108a6c', '#d97218', '#f5c84b');
        addBottleArc(start + 492, 0, 24, 4.4, 5);
      }
    }

    if (id === 'coastal') {
      const road = new THREE.Mesh(buildRoadStrip(spline, start, end, hw, 4, 18), matCoastalRoad);
      road.receiveShadow = true; group.add(road);
      // Left: golden sandy beach flank with coconut palms & wooden Goa beach shacks!
      group.add(new THREE.Mesh(buildTerrainFlanks(spline, Math.max(0, start - 2), end + 2, hw, 56, 6, (_s, frac) => frac * 1.4, 24, [-1]), matDesertSand));
      // Right: shimmering turquoise Arabian Sea ocean waves right alongside the highway!
      const oceanGeo = buildRoadStrip(spline, Math.max(0, start - 4), end + 4, 88, 6, 18, -0.55);
      oceanGeo.translate(94, 0, 0); // offset to right flank? Better: build flank strip directly!
      void oceanGeo;
      group.add(new THREE.Mesh(buildTerrainFlanks(spline, Math.max(0, start - 2), end + 2, hw + 0.5, 115, 6, () => -0.52, 16, [1]), water.material));

      for (let s = start + 18; s < end - 12; s += 20) {
        spline.place(dummy, s, -(hw + 4.4 + (Math.sin(s * 0.5) * 0.5 + 0.5) * 6), 0.15);
        dummy.scale.setScalar(0.88 + (Math.cos(s * 0.3) * 0.5 + 0.5) * 0.36); dummy.updateMatrix();
        palmPlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s) });
      }
      for (let s = start + 52; s < end - 24; s += 78) {
        const shack = createBeachShack(matTempleStone, matThatch, matLampGlow);
        spline.place(shack, s, -(hw + 12.2), 0.25); shack.rotateY(Math.PI / 2); group.add(shack);
        festoonList.push(s);
      }
      for (let s = start + 40; s < safeEnd; s += 110) addBottleLine(s, 5, 6.2, s % 220 < 110 ? 2.2 : -2.2);
      addAuto(start + 90, 2.2, 5.2, start + 50, safeEnd);
      addBarricade(start + 170, -2.0); addBottleArc(start + 170, -2.0, 14, 2.0, 3);
      addRamp(start + 250, 0, 15.8, 'SUNSET AIR!'); addAuto(start + 264, 0, 0); addBottleArc(start + 264, 0, 22, 3.6, 5);
      if (start + 420 < safeEnd) {
        addAuto(start + 380, -2.4, 4.8, start + 320, safeEnd);
        addBarricade(start + 465, 2.0);
      }
      if (start + 600 < safeEnd) {
        addRamp(start + 540, 0, 17.6, 'TRUCK OVER!', 3.8, 9.2, 2.15);
        addTruck(start + 556, 0, '#108a6c', '#1868a8', '#ffe152');
        addBottleArc(start + 556, 0, 24, 4.4, 5);
      }
    }

    if (id === 'temple') {
      const road = new THREE.Mesh(buildRoadStrip(spline, start, end, hw, 4, 16), matTempleRoad);
      road.receiveShadow = true; group.add(road);
      group.add(new THREE.Mesh(buildTerrainFlanks(spline, Math.max(0, start - 2), end + 2, hw, 48, 6, (_s, frac) => (frac < 0.1 ? 0.3 : 1.0 + frac * 5.0)), matTempleGround));
      for (let s = start + 42; s < end - 20; s += 68) {
        for (const side of [-1, 1]) {
          const tower = createTempleTower(matTempleStone, matTempleGold, matTempleGlow, 0.92 + ((s % 3) * 0.14));
          spline.place(tower, s + (side > 0 ? 18 : 0), side * (hw + 11.2), 1.4);
          tower.rotateY(side > 0 ? -Math.PI / 2 : Math.PI / 2); group.add(tower);
        }
      }
      for (let s = start + 80; s < end - 30; s += 140) {
        const gate = createTempleGate(matTempleStone, matTempleGold, matMarigold, matTempleGlow, hw * 2 + 1.2, 7.3);
        spline.place(gate, s, 0, 0); group.add(gate);
        festoonList.push(s + 46);
      }
      for (let s = start + 15; s < end - 10; s += 26) {
        for (const side of [-1, 1]) {
          const ped = new THREE.Group();
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.35, 8), matTempleStone); b.position.y = 0.68; ped.add(b);
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), matTempleGlow); fl.position.y = 1.56; ped.add(fl);
          spline.place(ped, s, side * (hw + 0.95), 0.12); group.add(ped);
        }
      }
      addBottleLine(start + 36, 5, 6.5, 2.2);
      addAuto(start + 54, -2.3, 4.4, start + 18, safeEnd);
      addBarricade(start + 108, 2.1);
      addRamp(start + 158, 0, 15.8, 'SUNSET AIR!'); addAuto(start + 172, 0, 0); addBottleArc(start + 172, 0, 22, 3.6, 5);
      addAuto(start + 236, 2.6, 4.8, start + 190, safeEnd); addBottleLine(start + 224, 5, 6.2, -2.4);
      addBarricade(start + 290, -2.2);
      if (start + 410 < safeEnd) {
        addRamp(start + 345, 1.8, 15.2, 'DIVINE AIR!');
        addAuto(start + 402, -2.0, 4.5, start + 360, safeEnd);
        addBarricade(start + 455, 0, 3.6); addBottleArc(start + 455, 0, 14, 2.0, 3);
      }
    }

    if (id === 'monsoon') {
      const road = new THREE.Mesh(buildRoadStrip(spline, start, end, hw, 4, 18), matMonsoonRoad);
      road.receiveShadow = true; group.add(road);
      group.add(new THREE.Mesh(buildTerrainFlanks(spline, Math.max(0, start - 2), end + 2, hw, 58, 6, (side, frac, s) => Math.pow(frac, 1.15) * (24 + Math.sin(s * 0.05 + side) * 10)), matJungleGround));
      for (let s = start + 16; s < end - 12; s += 20) {
        for (const side of [-1, 1]) {
          spline.place(dummy, s, side * (hw + 4.4 + (Math.sin(s * 1.2 + side) * 0.5 + 0.5) * 9), 1.0);
          dummy.scale.setScalar(1.0 + (Math.cos(s * 0.6) * 0.5 + 0.5) * 0.45); dummy.updateMatrix();
          neemPlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s + side) });
        }
      }
      for (let s = start + 16; s < end - 16; s += 22) {
        for (const side of [-1, 1]) {
          const post = factory.createGuidePost(); spline.place(post, s, side * (hw - 0.18), 0.08); group.add(post);
        }
      }
      for (let s = start + 42; s < safeEnd; s += 110) addBottleLine(s, 5, 6.2, s % 220 < 110 ? 0 : 2.3);
      addRock(start + 78, -2.3, 1.1);
      addBarricade(start + 150, 2.1); addBottleArc(start + 150, 2.1, 14, 2.0, 3);
      addWetTunnel(start + 194, 34);
      addPuddle(start + 174, -2.0);
      addRamp(start + 235, 0, 15.8, 'STORM LEAP!'); addBottleLine(start + 255, 5, 6.5, 0, 2.2);
      if (start + 410 < safeEnd) {
        addRock(start + 350, 2.4, 1.15);
        addAuto(start + 430, -2.2, 4.4, start + 370, safeEnd);
      }
      if (start + 560 < safeEnd) {
        addBarricade(start + 520, 0, 3.6);
        addRock(start + 595, -2.4, 1.1);
      }
    }

    if (id === 'mountain') {
      const rStart = start + Math.round(len * 0.4);
      const rEnd = rStart + 66;
      const hasRiver = len > 320;
      if (hasRiver) riverRanges.push({ start: rStart, end: rEnd });
      const road = new THREE.Mesh(buildRoadStrip(spline, start, end, hw, 4, 18, 0, hasRiver ? { start: rStart, end: rEnd, depth: 0.75 } : undefined), matMountainRoad);
      road.receiveShadow = true; group.add(road);
      if (hasRiver) group.add(new THREE.Mesh(buildRoadStrip(spline, rStart - 4, rEnd + 4, hw + 18, 4, 14, -0.18), water.material));
      group.add(new THREE.Mesh(buildTerrainFlanks(spline, Math.max(0, start - 2), end + 2, hw, 62, 6, (side, frac, s) => Math.pow(frac, 1.25) * (36 + Math.sin(s * 0.06 + side * 2) * 14)), matRockCliff));
      for (let s = start + 15; s < end - 10; s += 16) {
        for (const side of [-1, 1]) {
          const rnd = Math.sin(s * 1.41 + side * 2.5) * 0.5 + 0.5;
          spline.place(dummy, s, side * (hw + 4.4 + rnd * 10), 1.4 + rnd * 2.4);
          dummy.scale.setScalar(0.92 + rnd * 0.65); dummy.updateMatrix();
          sprucePlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s + side * 5) });
        }
      }
      for (let s = start + 16; s < end - 12; s += 24) {
        if (hasRiver && s > rStart - 6 && s < rEnd + 6) continue;
        for (const side of [-1, 1]) {
          const post = factory.createGuidePost(); spline.place(post, s, side * (hw - 0.18), 0.08); group.add(post);
        }
      }
      if (hasRiver) {
        for (let s = rStart; s <= rEnd; s += 7) {
          for (const side of [-1, 1]) {
            const rock = factory.createRock(1.1); spline.place(rock, s, side * (hw + 0.8), 0); group.add(rock);
          }
        }
        addRamp(rStart - 8, 0, 15.8, 'RIVER LEAP!');
        addBottleArc(rStart + 14, 0, 24, 3.8, 5);
      }
      addRock(start + 55, -2.4, 1.1); addBottleLine(start + 40, 5, 6.5, 2.4);
      addRock(start + 114, 2.4, 1.15); addBottleLine(start + 98, 4, 6.5, -2.4);
      addBarricade(start + 162, -1.6);
      if (start + 340 < safeEnd) {
        addWetTunnel(start + 250, 34);
        addRock(start + 310, 2.5, 1.1); addBottleLine(start + 295, 5, 6.5, -2.4);
        addRock(start + 375, -2.4, 1.15);
      }
      if (start + 455 < safeEnd) {
        addRamp(start + 435, -1.6, 15.2);
        addRock(start + 478, 2.2, 1.1);
      }
    }

    if (id === 'snow') {
      const road = new THREE.Mesh(buildRoadStrip(spline, start, end, hw, 4, 16), matSnowRoad);
      road.receiveShadow = true; group.add(road);
      group.add(new THREE.Mesh(buildTerrainFlanks(spline, Math.max(0, start - 2), end, hw, 68, 6, (side, frac, s) => Math.pow(frac, 1.2) * (26 + Math.cos(s * 0.05 + side) * 12)), matSnowFlank));
      const barnS = start + Math.round((trackLength - start) * 0.5);
      barnRanges.push({ s: barnS });
      const barnTunnel = factory.createPassThroughBarn();
      spline.place(barnTunnel, barnS, 0, 0); group.add(barnTunnel);
      obstacles.push({ s: barnS, x: -5.25, halfW: 1.0, halfL: 8.6, clearH: 9.0, type: 'wall' });
      obstacles.push({ s: barnS, x: 5.25, halfW: 1.0, halfL: 8.6, clearH: 9.0, type: 'wall' });

      for (let s = start + 15; s < end - 15; s += 16) {
        if (s > barnS - 18 && s < barnS + 18) continue;
        for (const side of [-1, 1]) {
          const rnd = Math.sin(s * 1.41 + side * 2.5) * 0.5 + 0.5;
          spline.place(dummy, s, side * (hw + 4.4 + rnd * 10), 1.4 + rnd * 2.4);
          dummy.scale.setScalar(0.92 + rnd * 0.65); dummy.updateMatrix();
          sprucePlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s + side * 5) });
        }
      }
      for (let s = start + 16; s < trackLength; s += 24) {
        if (s > barnS - 16 && s < barnS + 16) continue;
        for (const side of [-1, 1]) {
          const post = factory.createGuidePost(); spline.place(post, s, side * (hw - 0.18), 0.08); group.add(post);
        }
      }
      addRock(start + 52, -2.4, 1.1); addBottleLine(start + 38, 5, 6.5, 2.4);
      addHay(start + 104, 2.4);
      addRamp(Math.min(barnS - 65, start + 162), 0, 15.2, 'FINAL BOOST!');
      addBottleLine(barnS - 16, 5, 7.0, 0, 0.95);
      if (barnS + 75 < trackLength - 40) addRock(barnS + 75, -2.3, 1.1);
      if (barnS + 125 < trackLength - 40) addHay(barnS + 125, 2.2);
      if (trackLength - 76 > barnS + 40) addBarricade(trackLength - 76, 0, 3.4);
    }

    if (id === 'london') {
      const road = new THREE.Mesh(buildRoadStrip(spline, start, end, hw, 4, 18), matLondonRoad);
      road.receiveShadow = true; group.add(road);
      const matBrickRoof = new THREE.MeshStandardMaterial({ map: textures.delhiFacadeTerracotta, normalMap: textures.delhiFacadeNormal, normalScale: new THREE.Vector2(0.65, 0.65), color: '#8f4d3b', roughness: 0.86 });
      const matSlateTrim = new THREE.MeshStandardMaterial({ color: '#2b323d', roughness: 0.56, metalness: 0.24 });
      const matPot = new THREE.MeshStandardMaterial({ color: '#a84d32', roughness: 0.78 });
      const matClockGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.05, 1.2) });
      const matFrostedGlass = new THREE.MeshPhysicalMaterial({ color: '#bce8ff', emissive: '#226688', emissiveIntensity: 0.35, roughness: 0.14, metalness: 0.18, transparent: true, opacity: 0.76, clearcoat: 1.0, side: THREE.DoubleSide });

      const addGlassWindow = (s: number, x: number) => {
        const wg = new THREE.Group();
        // Dark brick & stone window arch frame standing upright across the rooftop lane
        [-1.9, 1.9].forEach((px) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.4, 0.62), matBrickRoof);
          post.position.set(px, 2.2, 0); post.castShadow = true; wg.add(post);
        });
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 0.72), matSlateTrim);
        lintel.position.set(0, 4.45, 0); wg.add(lintel);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.36, 0.7), matSlateTrim);
        sill.position.set(0, 0.18, 0); wg.add(sill);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(3.45, 3.85, 0.14), matFrostedGlass);
        pane.position.set(0, 2.25, 0); wg.add(pane);
        // Cross window mullions
        const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.85, 0.2), matSlateTrim);
        mullV.position.set(0, 2.25, 0); wg.add(mullV);
        const mullH = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.12, 0.2), matSlateTrim);
        mullH.position.set(0, 2.25, 0); wg.add(mullH);
        spline.place(wg, s, x, 0); group.add(wg);
        obstacles.push({ s, x, halfW: 1.75, halfL: 0.45, clearH: 4.3, type: 'window', hp: 1, maxHp: 1, mesh: wg });
      };

      // Wet slate rooftop parapet curbs & side dropoff brick terraces
      group.add(new THREE.Mesh(buildTerrainFlanks(spline, Math.max(0, start - 2), end + 2, hw, 42, 6, (_s, frac) => (frac < 0.08 ? 0.55 : -1.2 - frac * 9.0)), matSlateTrim));
      for (let s = start + 14; s < end - 12; s += 18) {
        for (const side of [-1, 1]) {
          // Low stone rooftop parapet
          const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 16.5), matSlateTrim);
          spline.place(parapet, s, side * (hw + 0.35), 0.34); group.add(parapet);
          // Brick Victorian chimney stacks with terracotta pots
          if (Math.floor(s / 18) % 2 === 0 || side > 0) {
            const ch = new THREE.Group();
            const stackH = 4.2 + ((s * 3) % 4) * 0.9;
            const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, stackH, 4.4), matBrickRoof);
            body.position.y = stackH * 0.5; body.castShadow = true; body.receiveShadow = true; ch.add(body);
            const cap = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.38, 4.7), matSlateTrim);
            cap.position.y = stackH + 0.18; ch.add(cap);
            [-1.3, 0, 1.3].forEach((pz) => {
              const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.9, 10), matPot);
              pot.position.set(0, stackH + 0.78, pz); ch.add(pot);
            });
            spline.place(ch, s, side * (hw + 3.8), -0.3); group.add(ch);
          }
          // Glowing distant Victorian apartment blocks flanking the rooftops
          if (Math.floor(s / 18) % 2 === 1) {
            const bh = 16 + ((s * 7) % 10);
            const blk = new THREE.Mesh(new THREE.BoxGeometry(11, bh, 14), matBrickRoof);
            spline.place(blk, s, side * (hw + 14.5), bh * 0.32 - 6); group.add(blk);
          }
        }
      }

      // Iconic distant glowing Clocktower skyline landmarks
      const placeClockTower = (sPos: number, xOffset: number, scale: number) => {
        const ct = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(9, 44, 9), matBrickRoof);
        shaft.position.y = 22; ct.add(shaft);
        const dialBand = new THREE.Mesh(new THREE.BoxGeometry(10.2, 8.5, 10.2), matSlateTrim);
        dialBand.position.y = 46; ct.add(dialBand);
        // 4 glowing clock dials
        const dGeo = new THREE.CircleGeometry(3.1, 20);
        [[0, 46, 5.15, 0], [0, 46, -5.15, Math.PI], [5.15, 46, 0, Math.PI / 2], [-5.15, 46, 0, -Math.PI / 2]].forEach(([dx, dy, dz, ry]) => {
          const dial = new THREE.Mesh(dGeo, matClockGlow);
          dial.position.set(dx, dy, dz); dial.rotation.y = ry; ct.add(dial);
        });
        const spire = new THREE.Mesh(new THREE.ConeGeometry(5.6, 20, 4), matSlateTrim);
        spire.position.y = 60.2; spire.rotation.y = Math.PI / 4; ct.add(spire);
        ct.scale.setScalar(scale);
        spline.place(ct, sPos, xOffset, -4); group.add(ct);
      };
      placeClockTower(start + 175, -24, 1.15);
      placeClockTower(start + 260, 32, 0.92);
      placeClockTower(end - 180, -34, 1.08);
      if (len > 900) placeClockTower(start + Math.round(len * 0.56), 34, 1.0);

      // Wet concrete tunnel pipes & glossy dark puddles + shatterable frosted windows + chevron boost ramps!
      addPuddle(start + 34, -2.4);
      addPuddle(start + 74, 2.2);
      addBottleLine(start + 30, 5, 6.5, 0);
      addRamp(start + 92, 0, 16.0, 'ROOFTOP AIR!');
      addGlassWindow(start + 124, 0);
      addBottleArc(start + 114, 0, 22, 3.4, 5);
      addWetTunnel(start + 210, 36);
      addPuddle(start + 262, -2.0);
      addRamp(start + 305, -2.0, 16.2, 'SHATTER!');
      addGlassWindow(start + 338, -2.0);
      addRock(start + 410, 2.4, 1.05);
      addBottleLine(start + 392, 5, 6.5, -2.2);
      for (let s = start + 480; s < safeEnd - 120; s += 260) {
        addWetTunnel(s + 50, 34);
        addPuddle(s + 104, s % 520 < 260 ? -2.2 : 2.2);
        addRamp(s + 148, 0, 16.4, 'GLASS CRASH!');
        addGlassWindow(s + 182, 0);
        addBottleArc(s + 172, 0, 22, 3.6, 5);
        addBarricade(s + 226, s % 520 < 260 ? 2.4 : -2.4);
      }
      addPuddle(safeEnd - 80, 0);
      addGlassWindow(safeEnd - 44, 0);
    }
    void safeStart;

    // Guaranteed power-up (magnet/shield/2x surge), scooter, Dhaba, Prayer Flags & Coin/Enemy variety!
    const puCycle: Array<'magnet' | 'shield' | 'surge'> = ['magnet', 'surge', 'shield'];
    const puType = puCycle[(segIdx + levelId) % 3];
    const puX = id === 'coastal' ? -3.6 : id === 'monsoon' ? 3.6 : 0;
    if (start + Math.min(115, len * 0.24) < safeEnd - 20) {
      addPowerUp(puType, start + Math.min(115, len * 0.24), puX);
    }
    if (len > 420) {
      const puType2 = puCycle[(segIdx + levelId + 1) % 3];
      addPowerUp(puType2, start + len * 0.64, puX === 0 ? -3.6 : -puX);
    }

    // Gold Coin weaves & bonus Diamonds along 3 clean lanes (-3.6, 0, +3.6)
    for (let cs = start + 34; cs < safeEnd - 30; cs += 160) {
      const laneA = [-3.6, 0, 3.6][Math.floor(cs / 160) % 3];
      const laneB = [-3.6, 0, 3.6][(Math.floor(cs / 160) + 1) % 3];
      addCoinWeave(cs, 5, 5.2, laneA, laneB, 0.88);
    }
    if (len > 300) addDiamond(start + len * 0.5, 0, 1.55);

    // City Buses, Moving Cars, Speed Breakers & Wet Puddles!
    if (id === 'delhi' || id === 'coastal' || id === 'desert' || id === 'farm' || id === 'monsoon') {
      const busS = start + Math.min(275, len * 0.36);
      if (busS < safeEnd - 35) addBus(busS, segIdx % 2 === 0 ? -3.6 : 3.6, 5.2, start + 30, safeEnd);
      const carS = start + Math.min(142, len * 0.21);
      if (carS < safeEnd - 25) addCar(carS, segIdx % 2 === 0 ? 3.6 : -3.6, 10.2, start + 24, safeEnd);
      if (len > 500) addCar(start + len * 0.58, 0, 9.4, start + len * 0.25, safeEnd);
    }
    if (id === 'delhi' || id === 'farm' || id === 'temple' || id === 'monsoon') {
      const sbS = start + Math.min(220, len * 0.32);
      if (sbS < safeEnd - 20) addSpeedBreaker(sbS);
    }
    if (id === 'delhi' || id === 'monsoon' || id === 'coastal' || id === 'mountain') {
      const pudS = start + Math.min(182, len * 0.44);
      if (pudS < safeEnd - 20) addPuddle(pudS, segIdx % 2 === 0 ? -3.6 : 3.6);
      if (id === 'monsoon' && start + 320 < safeEnd - 20) addPuddle(start + 320, 0);
    }

    if (id === 'desert' || id === 'farm' || id === 'coastal' || id === 'temple') {
      addScooter(start + Math.min(165, len * 0.34), 3.6, 7.8, start + 30, safeEnd);
      if (len > 460) addScooter(start + len * 0.72, -3.6, 7.4, start + len * 0.45, safeEnd);
    }

    // Authentic Indian SHARMA DHABA · CHAI roadside stalls!
    if (id === 'delhi' || id === 'farm' || id === 'desert' || id === 'coastal' || id === 'mountain') {
      const dhabaS = id === 'delhi' ? start + 76 : start + Math.min(190, len * 0.42);
      const side = id === 'coastal' ? -1 : segIdx % 2 === 0 ? 1 : -1;
      const dhaba = createChaiDhaba(matBark, matLampGlow);
      spline.place(dhaba, dhabaS, side * (hw + 4.8), 0.16);
      dhaba.rotateY(side > 0 ? -Math.PI / 2 : Math.PI / 2);
      group.add(dhaba);
    }

    // Iconic colorful Himalayan Prayer Flags across mountain & snow passes!
    if (id === 'mountain' || id === 'snow') {
      for (let fs = start + 64; fs < Math.min(safeEnd, end - 36); fs += 130) {
        prayerFlagList.push(fs);
      }
    }

    // 3 Enemy Types: Street Zombies, Armored Riot Bruisers (2 HP), & Aerial Syndicate Drones!
    if (!isEndless || segIdx % 2 === 0) {
      const zS1 = id === 'delhi' ? start + 148 : start + Math.min(205, len * 0.44);
      if (zS1 < safeEnd - 15) addZombie(zS1, id === 'delhi' ? 3.6 : (segIdx % 2 === 0 ? -3.6 : 3.6));
      if (len > 300) {
        const brS = start + len * 0.56;
        if (brS < safeEnd - 15) addBruiser(brS, segIdx % 2 === 0 ? 0 : -3.6);
      }
      if (len > 340) {
        const drS = start + len * 0.68;
        if (drS < safeEnd - 15) addDrone(drS, segIdx % 2 === 0 ? 3.6 : 0);
      }
      if (len > 480) {
        const zS3 = start + len * 0.84;
        if (zS3 < safeEnd - 12) {
          addZombie(zS3, -3.6);
          addBruiser(zS3 + 12, 3.6);
        }
      }
    }
    // Overhead SLIDE ↓ laser gates across every biome (zero boring empty stretches!)
    const gS1 = id === 'delhi' ? start + 94 : start + Math.min(138, len * 0.28);
    if (gS1 < safeEnd - 22) {
      addOverhead(gS1, id === 'coastal' ? -1.4 : segIdx % 2 === 0 ? 0 : 1.4, 5.4);
      addBottleLine(gS1 - 4, 3, 4.0, id === 'coastal' ? -1.4 : segIdx % 2 === 0 ? 0 : 1.4, 0.72);
    }
    if (len > 390) {
      const gS2 = start + len * 0.6;
      if (gS2 < safeEnd - 22) {
        addOverhead(gS2, segIdx % 2 === 0 ? -1.5 : 1.5, 5.4);
        addBottleLine(gS2 - 4, 3, 4.0, segIdx % 2 === 0 ? -1.5 : 1.5, 0.72);
      }
    }
    if (len > 540) {
      const gS3 = start + len * 0.82;
      if (gS3 < safeEnd - 22) addOverhead(gS3, 0, 5.8);
    }
  });

  // === v8: AAA Instanced Highway Markings, Cat's-Eye Reflectors, Kerbs, Guardrails & Speed Chevrons ===
  const dashCount = Math.ceil(trackLength / 10) * 2 + 4;
  const dashGeo = new THREE.PlaneGeometry(0.22, 4.1);
  dashGeo.rotateX(-Math.PI / 2);
  const dashMat = new THREE.MeshBasicMaterial({ color: '#f7fafc', transparent: true, opacity: 0.72, depthWrite: false });
  const dashInst = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
  let di = 0;
  for (let s = 8; s < trackLength - 8; s += 10) {
    for (const lx of [-2.05, 2.05]) {
      if (di >= dashCount) break;
      spline.place(dummy, s, lx, 0.055);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      dashInst.setMatrixAt(di++, dummy.matrix);
    }
  }
  dashInst.count = di; dashInst.instanceMatrix.needsUpdate = true; group.add(dashInst);

  // Dual solid outer highway shoulder lines (dramatic perspective framing!)
  const edgeStep = 6;
  const edgeCount = Math.ceil(trackLength / edgeStep) * 2 + 4;
  const edgeGeo = new THREE.PlaneGeometry(0.24, edgeStep + 0.15);
  edgeGeo.rotateX(-Math.PI / 2);
  const edgeMat = new THREE.MeshBasicMaterial({ color: '#ffe57f', transparent: true, opacity: 0.85, depthWrite: false });
  const edgeInst = new THREE.InstancedMesh(edgeGeo, edgeMat, edgeCount);
  let ei = 0;
  for (let s = 4; s < trackLength - 4; s += edgeStep) {
    for (const side of [-1, 1]) {
      if (ei >= edgeCount) break;
      spline.place(dummy, s, side * (hw - 0.52), 0.058);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      edgeInst.setMatrixAt(ei++, dummy.matrix);
    }
  }
  edgeInst.count = ei; edgeInst.instanceMatrix.needsUpdate = true; group.add(edgeInst);

  // Glowing amber cat's-eye road reflectors along lane dividers & cyan-white edge studs
  const studCount = Math.ceil(trackLength / 10) * 4 + 8;
  const studGeo = new THREE.BoxGeometry(0.18, 0.06, 0.24);
  const studAmberMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.5, 0.22) });
  const studWhiteMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 2.3, 2.6) });
  const studAmber = new THREE.InstancedMesh(studGeo, studAmberMat, studCount);
  const studWhite = new THREE.InstancedMesh(studGeo, studWhiteMat, studCount);
  let sai = 0, swi = 0;
  for (let s = 12; s < trackLength - 10; s += 10) {
    for (const lx of [-2.05, 2.05]) {
      if (sai < studCount) {
        spline.place(dummy, s + 5, lx, 0.06);
        dummy.scale.setScalar(1); dummy.updateMatrix();
        studAmber.setMatrixAt(sai++, dummy.matrix);
      }
    }
    for (const side of [-1, 1]) {
      if (swi < studCount) {
        spline.place(dummy, s, side * (hw - 0.52), 0.062);
        dummy.scale.setScalar(1); dummy.updateMatrix();
        studWhite.setMatrixAt(swi++, dummy.matrix);
      }
    }
  }
  studAmber.count = sai; studAmber.instanceMatrix.needsUpdate = true;
  studWhite.count = swi; studWhite.instanceMatrix.needsUpdate = true;
  group.add(studAmber, studWhite);

  // Continuous speed-sense highway edge kerb blocks + galvanized steel guardrail posts!
  const kerbStep = 4;
  const kerbCount = Math.ceil(trackLength / kerbStep) + 4;
  const kerbGeo = new THREE.BoxGeometry(0.42, 0.22, 3.85);
  const kerbRed = new THREE.InstancedMesh(kerbGeo, new THREE.MeshStandardMaterial({ color: '#d82828', roughness: 0.62, metalness: 0.1 }), kerbCount * 2);
  const kerbWht = new THREE.InstancedMesh(kerbGeo, new THREE.MeshStandardMaterial({ color: '#f2f5f8', roughness: 0.56, metalness: 0.08 }), kerbCount * 2);
  const postGeo = new THREE.BoxGeometry(0.14, 0.88, 0.14);
  const railGeo = new THREE.BoxGeometry(0.12, 0.26, 7.95);
  const railCapGeo = new THREE.BoxGeometry(0.18, 0.12, 0.22);
  const postMat = new THREE.MeshStandardMaterial({ color: '#6f7c8a', roughness: 0.42, metalness: 0.82 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.34, metalness: 0.88 });
  const capMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.55, 0.25) });
  const postInst = new THREE.InstancedMesh(postGeo, postMat, Math.ceil(trackLength / 8) * 2 + 8);
  const railInst = new THREE.InstancedMesh(railGeo, railMat, Math.ceil(trackLength / 8) * 2 + 8);
  const capInst = new THREE.InstancedMesh(railCapGeo, capMat, Math.ceil(trackLength / 8) * 2 + 8);
  let kri = 0, kwi = 0, rpi = 0, rli = 0, rci = 0;
  for (let s = 4; s < trackLength - 4; s += kerbStep) {
    const segId = getSegmentAt(s).id;
    if (segId === 'delhi') continue; // Delhi already has yellow-black urban kerbs!
    const isRed = Math.floor(s / kerbStep) % 2 === 0;
    for (const side of [-1, 1]) {
      spline.place(dummy, s, side * (hw + 0.18), 0.1);
      dummy.scale.setScalar(1); dummy.updateMatrix();
      if (isRed) kerbRed.setMatrixAt(kri++, dummy.matrix);
      else kerbWht.setMatrixAt(kwi++, dummy.matrix);
    }
    if (Math.floor(s) % 8 === 0) {
      for (const side of [-1, 1]) {
        spline.place(dummy, s, side * (hw + 0.62), 0.44);
        dummy.scale.setScalar(1); dummy.updateMatrix();
        postInst.setMatrixAt(rpi++, dummy.matrix);
        spline.place(dummy, s + 4, side * (hw + 0.56), 0.68);
        dummy.scale.setScalar(1); dummy.updateMatrix();
        railInst.setMatrixAt(rli++, dummy.matrix);
        spline.place(dummy, s, side * (hw + 0.5), 0.78);
        dummy.scale.setScalar(1); dummy.updateMatrix();
        capInst.setMatrixAt(rci++, dummy.matrix);
      }
    }
  }
  kerbRed.count = kri; kerbRed.instanceMatrix.needsUpdate = true;
  kerbWht.count = kwi; kerbWht.instanceMatrix.needsUpdate = true;
  postInst.count = rpi; postInst.instanceMatrix.needsUpdate = true;
  railInst.count = rli; railInst.instanceMatrix.needsUpdate = true;
  capInst.count = rci; capInst.instanceMatrix.needsUpdate = true;
  group.add(kerbRed, kerbWht, postInst, railInst, capInst);

  // Painted glowing forward chevron speed-arrows on the road every 120m
  const chC = document.createElement('canvas'); chC.width = 256; chC.height = 256;
  const chCtx = chC.getContext('2d')!;
  chCtx.clearRect(0, 0, 256, 256);
  chCtx.strokeStyle = 'rgba(255, 224, 96, 0.78)';
  chCtx.lineWidth = 22; chCtx.lineCap = 'round'; chCtx.lineJoin = 'round';
  for (const cy of [86, 178]) {
    chCtx.beginPath(); chCtx.moveTo(42, cy + 48); chCtx.lineTo(128, cy - 32); chCtx.lineTo(214, cy + 48); chCtx.stroke();
  }
  const chTex = new THREE.CanvasTexture(chC); chTex.colorSpace = THREE.SRGBColorSpace;
  const chGeo = new THREE.PlaneGeometry(3.2, 4.6); chGeo.rotateX(-Math.PI / 2);
  const chMat = new THREE.MeshBasicMaterial({ map: chTex, transparent: true, opacity: 0.75, depthWrite: false });
  const chCount = Math.ceil(trackLength / 110) + 4;
  const chInst = new THREE.InstancedMesh(chGeo, chMat, chCount);
  let chi = 0;
  for (let s = 46; s < trackLength - 40; s += 110) {
    if (chi >= chCount) break;
    spline.place(dummy, s, 0, 0.064);
    dummy.scale.setScalar(1); dummy.updateMatrix();
    chInst.setMatrixAt(chi++, dummy.matrix);
  }
  chInst.count = chi; chInst.instanceMatrix.needsUpdate = true; group.add(chInst);

  // Authentic NH-44 Yellow-and-White Kilometer Milestone Stones every 500m (+ opening 0 KM!)
  const startLabel = level.biomes[0] === 'desert' ? 'THAR' : level.biomes[0] === 'coastal' ? 'GOA' : level.biomes[0] === 'mountain' ? 'PEAK' : 'DELHI';
  const startMs = createMilestoneStone(startLabel, '0 KM');
  startMs.scale.setScalar(1.22);
  spline.place(startMs, 52, hw + 0.25, 0.22);
  startMs.rotateY(-0.12);
  group.add(startMs);
  for (let ms = 500; ms < trackLength - 40; ms += 500) {
    const km = (ms / 1000).toFixed(ms % 1000 === 0 ? 0 : 1);
    const segLabel = getSegmentAt(ms).id === 'snow' ? 'PASS' : getSegmentAt(ms).id === 'coastal' ? 'GOA' : getSegmentAt(ms).id === 'desert' ? 'THAR' : 'HIM';
    const stone = createMilestoneStone(segLabel, `${km} KM`);
    stone.scale.setScalar(1.2);
    spline.place(stone, ms, hw + 0.45, 0.22);
    stone.rotateY(-0.14);
    group.add(stone);
  }

  // Final instanced foliage, warning cones & atmospheric props (super low GPU draw calls!)
  if (conePlacements.length > 0) group.add(buildInstancedCones(conePlacements));
  if (neemPlacements.length > 0) group.add(buildInstancedNeemForest(neemPlacements, matBark, matNeemLeaf));
  if (palmPlacements.length > 0) group.add(buildInstancedPalmForest(palmPlacements, matBark, matPalmFrond));
  if (sprucePlacements.length > 0) group.add(factory.buildInstancedSpruceForest(sprucePlacements));
  if (levelId !== 8) {
    group.add(buildDistantPeaks(spline, totalLength, (s) => getSegmentAt(s).id, matPeakRock, matPeakSnow));
  }
  group.add(buildFestoonLights(spline, festoonList, hw, matLampGlow, matDark));
  if (prayerFlagList.length > 0) group.add(buildPrayerFlags(spline, prayerFlagList, hw, matDark));

  const ambientFxObj = createAmbientPetals(160);
  group.add(ambientFxObj.points);

  // Checkpoints at every biome boundary + Summit Finish / Endless Lap Arch
  const cpColors = ['#52c41a', '#ff9922', '#9c6ade', '#55b4ff', '#f5c84b', '#1eb96d', '#e8682c'];
  const checkpoints: JourneyCheckpoint[] = segments.slice(1).map((seg, idx) => {
    const arch = factory.createArch(false, cpColors[idx % cpColors.length], 6.4, hw * 2 + 0.6, true);
    spline.place(arch.group, seg.start, 0, 0); group.add(arch.group);
    return { id: idx + 1, s: seg.start, biome: seg.id, reached: false, bannerMat: arch.bannerMat, flagMat: arch.flagMat };
  });
  const finishArch = factory.createArch(!isEndless, isEndless ? '#f5b81e' : '#c42b2b', 6.9, hw * 2 + 0.8, false);
  spline.place(finishArch.group, isEndless ? 0 : trackLength, 0, 0); group.add(finishArch.group);

  // Story Mode: Meera waving safely at Rescue Arch + South-Cinema Villain Boss SUV!
  let boss: JourneyBoss | undefined;
  let meeraMesh: THREE.Group | undefined;
  if (!isEndless) {
    meeraMesh = createMeera();
    spline.place(meeraMesh, Math.max(0, trackLength - 3), -2.4, 0.02);
    group.add(meeraMesh);

    const lastSeg = segments[segments.length - 1];
    const bossStart = Math.max(lastSeg.start + 30, trackLength - 460);
    const bossRig = createBossSUV(level.bossAccent || '#e62a2a');
    bossRig.mesh.visible = false;
    group.add(bossRig.mesh);
    boss = {
      name: level.bossName || 'DON BHAIRAVA',
      mesh: bossRig.mesh,
      beaconMat: bossRig.beaconMat,
      startS: bossStart,
      endS: trackLength - 18,
      x: 0,
      targetX: 0,
      hp: 100,
      maxHp: 100,
      active: false,
      defeated: false,
      hitFlash: 0,
      taunt66: false,
      taunt33: false,
      weakSpotActive: false,
      weakSpotTimer: 0,
      weakSpotCooldown: 4.5,
      bombCooldown: 2.2
    };
  }

  const distS = (a: number, b: number): number => {
    const d = Math.abs(a - b);
    return isEndless ? Math.min(d, trackLength - d) : d;
  };

  return {
    level, isEndless, trackLength, totalLength, segments, spline, group, factory, water,
    ambientFx: ambientFxObj.points, ramps, obstacles, bottles, powerups, checkpoints, boss, riverRanges, barnRanges,
    getSegmentAt, getBlendedAtmosphere, spawnBossBomb, clearBossBombs,
    update(time: number, dt: number, playerPos?: THREE.Vector3, playerFwd?: THREE.Vector3, playerS = 0) {
      factory.updateAnimations(time, dt);
      water.update(time);
      for (let i = 0; i < bottles.length; i++) {
        const b = bottles[i];
        if (b.collected || distS(b.s, playerS) > 165) continue;
        b.mesh.rotation.y = time * (b.kind === 'coin' ? 3.2 : 2.1) + b.phase;
        b.mesh.position.x = b.basePos.x;
        b.mesh.position.z = b.basePos.z;
        b.mesh.position.y = b.basePos.y + Math.sin(time * 3.4 + b.phase) * 0.14;
      }
      for (let i = 0; i < powerups.length; i++) {
        const pu = powerups[i];
        if (pu.collected || distS(pu.s, playerS) > 165) continue;
        pu.mesh.rotation.y = time * 2.4 + pu.phase;
        pu.mesh.position.y = pu.basePos.y + Math.sin(time * 3.8 + pu.phase) * 0.18;
      }
      for (let i = 0; i < bombPool.length; i++) {
        const bp = bombPool[i];
        if (bp.obs.smashed || !bp.obs.mesh?.visible) continue;
        const p = 0.85 + Math.sin(time * 14 + i) * 0.25;
        bp.ring.scale.setScalar(p);
        bp.capMat.color.setRGB(3.6, Math.sin(time * 18 + i) > 0 ? 1.8 : 0.3, 0.2);
      }
      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        if (!obs.mesh || obs.smashed) continue;
        if (distS(obs.s, playerS) > 175) continue;
        if (obs.type === 'zombie' || obs.type === 'bruiser') {
          const hasDodge = obs.targetX !== undefined && Math.abs(obs.targetX - obs.x) > 0.02;
          if (hasDodge && obs.targetX !== undefined) {
            obs.x = THREE.MathUtils.lerp(obs.x, obs.targetX, 1 - Math.exp(-6.5 * dt));
          }
          spline.place(obs.mesh, obs.s, obs.x, 0);
          obs.mesh.rotateZ(Math.sin(time * (obs.type === 'bruiser' ? 4.0 : 5.2) + i * 1.3) * 0.12);
          continue;
        }
        if (obs.type === 'drone') {
          const sweep = Math.sin(time * 1.6 + i) * 0.65;
          spline.place(obs.mesh, obs.s, obs.x + sweep, Math.sin(time * 4.4 + i) * 0.18);
          obs.mesh.rotateY(time * 0.8);
          continue;
        }
        if (obs.type !== 'auto' && obs.type !== 'truck' && obs.type !== 'scooter' && obs.type !== 'bus' && obs.type !== 'car') continue;
        const spd = obs.moveSpeed ?? 0;
        const ahead = obs.s - playerS;
        // Express Auto blinks and subtly shifts 1 lane when approaching!
        if (obs.type === 'auto' && spd > 0 && !obs.laneSwitchDone && ahead > 18 && ahead < 44 && i % 3 === 0) {
          obs.laneSwitchDone = true;
          const dir = obs.x > 0 ? -1 : 1;
          obs.targetX = Math.max(-3.6, Math.min(3.6, obs.x + dir * 3.6));
          obs.blinkerTimer = 1.1;
        }
        if (obs.blinkerTimer && obs.blinkerTimer > 0) {
          obs.blinkerTimer = Math.max(0, obs.blinkerTimer - dt);
        }
        const hasDodge = obs.targetX !== undefined && Math.abs(obs.targetX - obs.x) > 0.02;
        if (spd > 0 && obs.minS !== undefined && obs.maxS !== undefined) {
          obs.s += spd * dt;
          if (obs.s > obs.maxS) {
            obs.s = obs.minS;
            obs.laneSwitchDone = false;
          }
        }
        if (hasDodge && obs.targetX !== undefined) {
          const prevX = obs.x;
          obs.x = THREE.MathUtils.lerp(obs.x, obs.targetX, 1 - Math.exp(-5.2 * dt));
          obs.dodgeTilt = THREE.MathUtils.lerp(obs.dodgeTilt ?? 0, (prevX - obs.x) * 1.2, 1 - Math.exp(-10 * dt));
        } else if (obs.dodgeTilt) {
          obs.dodgeTilt *= Math.exp(-8 * dt);
        }
        if (spd > 0 || hasDodge || Math.abs(obs.dodgeTilt ?? 0) > 0.01) {
          const bounce = Math.sin(time * 16 + i) * (spd > 0 ? 0.026 : 0.0);
          spline.place(obs.mesh, obs.s, obs.x, bounce);
          obs.mesh.rotateZ(obs.dodgeTilt ?? 0);
        }
      }
      if (meeraMesh && distS(trackLength, playerS) < 220) {
        meeraMesh.rotation.y = Math.sin(time * 2.5) * 0.25;
      }
      if (boss && !boss.defeated && boss.active) {
        boss.mesh.visible = true;
        const bossS = Math.min(boss.endS, playerS + 23 + Math.sin(time * 1.8) * 3.5);
        boss.targetX = Math.sin(time * 0.95) * 3.2;
        boss.x = THREE.MathUtils.lerp(boss.x, boss.targetX, 1 - Math.exp(-2.8 * dt));
        spline.place(boss.mesh, bossS, boss.x, Math.sin(time * 12) * 0.04);
        if (boss.hitFlash > 0) {
          boss.hitFlash = Math.max(0, boss.hitFlash - dt * 3.8);
          boss.beaconMat.color.setRGB(3.5 + boss.hitFlash * 2, 2.6 * boss.hitFlash, 0.3 + boss.hitFlash * 2);
        } else if (boss.weakSpotActive) {
          const pulse = Math.sin(time * 20) > 0;
          boss.beaconMat.color.setRGB(pulse ? 3.8 : 0.6, pulse ? 2.8 : 3.4, pulse ? 0.4 : 3.8);
        } else {
          const siren = Math.sin(time * 14) > 0;
          boss.beaconMat.color.setRGB(siren ? 3.5 : 0.4, siren ? 0.25 : 0.5, siren ? 0.2 : 3.2);
        }
      } else if (boss && boss.defeated) {
        boss.mesh.visible = false;
      }
      if (playerPos && playerFwd) {
        const atm = getBlendedAtmosphere(playerS);
        ambientFxObj.points.visible = atm.petals > 0.1;
        if (ambientFxObj.points.visible) {
          ambientFxObj.points.position.copy(playerPos).addScaledVector(playerFwd, 12);
          ambientFxObj.uniforms.uTime.value = time;
        }
      }
    },
    honkNear(playerS: number, playerX: number): boolean {
      let anyDodged = false;
      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        if (obs.type !== 'auto' && obs.type !== 'truck' && obs.type !== 'bus' && obs.type !== 'car' && obs.type !== 'scooter' && obs.type !== 'zombie') continue;
        const ahead = obs.s - playerS;
        if (ahead > -2 && ahead < 58 && Math.abs(obs.x - playerX) < 4.6) {
          const spaceLeft = obs.x + (PLAYER_LIMIT_X - 0.8);
          const spaceRight = (PLAYER_LIMIT_X - 0.8) - obs.x;
          let shiftDir = obs.x >= playerX ? 1 : -1;
          if (Math.abs(obs.x - playerX) < 0.7) shiftDir = spaceRight >= spaceLeft ? 1 : -1;
          else if (shiftDir === 1 && spaceRight < 1.8 && spaceLeft > spaceRight) shiftDir = -1;
          else if (shiftDir === -1 && spaceLeft < 1.8 && spaceRight > spaceLeft) shiftDir = 1;
          obs.targetX = Math.max(-PLAYER_LIMIT_X + 0.8, Math.min(PLAYER_LIMIT_X - 0.8, obs.x + shiftDir * 3.0));
          anyDodged = true;
        }
      }
      return anyDodged;
    },
    resetCollectibles() {
      for (let i = 0; i < bottles.length; i++) {
        const b = bottles[i];
        b.collected = false; b.mesh.visible = true;
        b.s = b.origS; b.x = b.origX; b.basePos.copy(b.origPos);
        b.mesh.position.copy(b.origPos);
      }
      for (let i = 0; i < powerups.length; i++) {
        powerups[i].collected = false; powerups[i].mesh.visible = true;
      }
      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        obs.clearedGiven = false; obs.nearMissGiven = false;
        if (obs.maxHp) obs.hp = obs.maxHp;
        if (obs.type === 'bomb') {
          obs.smashed = true;
          if (obs.mesh) obs.mesh.visible = false;
          obs.s = -999;
        } else {
          obs.smashed = false;
          if (obs.mesh) obs.mesh.visible = true;
        }
      }
    },
    resetTraffic() {
      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        if (obs.type === 'bomb') {
          obs.smashed = true;
          if (obs.mesh) obs.mesh.visible = false;
          obs.s = -999;
          continue;
        }
        if (obs.baseS !== undefined) obs.s = obs.baseS;
        if (obs.baseX !== undefined) { obs.x = obs.baseX; obs.targetX = obs.baseX; }
        if (obs.maxHp) obs.hp = obs.maxHp;
        obs.laneSwitchDone = false; obs.blinkerTimer = 0;
        obs.dodgeTilt = 0; obs.nearMissGiven = false; obs.smashed = false;
        if (obs.mesh) { obs.mesh.visible = true; spline.place(obs.mesh, obs.s, obs.x, 0); }
      }
      if (boss) {
        boss.hp = boss.maxHp; boss.active = false; boss.defeated = false; boss.hitFlash = 0;
        boss.taunt66 = false; boss.taunt33 = false; boss.x = 0; boss.targetX = 0;
        boss.weakSpotActive = false; boss.weakSpotTimer = 0; boss.weakSpotCooldown = 4.5; boss.bombCooldown = 2.2;
        boss.mesh.visible = false;
      }
    },
    resetRampsFrom(sMin: number) {
      for (let i = 0; i < ramps.length; i++) if (ramps[i].s >= sMin) ramps[i].triggered = false;
    },
    dispose() {
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      group.parent?.remove(group);
    }
  };
}
