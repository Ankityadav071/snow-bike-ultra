import * as THREE from 'three';
import type { PBRTextureSet } from '../engine/Textures';
import { createSnowMaterial } from '../engine/SnowMaterial';
import { createWaterMaterial, type WaterSystem } from '../engine/WaterMaterial';
import { TrackSpline } from '../track/TrackSpline';
import { AssetsFactory } from '../entities/AssetsFactory';

export type BiomeId = 'delhi' | 'farm' | 'temple' | 'mountain' | 'snow';

export interface BiomeSpec {
  id: BiomeId;
  label: string;
  timeLabel: string;
  start: number;
  end: number;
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
}

export const TRACK_LENGTH = 2600;
export const RUNOUT_LENGTH = 110;
export const TOTAL_LENGTH = TRACK_LENGTH + RUNOUT_LENGTH;
export const TRACK_HALF_WIDTH = 7.6;
export const PLAYER_LIMIT_X = 6.2;

export const BIOMES: BiomeSpec[] = [
  {
    id: 'delhi',
    label: 'DELHI',
    timeLabel: 'MORNING',
    start: 0,
    end: 520,
    fogColor: '#c3d9ee',
    fogDensity: 0.0019,
    sunColor: '#ffe8bf',
    sunIntensity: 2.55,
    hemiSky: '#9ec8f2',
    hemiGround: '#6e6456',
    hemiIntensity: 0.88,
    exposure: 1.02,
    headlight: 0.0,
    snowfall: 0.0
  },
  {
    id: 'farm',
    label: 'FARMS',
    timeLabel: 'DAY',
    start: 520,
    end: 1060,
    fogColor: '#b7d4ec',
    fogDensity: 0.0019,
    sunColor: '#fff5dc',
    sunIntensity: 2.65,
    hemiSky: '#98c8f2',
    hemiGround: '#5f7d3a',
    hemiIntensity: 0.92,
    exposure: 1.04,
    headlight: 0.0,
    snowfall: 0.0
  },
  {
    id: 'temple',
    label: 'TEMPLES',
    timeLabel: 'SUNSET',
    start: 1060,
    end: 1580,
    fogColor: '#d18452',
    fogDensity: 0.0023,
    sunColor: '#ffaa64',
    sunIntensity: 2.35,
    hemiSky: '#e89862',
    hemiGround: '#5b3c28',
    hemiIntensity: 0.72,
    exposure: 1.02,
    headlight: 0.36,
    snowfall: 0.0
  },
  {
    id: 'mountain',
    label: 'MOUNTAINS',
    timeLabel: 'DUSK',
    start: 1580,
    end: 2100,
    fogColor: '#2c2c52',
    fogDensity: 0.0026,
    sunColor: '#c2a6dc',
    sunIntensity: 1.38,
    hemiSky: '#4e5b96',
    hemiGround: '#242a40',
    hemiIntensity: 0.58,
    exposure: 1.12,
    headlight: 0.78,
    snowfall: 0.14
  },
  {
    id: 'snow',
    label: 'SNOW PASS',
    timeLabel: 'NIGHT',
    start: 2100,
    end: TOTAL_LENGTH + 50,
    fogColor: '#122238',
    fogDensity: 0.0025,
    sunColor: '#a6c6f2',
    sunIntensity: 1.1,
    hemiSky: '#284266',
    hemiGround: '#192a40',
    hemiIntensity: 0.56,
    exposure: 1.16,
    headlight: 1.0,
    snowfall: 1.0
  }
];

export const CHECKPOINT_S = [520, 1060, 1580, 2100];
export const RIVER_RANGE = { start: 1790, end: 1858 };
export const BARN_PASS_S = 2345;

export interface JourneyRamp {
  s: number;
  x: number;
  width: number;
  length: number;
  height: number;
  launchVy: number;
  boostSpeed: number;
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
  type: 'auto' | 'truck' | 'barricade' | 'tractor' | 'hay' | 'pumpkin' | 'rock' | 'wall';
  clearedGiven?: boolean;
  nearMissGiven?: boolean;
  smashed?: boolean;
  mesh?: THREE.Object3D;
  // Living traffic fields (moving autos & cruising highway trucks)
  baseS?: number;
  baseX?: number;
  moveSpeed?: number;
  targetX?: number;
  minS?: number;
  maxS?: number;
  dodgeTimer?: number;
}

export interface JourneyBottle {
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
  spline: TrackSpline;
  group: THREE.Group;
  factory: AssetsFactory;
  water: WaterSystem;
  ambientFx: THREE.Points;
  ramps: JourneyRamp[];
  obstacles: JourneyObstacle[];
  bottles: JourneyBottle[];
  checkpoints: JourneyCheckpoint[];
  update(time: number, dt: number, playerPos?: THREE.Vector3, playerFwd?: THREE.Vector3, playerS?: number): void;
  honkNear(playerS: number, playerX: number): boolean;
  resetCollectibles(): void;
  resetTraffic(): void;
  resetRampsFrom(s: number): void;
}

export function getBiomeIndexAt(s: number): number {
  for (let i = 0; i < BIOMES.length; i++) {
    if (s < BIOMES[i].end) return i;
  }
  return BIOMES.length - 1;
}

export function getBlendedLighting(s: number): {
  biome: BiomeSpec;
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
} {
  const idx = getBiomeIndexAt(s);
  const cur = BIOMES[idx];
  const blendWindow = 90;
  let next = cur;
  let t = 0;

  if (idx < BIOMES.length - 1 && s > cur.end - blendWindow) {
    next = BIOMES[idx + 1];
    t = THREE.MathUtils.smoothstep(s, cur.end - blendWindow, cur.end);
  }

  const cA = new THREE.Color(cur.fogColor);
  const cB = new THREE.Color(next.fogColor);
  const sA = new THREE.Color(cur.sunColor);
  const sB = new THREE.Color(next.sunColor);
  const hsA = new THREE.Color(cur.hemiSky);
  const hsB = new THREE.Color(next.hemiSky);
  const hgA = new THREE.Color(cur.hemiGround);
  const hgB = new THREE.Color(next.hemiGround);

  return {
    biome: cur,
    fogColor: cA.lerp(cB, t),
    fogDensity: THREE.MathUtils.lerp(cur.fogDensity, next.fogDensity, t),
    sunColor: sA.lerp(sB, t),
    sunIntensity: THREE.MathUtils.lerp(cur.sunIntensity, next.sunIntensity, t),
    hemiSky: hsA.lerp(hsB, t),
    hemiGround: hgA.lerp(hgB, t),
    hemiIntensity: THREE.MathUtils.lerp(cur.hemiIntensity, next.hemiIntensity, t),
    exposure: THREE.MathUtils.lerp(cur.exposure, next.exposure, t),
    headlight: THREE.MathUtils.lerp(cur.headlight, next.headlight, t),
    snowfall: THREE.MathUtils.lerp(cur.snowfall, next.snowfall, t)
  };
}

function buildSplineControlPoints(): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const steps = 38;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const z = -u * TOTAL_LENGTH;
    // Gentle scenic highway sweeps + thrilling downhill/mountain climb undulations
    let x = Math.sin(u * Math.PI * 5.2) * 38 + Math.sin(u * Math.PI * 2.1) * 24;
    if (u < 0.04) x *= u / 0.04; // straight crisp launch line
    // Smooth downhill Delhi → valley Farm → gentle rise Temple → mountain canyon → alpine snow slope
    let y = 0;
    if (u < 0.22) y = -u * 35;
    else if (u < 0.45) y = -7.7 + Math.sin((u - 0.22) * 14) * 2.8;
    else if (u < 0.68) y = -8 + (u - 0.45) * 78 + Math.sin(u * 26) * 2.5;
    else y = 10 + (1 - u) * 32 - (u - 0.68) * 140;
    pts.push(new THREE.Vector3(x, y, z));
  }
  return pts;
}

/**
 * Builds a spline-aligned road strip between s0 and s1 with crisp world-scaled UVs.
 */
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
      const m = (s - dipRange.start) / (dipRange.end - dipRange.start);
      dip = Math.sin(m * Math.PI) * dipRange.depth;
    }
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      const x = (u - 0.5) * 2 * halfWidth;
      const p = f.pos
        .clone()
        .addScaledVector(f.right, x)
        .addScaledVector(f.up, yOffset - dip);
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

/**
 * Builds flanking terrain skirts (sidewalks, green farms, temple terraces,
 * soaring mountain cliffs, or snowy alpine ridges) on both sides of the road.
 */
function buildTerrainFlanks(
  spline: TrackSpline,
  s0: number,
  s1: number,
  innerHalfW: number,
  outerW: number,
  stepMeters: number,
  riseFn: (side: number, frac: number, s: number) => number,
  uvMeters = 28
): THREE.BufferGeometry {
  const segs = Math.max(2, Math.ceil((s1 - s0) / stepMeters));
  const rings = 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (const side of [-1, 1]) {
    const baseVertex = positions.length / 3;
    for (let i = 0; i <= segs; i++) {
      const s = s0 + ((s1 - s0) * i) / segs;
      const f = spline.getFrame(s);
      for (let j = 0; j <= rings; j++) {
        const frac = j / rings;
        const dist = innerHalfW + frac * outerW;
        const y = riseFn(side, frac, s);
        const p = f.pos
          .clone()
          .addScaledVector(f.right, side * dist)
          .addScaledVector(f.up, y);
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

/**
 * Builds a sleek, sculpted emerald-green glass bottle (`🍾`) collectible using LatheGeometry,
 * gold foil cap, warm cream label band, and glossy physical clearcoat!
 */
function createBottleGeometryRefs() {
  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.22, 0.08),
    new THREE.Vector2(0.22, 0.56),
    new THREE.Vector2(0.18, 0.72),
    new THREE.Vector2(0.095, 0.88),
    new THREE.Vector2(0.082, 1.12),
    new THREE.Vector2(0.098, 1.16),
    new THREE.Vector2(0.096, 1.24),
    new THREE.Vector2(0.0, 1.26)
  ];
  const glassGeo = new THREE.LatheGeometry(profile, 14);
  glassGeo.translate(0, -0.58, 0);

  const labelGeo = new THREE.CylinderGeometry(0.228, 0.228, 0.26, 14, 1, true);
  labelGeo.translate(0, -0.26, 0);

  const foilGeo = new THREE.CylinderGeometry(0.098, 0.105, 0.24, 12);
  foilGeo.translate(0, 0.52, 0);

  const neckRingGeo = new THREE.TorusGeometry(0.105, 0.018, 6, 14);
  neckRingGeo.rotateX(Math.PI / 2);
  neckRingGeo.translate(0, 0.36, 0);

  const matGlass = new THREE.MeshPhysicalMaterial({
    color: '#0c7c3e',
    emissive: '#095228',
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 2.0
  });
  const matLabel = new THREE.MeshStandardMaterial({
    color: '#f5e7be',
    emissive: '#c89b32',
    emissiveIntensity: 0.32,
    roughness: 0.55,
    side: THREE.DoubleSide
  });
  const matFoil = new THREE.MeshStandardMaterial({
    color: '#f2c138',
    emissive: '#e09a18',
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.9,
    envMapIntensity: 1.8
  });

  // Soft radial-gradient golden-emerald floor glow so bottles gleam cleanly without stiff hoops
  const gCanvas = document.createElement('canvas');
  gCanvas.width = 64;
  gCanvas.height = 64;
  const gCtx = gCanvas.getContext('2d')!;
  const rg = gCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  rg.addColorStop(0.0, 'rgba(130, 255, 170, 0.72)');
  rg.addColorStop(0.45, 'rgba(245, 212, 92, 0.28)');
  rg.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  gCtx.fillStyle = rg;
  gCtx.fillRect(0, 0, 64, 64);

  const matGlow = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(gCanvas),
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const glowGeo = new THREE.PlaneGeometry(1.15, 1.15);

  return () => {
    const g = new THREE.Group();
    const tilt = new THREE.Group();
    tilt.rotation.z = 0.2;
    const body = new THREE.Mesh(glassGeo, matGlass);
    const label = new THREE.Mesh(labelGeo, matLabel);
    const foil = new THREE.Mesh(foilGeo, matFoil);
    const ring = new THREE.Mesh(neckRingGeo, matFoil);
    tilt.add(body, label, foil, ring);
    g.add(tilt);

    const halo = new THREE.Mesh(glowGeo, matGlow);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.58;
    g.add(halo);
    g.scale.setScalar(1.22);
    return g;
  };
}

/**
 * Authentic sculpted Indian green-and-yellow CNG Auto-Rickshaw!
 */
function createAutoRickshaw(shared: {
  matGreen: THREE.MeshPhysicalMaterial;
  matYellow: THREE.MeshPhysicalMaterial;
  matRubber: THREE.MeshStandardMaterial;
  matRim: THREE.MeshStandardMaterial;
  matDark: THREE.MeshStandardMaterial;
  matGlass: THREE.MeshPhysicalMaterial;
  matHeadlight: THREE.MeshBasicMaterial;
  matTaillight: THREE.MeshBasicMaterial;
  matShadow: THREE.MeshBasicMaterial;
}): THREE.Group {
  const g = new THREE.Group();

  // Ground contact shadow
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.6), shared.matShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.03;
  g.add(sh);

  // Lower forest-green body tub
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 2.15), shared.matGreen);
  tub.position.set(0, 0.62, 0.36);
  tub.castShadow = true;
  tub.receiveShadow = true;
  g.add(tub);

  // Curved yellow waist accent band
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.16, 2.18), shared.matYellow);
  band.position.set(0, 0.94, 0.36);
  g.add(band);

  // Tapered front nose fairing
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 0.88, 12), shared.matGreen);
  nose.scale.set(1.0, 1.0, 0.85);
  nose.position.set(0, 0.72, -0.92);
  nose.rotation.x = 0.16;
  nose.castShadow = true;
  g.add(nose);

  const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.72), shared.matYellow);
  frontFender.position.set(0, 0.44, -1.16);
  g.add(frontFender);

  // Glowing front round headlight (for when viewed from ahead or shadows)
  const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), shared.matHeadlight);
  hl.rotation.x = Math.PI / 2;
  hl.position.set(0, 0.92, -1.32);
  g.add(hl);

  // Dark cabin pillars
  const pillarGeo = new THREE.CylinderGeometry(0.036, 0.04, 0.92, 6);
  [
    [-0.72, 1.38, -0.44],
    [0.72, 1.38, -0.44],
    [-0.74, 1.38, 1.36],
    [0.74, 1.38, 1.36]
  ].forEach(([px, py, pz]) => {
    const p = new THREE.Mesh(pillarGeo, shared.matDark);
    p.position.set(px, py, pz);
    g.add(p);
  });

  // Passenger rear hood + side panels (classic curved auto silhouette facing camera!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.96, 0.14), shared.matGreen);
  backWall.position.set(0, 1.36, 1.38);
  backWall.castShadow = true;
  g.add(backWall);

  // Rear window cutout pane
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.42, 0.17), shared.matGlass);
  rearWin.position.set(0, 1.46, 1.39);
  g.add(rearWin);

  // Bright yellow rounded soft-top canopy roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.84, 0);
  roofShape.quadraticCurveTo(-0.84, 0.28, -0.52, 0.34);
  roofShape.lineTo(0.52, 0.34);
  roofShape.quadraticCurveTo(0.84, 0.28, 0.84, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 2.18,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 3
  });
  roofGeo.translate(0, 0, -1.09);
  const roof = new THREE.Mesh(roofGeo, shared.matYellow);
  roof.position.set(0, 1.72, 0.32);
  roof.castShadow = true;
  g.add(roof);

  // Front windshield glass
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.56, 0.06), shared.matGlass);
  windshield.position.set(0, 1.36, -0.58);
  windshield.rotation.x = -0.22;
  g.add(windshield);

  // Interior black passenger seat & driver head silhouette
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.28, 0.56), shared.matDark);
  seat.position.set(0, 0.82, 0.92);
  g.add(seat);
  const driverTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.28, 6, 10), shared.matDark);
  driverTorso.position.set(0, 1.12, 0.02);
  g.add(driverTorso);
  const driverHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), shared.matDark);
  driverHead.position.set(0, 1.44, 0.02);
  g.add(driverHead);

  // Bright rear steel bumper, twin glowing taillights, and yellow license plate!
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 0.16), shared.matDark);
  bumper.position.set(0, 0.42, 1.48);
  g.add(bumper);
  [-0.58, 0.58].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), shared.matTaillight);
    tl.position.set(tx, 0.78, 1.46);
    g.add(tl);
  });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.06), shared.matYellow);
  plate.position.set(0, 0.62, 1.47);
  g.add(plate);

  // 3 compact rubber wheels with yellow steel rims
  const makeWheel = (r: number) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.2, 16), shared.matRubber);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.22, 12), shared.matRim);
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);
    return wg;
  };
  const fw = makeWheel(0.28);
  fw.position.set(0, 0.28, -1.16);
  g.add(fw);
  [-0.78, 0.78].forEach((wx) => {
    const rw = makeWheel(0.30);
    rw.position.set(wx, 0.30, 0.94);
    g.add(rw);
  });

  // Orient so tail lights face the approaching camera (-Z forward spline!)
  return g;
}

/**
 * Yellow & black Delhi road barricade (jumpable with Swipe Up!)
 */
function createBarricade(
  matYellow: THREE.MeshStandardMaterial,
  matDark: THREE.MeshStandardMaterial,
  matReflect: THREE.MeshBasicMaterial,
  width = 3.2
): THREE.Group {
  const g = new THREE.Group();
  const legGeo = new THREE.BoxGeometry(0.14, 1.08, 0.14);
  [-width / 2 + 0.18, width / 2 - 0.18].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, matDark);
    leg.position.set(lx, 0.54, 0);
    leg.castShadow = true;
    g.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.62), matDark);
    foot.position.set(lx, 0.04, 0);
    g.add(foot);
  });

  // Striped yellow/black upper & lower crossbars
  const bar1 = new THREE.Mesh(new THREE.BoxGeometry(width, 0.26, 0.12), matYellow);
  bar1.position.set(0, 0.88, 0);
  bar1.castShadow = true;
  g.add(bar1);
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, 0.12), matDark);
  bar2.position.set(0, 0.5, 0);
  bar2.castShadow = true;
  g.add(bar2);

  const stripes = Math.floor(width / 0.52);
  for (let i = 0; i < stripes; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.27, 0.13), matDark);
    st.position.set(-width / 2 + 0.34 + i * 0.52, 0.88, 0);
    g.add(st);
  }
  [-width / 2 + 0.22, width / 2 - 0.22].forEach((rx) => {
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), matReflect);
    beacon.position.set(rx, 1.15, 0);
    g.add(beacon);
  });
  return g;
}

/**
 * Stepped sandstone Nagara-style Hindu Temple Shikhara tower with golden kalash dome!
 */
function createTempleTower(
  matStone: THREE.MeshStandardMaterial,
  matGold: THREE.MeshStandardMaterial,
  matGlow: THREE.MeshBasicMaterial,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.2, 9.6), matStone);
  plinth.position.y = 1.1;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const sanctum = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.4, 7.2), matStone);
  sanctum.position.y = 4.9;
  sanctum.castShadow = true;
  sanctum.receiveShadow = true;
  g.add(sanctum);

  // Glowing inner doorway arch facing road
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.1, 0.4), matGlow);
  door.position.set(0, 3.8, 3.55);
  g.add(door);

  // Layered tapering shikhara spire tiers
  const tiers = [
    { y: 8.3, w: 6.4, h: 1.8 },
    { y: 10.0, w: 5.5, h: 1.8 },
    { y: 11.7, w: 4.5, h: 1.8 },
    { y: 13.3, w: 3.5, h: 1.7 },
    { y: 14.8, w: 2.5, h: 1.5 },
    { y: 16.0, w: 1.7, h: 1.2 }
  ];
  tiers.forEach((t) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.w), matStone);
    b.position.y = t.y;
    b.castShadow = true;
    g.add(b);
    const band = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.35, 0.24, t.w + 0.35), matGold);
    band.position.y = t.y - t.h * 0.42;
    g.add(band);
  });

  // Ribbed amalaka disc + gleaming golden kalash spire
  const amalaka = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.32, 8, 16), matGold);
  amalaka.rotation.x = Math.PI / 2;
  amalaka.position.y = 16.8;
  g.add(amalaka);

  const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), matGold);
  kalash.position.y = 17.6;
  g.add(kalash);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.0, 10), matGold);
  spire.position.y = 18.85;
  g.add(spire);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Carved sandstone Temple Torana gate draped with marigold garlands & glowing diyas!
 */
function createTempleGate(
  matStone: THREE.MeshStandardMaterial,
  matGold: THREE.MeshStandardMaterial,
  matMarigold: THREE.MeshStandardMaterial,
  matFlame: THREE.MeshBasicMaterial,
  width = 14.8,
  height = 7.2
): THREE.Group {
  const g = new THREE.Group();
  [-width / 2, width / 2].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), matStone);
    base.position.set(px, 0.6, 0);
    base.castShadow = true;
    g.add(base);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.54, height - 1.2, 10), matStone);
    col.position.set(px, 1.2 + (height - 1.2) / 2, 0);
    col.castShadow = true;
    g.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 1.4), matGold);
    cap.position.set(px, height + 0.15, 0);
    g.add(cap);
    // Glowing brass diya on top of each pillar base ledge
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), matFlame);
    flame.position.set(px + (px > 0 ? -0.95 : 0.95), 1.48, 0.45);
    g.add(flame);
  });

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(width + 2.2, 0.95, 1.25), matStone);
  lintel.position.y = height + 0.72;
  lintel.castShadow = true;
  g.add(lintel);

  const crest = new THREE.Mesh(new THREE.BoxGeometry(width * 0.48, 0.72, 0.85), matGold);
  crest.position.y = height + 1.52;
  g.add(crest);

  const garland = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.8, 2.2), matMarigold);
  garland.position.set(0, height - 0.72, 0.2);
  g.add(garland);

  return g;
}

/**
 * Instanced lush Indian Neem / Banyan avenue trees (only 2 draw calls total!)
 */
function buildInstancedNeemForest(
  placements: { matrix: THREE.Matrix4; seed: number }[],
  matBark: THREE.MeshStandardMaterial,
  matLeaf: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();
  if (placements.length === 0) return group;

  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 4.4, 7);
  trunkGeo.translate(0, 2.2, 0);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, matBark, placements.length);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;

  const cardGeo = new THREE.PlaneGeometry(5.6, 5.2);
  const cardsPerTree = 5;
  const cardInst = new THREE.InstancedMesh(cardGeo, matLeaf, placements.length * cardsPerTree);
  cardInst.castShadow = true;
  cardInst.receiveShadow = true;

  const localMat = new THREE.Matrix4();
  const finalMat = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const quat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();

  let ci = 0;
  placements.forEach((p, idx) => {
    trunkInst.setMatrixAt(idx, p.matrix);
    const offsets = [
      { x: 0, y: 5.5, z: 0, rx: 0, ry: 0, s: 1.05 },
      { x: 0.4, y: 5.7, z: 0.2, rx: 0.15, ry: Math.PI * 0.35, s: 0.96 },
      { x: -0.4, y: 5.4, z: -0.2, rx: -0.14, ry: Math.PI * 0.72, s: 0.92 },
      { x: 0, y: 6.7, z: 0, rx: 1.18, ry: p.seed * 0.4, s: 0.98 },
      { x: 0, y: 5.8, z: 0.1, rx: -0.95, ry: p.seed * 0.7 + 1.1, s: 0.85 }
    ];
    for (let k = 0; k < cardsPerTree; k++) {
      const o = offsets[k];
      euler.set(o.rx, o.ry + (p.seed % 11) * 0.3, 0);
      quat.setFromEuler(euler);
      pos.set(o.x, o.y, o.z);
      scl.setScalar(o.s);
      localMat.compose(pos, quat, scl);
      finalMat.multiplyMatrices(p.matrix, localMat);
      cardInst.setMatrixAt(ci++, finalMat);
    }
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  cardInst.instanceMatrix.needsUpdate = true;
  group.add(trunkInst, cardInst);
  return group;
}

/**
 * Iconic painted Indian highway cargo truck (Tata-style wooden deck, colorful cab,
 * tarpaulin canopy arch, glowing red taillights, yellow marker lamps, 6 rubber wheels).
 */
function createIndianTruck(
  shared: {
    matRubber: THREE.MeshStandardMaterial;
    matDark: THREE.MeshStandardMaterial;
    matGlass: THREE.MeshPhysicalMaterial;
    matHeadlight: THREE.MeshBasicMaterial;
    matTaillight: THREE.MeshBasicMaterial;
    matShadow: THREE.MeshBasicMaterial;
  },
  cabColor = '#e65a18',
  bodyColor = '#1e5b8c',
  accentColor = '#f5c226'
): THREE.Group {
  const g = new THREE.Group();
  const matCab = new THREE.MeshPhysicalMaterial({ color: cabColor, roughness: 0.34, metalness: 0.22, clearcoat: 0.65 });
  const matBody = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.72, metalness: 0.08 });
  const matTrim = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45, metalness: 0.25 });
  const matTarp = new THREE.MeshStandardMaterial({ color: '#294e3b', roughness: 0.88 });
  const matMarker = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 1.9, 0.3) });

  // Ground shadow
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 8.2), shared.matShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.03;
  g.add(sh);

  // Chassis rails
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 7.2), shared.matDark);
  chassis.position.set(0, 0.78, 0.1);
  g.add(chassis);

  // Rear painted cargo box facing approaching camera (+Z)
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.48, 1.85, 4.95), matBody);
  cargo.position.set(0, 1.85, 1.15);
  cargo.castShadow = true;
  cargo.receiveShadow = true;
  g.add(cargo);

  // Bold saffron/yellow traditional painted stripes along rear & sides
  const rearStripe = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.34, 4.98), matTrim);
  rearStripe.position.set(0, 1.48, 1.15);
  g.add(rearStripe);
  const topStripe = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.22, 4.98), matCab);
  topStripe.position.set(0, 2.52, 1.15);
  g.add(topStripe);

  // Rear wooden tailgate panel + bold "HORN OK PLEASE" yellow rectangle bar
  const rearBoard = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.62, 0.12), matTrim);
  rearBoard.position.set(0, 2.02, 3.64);
  g.add(rearBoard);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.24, 0.18), shared.matDark);
  bumper.position.set(0, 0.66, 3.68);
  g.add(bumper);

  // Curved canvas tarpaulin roof arched cleanly lengthwise over the cargo bed
  const tarpShape = new THREE.Shape();
  tarpShape.moveTo(-1.24, 0);
  tarpShape.quadraticCurveTo(-1.24, 0.42, -0.78, 0.52);
  tarpShape.lineTo(0.78, 0.52);
  tarpShape.quadraticCurveTo(1.24, 0.42, 1.24, 0);
  tarpShape.closePath();
  const tarpGeo = new THREE.ExtrudeGeometry(tarpShape, {
    depth: 4.88,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2
  });
  tarpGeo.translate(0, 0, -2.44);
  const tarp = new THREE.Mesh(tarpGeo, matTarp);
  tarp.position.set(0, 2.74, 1.15);
  tarp.castShadow = true;
  g.add(tarp);

  // Front painted cab (-Z)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.34, 2.05, 1.95), matCab);
  cab.position.set(0, 1.88, -2.36);
  cab.castShadow = true;
  g.add(cab);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.42, 0.85), matTrim);
  crown.position.set(0, 3.04, -2.02);
  g.add(crown);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.82, 0.08), shared.matGlass);
  windshield.position.set(0, 2.25, -3.35);
  g.add(windshield);

  // Glowing HDR taillights & upper marker bulbs
  [-0.95, 0.95].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), shared.matTaillight);
    tl.position.set(tx, 0.96, 3.66);
    g.add(tl);
    const mk = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), matMarker);
    mk.position.set(tx * 1.15, 2.72, 3.64);
    g.add(mk);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.08), shared.matHeadlight);
    hl.position.set(tx * 0.82, 1.15, -3.36);
    g.add(hl);
  });

  // 6 heavy lugged truck wheels
  const wGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 16);
  wGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const wheelZ = [-2.35, 0.92, 2.26];
  for (const wz of wheelZ) {
    for (const wx of [-1.14, 1.14]) {
      const tire = new THREE.Mesh(wGeo, shared.matRubber);
      tire.position.set(wx, 0.46, wz);
      tire.castShadow = true;
      g.add(tire);
      const rim = new THREE.Mesh(rimGeo, matTrim);
      rim.position.set(wx, 0.46, wz);
      g.add(rim);
    }
  }
  return g;
}

/**
 * Towering sculpted snow-capped Himalayan peaks framing the horizon across the journey!
 */
function buildDistantPeaks(spline: TrackSpline): THREE.Group {
  const g = new THREE.Group();
  const matRock = new THREE.MeshStandardMaterial({ color: '#47536a', roughness: 0.96, metalness: 0.02 });
  const matSnow = new THREE.MeshStandardMaterial({ color: '#dce8f6', roughness: 0.86, metalness: 0.04 });

  const peakCount = 26;
  for (let i = 0; i < peakCount; i++) {
    const s = 480 + i * 92;
    const f = spline.getFrame(Math.min(TOTAL_LENGTH - 20, s));
    const side = i % 2 === 0 ? -1 : 1;
    const dist = 128 + (i % 4) * 34;
    const h = 72 + ((i * 37) % 68);
    const r = 56 + ((i * 23) % 34);
    const peak = new THREE.Group();
    const base = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), matRock);
    base.position.y = h * 0.45;
    peak.add(base);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.44, h * 0.44, 7), matSnow);
    cap.position.y = h * 0.72;
    peak.add(cap);
    peak.position.copy(f.pos).addScaledVector(f.right, side * dist).addScaledVector(f.up, -14);
    peak.rotation.y = i * 0.9;
    g.add(peak);
  }
  // Grand summit backdrop directly past the finish line
  const endF = spline.getFrame(TOTAL_LENGTH - 5);
  [-110, 0, 115].forEach((ox, idx) => {
    const h = idx === 1 ? 145 : 112;
    const r = idx === 1 ? 105 : 88;
    const peak = new THREE.Group();
    const base = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), matRock);
    base.position.y = h * 0.42;
    peak.add(base);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.48, h * 0.48, 8), matSnow);
    cap.position.y = h * 0.7;
    peak.add(cap);
    peak.position.copy(endF.pos).addScaledVector(endF.fwd, 195).addScaledVector(endF.right, ox).addScaledVector(endF.up, -18);
    g.add(peak);
  });
  return g;
}

/**
 * Overhead festive warm glowing string lights (festoon bulbs) strung across Delhi & Temple ghats!
 */
function buildFestoonLights(spline: TrackSpline, sList: number[], halfW: number, matBulb: THREE.MeshBasicMaterial, matCable: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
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
    spline.place(wire, s, 0, 0);
    g.add(wire);
  }
  bulbInst.count = bi;
  bulbInst.instanceMatrix.needsUpdate = true;
  g.add(bulbInst);
  return g;
}

/**
 * GPU-animated floating golden temple petals / twilight fireflies!
 */
function createAmbientPetals(count = 160): { points: THREE.Points; uniforms: { uTime: { value: number } } } {
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 38;
    pos[i * 3 + 1] = Math.random() * 14;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 48;
    seed[i] = Math.random() * 100;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      varying float vAlpha;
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
        vec2 d = gl_PointCoord - 0.5;
        float r = dot(d, d);
        if (r > 0.25) discard;
        float soft = pow(1.0 - r * 4.0, 1.8);
        gl_FragColor = vec4(1.0, 0.72, 0.24, soft * vAlpha);
      }
    `
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;
  return { points, uniforms };
}

export function buildJourneyWorld(
  textures: PBRTextureSet,
  sunDir: THREE.Vector3
): JourneyWorld {
  const group = new THREE.Group();
  const spline = new TrackSpline(buildSplineControlPoints(), TOTAL_LENGTH);
  const factory = new AssetsFactory(textures, sunDir);
  const water = createWaterMaterial(sunDir);

  // Clone road textures with repeat (1,1) so our UV v-coordinates map directly to meters!
  const prepRoadTex = (t: THREE.Texture, isSrgb: boolean) => {
    const c = t.clone();
    c.needsUpdate = true;
    c.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    c.wrapS = THREE.ClampToEdgeWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(1, 1);
    return c;
  };
  const prepSnowTex = (t: THREE.Texture, isSrgb: boolean) => {
    const c = t.clone();
    c.needsUpdate = true;
    c.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(2, 1);
    return c;
  };

  // Road surface materials
  const matDelhiRoad = new THREE.MeshStandardMaterial({
    map: prepRoadTex(textures.delhiAsphaltAlbedo, true),
    normalMap: prepRoadTex(textures.delhiAsphaltNormal, false),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.64,
    metalness: 0.08
  });
  const matFarmRoad = new THREE.MeshStandardMaterial({
    map: prepRoadTex(textures.farmRoadAlbedo, true),
    normalMap: prepRoadTex(textures.farmRoadNormal, false),
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.9,
    metalness: 0.02
  });
  const matTempleRoad = new THREE.MeshStandardMaterial({
    map: prepRoadTex(textures.templeStoneAlbedo, true),
    normalMap: prepRoadTex(textures.templeStoneNormal, false),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.78,
    metalness: 0.05
  });
  const matMountainRoad = new THREE.MeshStandardMaterial({
    map: prepRoadTex(textures.mountainRoadAlbedo, true),
    normalMap: prepRoadTex(textures.mountainRoadNormal, false),
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughness: 0.58,
    metalness: 0.1
  });
  const matSnowRoad = createSnowMaterial({
    albedo: prepSnowTex(textures.snowAlbedo, true),
    normal: prepSnowTex(textures.snowNormal, false),
    rough: prepSnowTex(textures.snowRough, false),
    sunDir,
    tint: '#e8f1fa',
    normalScale: 0.68,
    sparkleStrength: 1.25
  });

  // Build 5 seamless road surface segments along the spline
  const hw = TRACK_HALF_WIDTH;
  const roadSegs: [number, number, THREE.Material, number, { start: number; end: number; depth: number }?][] = [
    [0, 520, matDelhiRoad, 18],
    [520, 1060, matFarmRoad, 18],
    [1060, 1580, matTempleRoad, 16],
    [1580, 2100, matMountainRoad, 18, { start: RIVER_RANGE.start, end: RIVER_RANGE.end, depth: 0.75 }],
    [2100, TOTAL_LENGTH, matSnowRoad, 16]
  ];
  for (const [s0, s1, mat, uvM, dip] of roadSegs) {
    const mesh = new THREE.Mesh(buildRoadStrip(spline, s0, s1, hw, 4, uvM, 0, dip), mat);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Flowing turquoise Himalayan mountain creek across Zone 4!
  const waterGeo = buildRoadStrip(spline, RIVER_RANGE.start - 4, RIVER_RANGE.end + 4, hw + 18, 4, 14, -0.18);
  const waterMesh = new THREE.Mesh(waterGeo, water.material);
  group.add(waterMesh);

  // Flanking biome terrains
  const matSidewalk = new THREE.MeshStandardMaterial({ color: '#9c968d', roughness: 0.88, metalness: 0.04 });
  const matFarmGrass = new THREE.MeshStandardMaterial({ color: '#4d7c2f', roughness: 0.94, metalness: 0.02 });
  const matTempleGround = new THREE.MeshStandardMaterial({ color: '#9a6844', roughness: 0.88, metalness: 0.04 });
  const matRockCliff = new THREE.MeshStandardMaterial({
    map: textures.rockAlbedo,
    normalMap: textures.rockNormal,
    normalScale: new THREE.Vector2(1.4, 1.4),
    color: '#6b6a72',
    roughness: 0.92
  });
  const matSnowFlank = createSnowMaterial({
    albedo: prepSnowTex(textures.snowAlbedo, true),
    normal: prepSnowTex(textures.snowNormal, false),
    rough: prepSnowTex(textures.snowRough, false),
    sunDir,
    tint: '#dfe9f4',
    normalScale: 0.55,
    sparkleStrength: 0.9
  });

  // Delhi concrete sidewalks + urban strip
  group.add(new THREE.Mesh(
    buildTerrainFlanks(spline, 0, 524, hw, 32, 6, (_s, frac) => (frac < 0.06 ? 0.16 : 0.2)),
    matSidewalk
  ));
  // Punjab rolling farmland hills
  group.add(new THREE.Mesh(
    buildTerrainFlanks(spline, 518, 1064, hw, 58, 6, (side, frac, s) => frac * 4.5 + Math.sin(s * 0.03 + side) * frac * 3.8),
    matFarmGrass
  ));
  // Temple sandstone terraces
  group.add(new THREE.Mesh(
    buildTerrainFlanks(spline, 1058, 1584, hw, 48, 6, (_s, frac) => (frac < 0.1 ? 0.3 : 1.0 + frac * 5.0)),
    matTempleGround
  ));
  // Himalayan towering canyon cliffs
  group.add(new THREE.Mesh(
    buildTerrainFlanks(spline, 1578, 2104, hw, 62, 6, (side, frac, s) => Math.pow(frac, 1.25) * (36 + Math.sin(s * 0.06 + side * 2) * 14)),
    matRockCliff
  ));
  // Snowy alpine pass slopes
  group.add(new THREE.Mesh(
    buildTerrainFlanks(spline, 2098, TOTAL_LENGTH, hw, 68, 6, (side, frac, s) => Math.pow(frac, 1.2) * (26 + Math.cos(s * 0.05 + side) * 12)),
    matSnowFlank
  ));

  // Shared materials for Delhi / Farm / Temple / Mountain props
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
  const matBark = new THREE.MeshStandardMaterial({ color: '#4d3927', roughness: 0.94 });

  // Shared auto-rickshaw materials
  const autoMats = {
    matGreen: new THREE.MeshPhysicalMaterial({ color: '#0f7337', roughness: 0.28, metalness: 0.26, clearcoat: 0.78, envMapIntensity: 1.4 }),
    matYellow: new THREE.MeshPhysicalMaterial({ color: '#f2bd1d', roughness: 0.32, metalness: 0.18, clearcoat: 0.7, envMapIntensity: 1.3 }),
    matRubber: new THREE.MeshStandardMaterial({ color: '#17191d', roughness: 0.92 }),
    matRim: new THREE.MeshStandardMaterial({ color: '#ebb61a', roughness: 0.4, metalness: 0.45 }),
    matDark: matDark,
    matGlass: new THREE.MeshPhysicalMaterial({ color: '#264056', roughness: 0.1, metalness: 0.65, clearcoat: 1.0, transparent: true, opacity: 0.76 }),
    matHeadlight: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.5, 1.7) }),
    matTaillight: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 0.32, 0.22) }),
    matShadow: new THREE.MeshBasicMaterial({ color: '#0b0e14', transparent: true, opacity: 0.45, depthWrite: false })
  };

  // --- ZONE 1: DELHI ROADS (0 - 520m) ---
  // Yellow-black kerbs along Delhi avenue (instanced for super low draw calls!)
  const kerbSteps = Math.ceil((516 - 4) / 3);
  const kerbGeo = new THREE.BoxGeometry(0.45, 0.26, 2.95);
  const kerbYInst = new THREE.InstancedMesh(kerbGeo, matKerbY, kerbSteps + 4);
  const kerbBInst = new THREE.InstancedMesh(kerbGeo, matKerbB, kerbSteps + 4);
  const dummy = new THREE.Object3D();
  let kyi = 0;
  let kbi = 0;
  for (let s = 4; s < 516; s += 3) {
    const isY = Math.floor(s / 3) % 2 === 0;
    for (const side of [-1, 1]) {
      spline.place(dummy, s, side * (hw + 0.22), 0.12);
      dummy.updateMatrix();
      if (isY) kerbYInst.setMatrixAt(kyi++, dummy.matrix);
      else kerbBInst.setMatrixAt(kbi++, dummy.matrix);
    }
  }
  kerbYInst.count = kyi; kerbBInst.count = kbi;
  kerbYInst.instanceMatrix.needsUpdate = true;
  kerbBInst.instanceMatrix.needsUpdate = true;
  group.add(kerbYInst, kerbBInst);

  // Delhi apartment buildings + Sintex rooftop water tanks
  for (let s = 22; s < 508; s += 26) {
    for (const side of [-1, 1]) {
      const hRand = Math.sin(s * 0.73 + side * 1.9) * 0.5 + 0.5;
      const bw = 11 + hRand * 6;
      const bd = 14 + ((s * 7) % 5);
      const bh = 10 + hRand * 9;
      const bMat = facadeMats[(Math.floor(s / 26) + (side > 0 ? 1 : 0)) % 3];
      const bGroup = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bMat);
      box.position.y = bh / 2;
      box.castShadow = true;
      box.receiveShadow = true;
      bGroup.add(box);
      // Rooftop parapet rim
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 0.7, bd + 0.5), matSidewalk);
      parapet.position.y = bh + 0.35;
      bGroup.add(parapet);
      // Iconic black Delhi Sintex rooftop water tank!
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.8, 12), matSintex);
      tank.position.set(side * -1.8, bh + 1.5, -2.5);
      bGroup.add(tank);
      spline.place(bGroup, s + (side > 0 ? 8 : 0), side * (hw + 6.4 + bw * 0.5), 0.15);
      group.add(bGroup);
    }
  }

  // Overhead green Indian highway gantry sign (`DELHI → FARMS • TEMPLES • MOUNTAINS • SNOW`)
  const buildGantry = (s: number) => {
    const gg = new THREE.Group();
    [-hw - 0.9, hw + 0.9].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 7.6, 10), matPole);
      post.position.set(px, 3.8, 0);
      post.castShadow = true;
      gg.add(post);
    });
    const truss = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.4, 0.42, 0.42), matPole);
    truss.position.y = 7.45;
    gg.add(truss);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 3.6, 0.25),
      new THREE.MeshStandardMaterial({ map: textures.highwaySign, emissive: '#0c3b20', emissiveIntensity: 0.22, roughness: 0.45 })
    );
    board.position.set(0, 7.5, 0.18);
    gg.add(board);
    spline.place(gg, s, 0, 0);
    group.add(gg);
  };
  buildGantry(60);
  buildGantry(460);

  // Streetlamps along Delhi avenue (warm glowing globes)
  const lampCount = Math.ceil((508 - 18) / 34) * 2;
  const lampPoleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 7), matPole, lampCount);
  const lampBulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 8), matLampGlow, lampCount);
  let li = 0;
  for (let s = 18; s < 508; s += 34) {
    for (const side of [-1, 1]) {
      spline.place(dummy, s, side * (hw + 1.1), 3.1);
      dummy.updateMatrix();
      lampPoleInst.setMatrixAt(li, dummy.matrix);
      spline.place(dummy, s, side * (hw + 0.5), 6.2);
      dummy.updateMatrix();
      lampBulbInst.setMatrixAt(li, dummy.matrix);
      li++;
    }
  }
  lampPoleInst.count = li; lampBulbInst.count = li;
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampBulbInst.instanceMatrix.needsUpdate = true;
  group.add(lampPoleInst, lampBulbInst);

  // Instanced lush green Neem trees for Delhi & Farms!
  const neemPlacements: { matrix: THREE.Matrix4; seed: number }[] = [];
  for (let s = 14; s < 512; s += 26) {
    for (const side of [-1, 1]) {
      spline.place(dummy, s, side * (hw + 3.2), 0.15);
      dummy.scale.setScalar(0.82 + (Math.sin(s * 0.4) * 0.5 + 0.5) * 0.34);
      dummy.updateMatrix();
      neemPlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s) });
    }
  }
  for (let s = 540; s < 1052; s += 28) {
    for (const side of [-1, 1]) {
      const rnd = Math.sin(s * 1.1 + side * 2.2) * 0.5 + 0.5;
      spline.place(dummy, s, side * (hw + 4.8 + rnd * 12), 0.8 + rnd * 1.4);
      dummy.scale.setScalar(1.0 + rnd * 0.6);
      dummy.updateMatrix();
      neemPlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s + side) });
    }
  }
  group.add(buildInstancedNeemForest(neemPlacements, matBark, matNeemLeaf));

  // --- ZONE 2: GREEN FARMS (520 - 1060m) ---
  // Blue barns, silos, spinning windmill, hay bales, pumpkins, timber fences
  [
    { s: 610, x: -19, y: 1.6, scale: 1.15, rotY: 0.45 },
    { s: 790, x: 20, y: 1.8, scale: 1.2, rotY: -0.5 },
    { s: 940, x: -20, y: 1.8, scale: 1.1, rotY: 0.25 }
  ].forEach((b) => {
    const barn = factory.createBlueBarnDecorative(b.scale);
    spline.place(barn, b.s, b.x, b.y);
    barn.rotateY(b.rotY);
    group.add(barn);
  });
  [
    { s: 625, x: -13.5, y: 1.2, scale: 0.9 },
    { s: 805, x: 13.8, y: 1.2, scale: 0.95 }
  ].forEach((sl) => {
    const silo = factory.createSilo(sl.scale);
    spline.place(silo, sl.s, sl.x, sl.y);
    group.add(silo);
  });
  const wm = factory.createWindmill();
  spline.place(wm, 710, -18, 1.4);
  wm.rotateY(0.55);
  group.add(wm);

  for (let s = 540; s < 1040; s += 42) {
    const side = (Math.floor(s / 42) % 2 === 0) ? 1 : -1;
    const hay = factory.createHayBale(1.0);
    spline.place(hay, s, side * (hw + 2.6), 0.25);
    hay.rotateY(0.5);
    group.add(hay);
    const pk = factory.createPumpkin(1.1);
    spline.place(pk, s + 8, -side * (hw + 2.2), 0.25);
    group.add(pk);
  }

  // --- ZONE 3: SACRED TEMPLES & GHATS (1060 - 1580m) ---
  for (let s = 1105; s < 1560; s += 68) {
    for (const side of [-1, 1]) {
      const tower = createTempleTower(matTempleStone, matTempleGold, matTempleGlow, 0.92 + ((s % 3) * 0.14));
      spline.place(tower, s + (side > 0 ? 18 : 0), side * (hw + 11.2), 1.4);
      tower.rotateY(side > 0 ? -Math.PI / 2 : Math.PI / 2);
      group.add(tower);
    }
  }
  [1140, 1280, 1420, 1540].forEach((s) => {
    const gate = createTempleGate(matTempleStone, matTempleGold, matMarigold, matTempleGlow, hw * 2 + 1.2, 7.3);
    spline.place(gate, s, 0, 0);
    group.add(gate);
  });
  // Glowing warm diya pillars lining the temple road
  for (let s = 1075; s < 1570; s += 26) {
    for (const side of [-1, 1]) {
      const ped = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.35, 8), matTempleStone);
      base.position.y = 0.68;
      ped.add(base);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), matTempleGlow);
      flame.position.y = 1.56;
      ped.add(flame);
      spline.place(ped, s, side * (hw + 0.95), 0.12);
      group.add(ped);
    }
  }

  // --- ZONE 4: HIMALAYAN MOUNTAINS & ZONE 5: SNOW PASS (1580 - 2710m) ---
  const sprucePlacements: { matrix: THREE.Matrix4; seed: number }[] = [];
  for (let s = 1595; s < TOTAL_LENGTH - 15; s += 16) {
    if (s > BARN_PASS_S - 18 && s < BARN_PASS_S + 18) continue;
    for (const side of [-1, 1]) {
      const rnd = Math.sin(s * 1.41 + side * 2.5) * 0.5 + 0.5;
      spline.place(dummy, s, side * (hw + 4.4 + rnd * 10), 1.4 + rnd * 2.4);
      dummy.scale.setScalar(0.92 + rnd * 0.65);
      dummy.updateMatrix();
      sprucePlacements.push({ matrix: dummy.matrix.clone(), seed: Math.floor(s + side * 5) });
    }
  }
  group.add(factory.buildInstancedSpruceForest(sprucePlacements));

  // Reflective alpine orange guideposts along Mountains & Snow Pass curves
  for (let s = 1596; s < TRACK_LENGTH; s += 24) {
    if (s > RIVER_RANGE.start - 6 && s < RIVER_RANGE.end + 6) continue;
    if (s > BARN_PASS_S - 16 && s < BARN_PASS_S + 16) continue;
    for (const side of [-1, 1]) {
      const post = factory.createGuidePost();
      spline.place(post, s, side * (hw - 0.18), 0.08);
      group.add(post);
    }
  }

  // Craggy boulders lining the river crossing banks
  for (let s = RIVER_RANGE.start; s <= RIVER_RANGE.end; s += 7) {
    for (const side of [-1, 1]) {
      const rock = factory.createRock(1.1);
      spline.place(rock, s, side * (hw + 0.8), 0);
      group.add(rock);
    }
  }

  // Iconic Snow Pass lantern-lit Pass-Through Blue Barn Tunnel!
  const barnTunnel = factory.createPassThroughBarn();
  spline.place(barnTunnel, BARN_PASS_S, 0, 0);
  group.add(barnTunnel);

  // Checkpoints at every biome boundary + Summit Finish Arch
  // (Green Delhi highway gantry at s=60 serves as the opening hero landmark!)

  const biomeColors = ['#52c41a', '#ff9922', '#9c6ade', '#55b4ff'];
  const checkpoints: JourneyCheckpoint[] = CHECKPOINT_S.map((s, idx) => {
    const arch = factory.createArch(false, biomeColors[idx], 6.4, hw * 2 + 0.6, true);
    spline.place(arch.group, s, 0, 0);
    group.add(arch.group);
    return {
      id: idx + 1,
      s,
      biome: BIOMES[idx + 1].id,
      reached: false,
      bannerMat: arch.bannerMat,
      flagMat: arch.flagMat
    };
  });

  const finishArch = factory.createArch(true, '#c42b2b', 6.9, hw * 2 + 0.8, false);
  spline.place(finishArch.group, TRACK_LENGTH, 0, 0);
  group.add(finishArch.group);

  // Towering distant snow-capped Himalayan peaks across the horizon
  group.add(buildDistantPeaks(spline));

  // Warm overhead festive string lights in Delhi avenue & Temple ghats
  group.add(buildFestoonLights(spline, [118, 224, 344, 1188, 1344, 1492], hw, matLampGlow, matDark));

  // GPU-animated golden temple petals / dusk fireflies
  const ambientFxObj = createAmbientPetals(160);
  group.add(ambientFxObj.points);

  // --- OBSTACLES & BOOST RAMPS (generous spacing, fair clear lanes, heroic vehicle jumps!) ---
  const obstacles: JourneyObstacle[] = [
    // Pass-through barn walls
    { s: BARN_PASS_S, x: -5.25, halfW: 1.0, halfL: 8.6, clearH: 9.0, type: 'wall' },
    { s: BARN_PASS_S, x: 5.25, halfW: 1.0, halfL: 8.6, clearH: 9.0, type: 'wall' }
  ];
  const ramps: JourneyRamp[] = [];

  const addRamp = (s: number, x: number, launchVy = 14.5, boostSpeed = 42, label?: string, width = 3.5, length = 8.4, height = 1.95) => {
    const mesh = factory.createBoostRamp(width, length, height);
    spline.place(mesh, s, x, 0);
    group.add(mesh);
    ramps.push({ s, x, width, length, height, launchVy, boostSpeed, halfW: width * 0.56, triggered: false, label });
  };

  const addAuto = (s: number, x: number, moveSpeed = 0, minS = 0, maxS = TRACK_LENGTH) => {
    const auto = createAutoRickshaw(autoMats);
    spline.place(auto, s, x, 0);
    group.add(auto);
    obstacles.push({
      s, x, halfW: 0.92, halfL: 1.55, clearH: 2.02, type: 'auto', mesh: auto,
      baseS: s, baseX: x, moveSpeed, targetX: x, minS, maxS, dodgeTimer: 0
    });
  };

  const addTruck = (
    s: number, x: number, moveSpeed = 0,
    cabColor = '#e65a18', bodyColor = '#1e5b8c', accentColor = '#f5c226',
    minS = 0, maxS = TRACK_LENGTH
  ) => {
    const truck = createIndianTruck(autoMats, cabColor, bodyColor, accentColor);
    spline.place(truck, s, x, 0);
    group.add(truck);
    obstacles.push({
      s, x, halfW: 1.32, halfL: 3.65, clearH: 3.2, type: 'truck', mesh: truck,
      baseS: s, baseX: x, moveSpeed, targetX: x, minS, maxS, dodgeTimer: 0
    });
  };

  const addBarricade = (s: number, x: number, width = 3.2) => {
    const bar = createBarricade(matBarricadeY, matDark, matReflect, width);
    spline.place(bar, s, x, 0);
    group.add(bar);
    obstacles.push({ s, x, halfW: width * 0.48, halfL: 0.35, clearH: 1.15, type: 'barricade', mesh: bar });
  };

  // Zone 1: Delhi Roads (Moving Autos + Hero Truck Jump + Jump Barricades!)
  addAuto(72, 2.2, 4.8, 45, 500);
  addBarricade(120, -2.1);
  addRamp(168, 0, 15.8, 43, 'AUTO JUMP!');
  addAuto(182, 0, 0); // Hero ramp jump right over auto!
  addAuto(238, -2.8, 5.4, 195, 505);
  addAuto(286, 2.6, 5.0, 210, 505);
  addBarricade(334, 0, 3.6);
  addRamp(382, -1.8, 17.6, 46, 'TRUCK OVER!', 3.8, 9.2, 2.15);
  addTruck(398, -1.8, 0, '#e65a18', '#1e5b8c', '#f5c226'); // Iconic Tata highway truck jump!
  addAuto(442, 2.4, 4.6, 390, 512);
  addAuto(478, -2.4, 4.2, 420, 512);

  // Zone 2: Green Farms (Hay bales, pumpkins, moving autos, truck & heroic Tractor Jump!)
  const addHay = (s: number, x: number) => {
    const m = factory.createHayBale(1.0);
    spline.place(m, s, x, 0);
    group.add(m);
    obstacles.push({ s, x, halfW: 0.85, halfL: 0.85, clearH: 1.65, type: 'hay', mesh: m });
  };
  const addPumpkin = (s: number, x: number) => {
    const m = factory.createPumpkin(1.08);
    spline.place(m, s, x, 0);
    group.add(m);
    obstacles.push({ s, x, halfW: 0.72, halfL: 0.72, clearH: 1.05, type: 'pumpkin', mesh: m });
  };
  addHay(575, -2.4);
  addPumpkin(625, 2.4);
  addAuto(678, -2.0, 5.2, 620, 1020);
  addRamp(734, 0, 17.5, 45, 'TRACTOR JUMP!', 3.8, 9.2, 2.15);
  const tractor = factory.createTractor();
  spline.place(tractor, 750, 0, 0);
  group.add(tractor);
  obstacles.push({ s: 750, x: 0, halfW: 1.25, halfL: 2.2, clearH: 2.85, type: 'tractor', mesh: tractor });
  addHay(826, 2.6);
  addBarricade(884, -1.8);
  addAuto(948, 2.3, 4.6, 895, 1045);
  addRamp(998, 0, 17.6, 46, 'TRUCK OVER!', 3.8, 9.2, 2.15);
  addTruck(1014, 0, 0, '#108a6c', '#d97218', '#f5c84b');

  // Zone 3: Sacred Temples (Moving autos, barricades, sunset ramps!)
  addAuto(1112, -2.3, 4.4, 1075, 1540);
  addBarricade(1168, 2.1);
  addRamp(1218, 0, 15.8, 43, 'SUNSET AIR!');
  addAuto(1232, 0, 0);
  addAuto(1296, 2.6, 4.8, 1255, 1550);
  addBarricade(1348, -2.2);
  addRamp(1402, 1.8, 15.0, 42);
  addAuto(1462, -2.0, 4.5, 1420, 1560);
  addBarricade(1514, 0, 3.6);

  // Zone 4: Himalayan Mountains (Rocks, creek splash jump!)
  const addRock = (s: number, x: number, scale = 1.05) => {
    const m = factory.createRock(scale);
    spline.place(m, s, x, 0);
    group.add(m);
    obstacles.push({ s, x, halfW: 0.92 * scale, halfL: 0.85 * scale, clearH: 1.25 * scale, type: 'rock', mesh: m });
  };
  addRock(1635, -2.4, 1.1);
  addRock(1692, 2.4, 1.15);
  addBarricade(1742, -1.6);
  addRamp(1782, 0, 15.5, 44, 'RIVER LEAP!');
  addRock(1888, 2.5, 1.1);
  addRock(1954, -2.4, 1.15);
  addRamp(2016, -1.6, 14.8, 42);
  addRock(2058, 2.2, 1.1);

  // Zone 5: Snowy Alpine Pass (Final sprint through lantern barn tunnel!)
  addRock(2152, -2.4, 1.1);
  addHay(2204, 2.4);
  addRamp(2262, 0, 15.0, 44, 'FINAL BOOST!');
  addRock(2420, -2.3, 1.1);
  addHay(2472, 2.2);
  addBarricade(2524, 0, 3.4);

  // --- COLLECTIBLE GLASS BOTTLES (`🍾`) ---
  const makeBottle = createBottleGeometryRefs();
  const bottles: JourneyBottle[] = [];
  const addBottle = (s: number, x: number, y = 0.88) => {
    const mesh = makeBottle();
    const f = spline.getFrame(s);
    const basePos = f.pos.clone().addScaledVector(f.right, x).addScaledVector(f.up, y);
    mesh.position.copy(basePos);
    group.add(mesh);
    bottles.push({ s, x, y, collected: false, mesh, basePos, phase: s * 0.27 });
  };

  // Helper for curved coin lines and soaring jump arcs
  const addBottleLine = (sStart: number, count: number, spacing: number, x: number, y = 0.92) => {
    for (let i = 0; i < count; i++) addBottle(sStart + i * spacing, x, y);
  };
  const addBottleArc = (sCenter: number, x: number, span: number, peakH: number, count = 5) => {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const s = sCenter - span / 2 + t * span;
      const y = 1.15 + Math.sin(t * Math.PI) * peakH;
      addBottle(s, x, y);
    }
  };

  // Delhi lines & arcs (immediately visible on title screen!)
  addBottleLine(30, 5, 6.2, 0, 0.92);
  addBottleLine(64, 4, 6.2, -2.2, 0.92);
  addBottleArc(120, -2.1, 14, 1.9, 3);
  addBottleArc(182, 0, 22, 3.6, 5);
  addBottleLine(218, 5, 6.0, 2.5, 0.92);
  addBottleLine(272, 4, 6.2, -2.4, 0.92);
  addBottleArc(334, 0, 14, 2.0, 3);
  addBottleArc(398, -1.8, 24, 4.4, 5);
  addBottleLine(464, 4, 6.2, 2.4, 0.92);

  // Farm lines & Tractor/Truck arcs
  addBottleLine(556, 5, 6.5, 2.2, 0.92);
  addBottleLine(612, 4, 6.5, -2.2, 0.92);
  addBottleArc(750, 0, 24, 4.4, 5);
  addBottleLine(810, 5, 6.5, -2.4, 0.92);
  addBottleLine(928, 5, 6.5, -2.2, 0.92);
  addBottleArc(1014, 0, 24, 4.4, 5);

  // Temple lines & Sunset arcs
  addBottleLine(1096, 5, 6.5, 2.2, 0.92);
  addBottleArc(1232, 0, 22, 3.6, 5);
  addBottleLine(1284, 5, 6.2, -2.4, 0.92);
  addBottleLine(1446, 5, 6.4, 2.0, 0.92);
  addBottleArc(1514, 0, 14, 2.0, 3);

  // Mountain lines & River Leap arc
  addBottleLine(1620, 5, 6.5, 2.4, 0.92);
  addBottleLine(1678, 4, 6.5, -2.4, 0.92);
  addBottleArc(1802, 0, 24, 3.8, 5);
  addBottleLine(1874, 5, 6.5, -2.4, 0.92);
  addBottleLine(1940, 5, 6.5, 2.4, 0.92);

  // Snow Pass lines & Barn tunnel line
  addBottleLine(2138, 5, 6.5, 2.4, 0.92);
  addBottleLine(2284, 5, 6.5, 0, 2.1);
  addBottleLine(2330, 5, 7.0, 0, 0.95);
  addBottleLine(2408, 4, 6.5, 2.3, 0.92);
  addBottleLine(2462, 4, 6.5, -2.2, 0.92);

  return {
    spline,
    group,
    factory,
    water,
    ambientFx: ambientFxObj.points,
    ramps,
    obstacles,
    bottles,
    checkpoints,
    update(time: number, dt: number, playerPos?: THREE.Vector3, playerFwd?: THREE.Vector3, playerS = 0) {
      factory.updateAnimations(time, dt);
      water.update(time);
      for (let i = 0; i < bottles.length; i++) {
        const b = bottles[i];
        if (b.collected) continue;
        b.mesh.rotation.y = time * 2.1 + b.phase;
        b.mesh.position.y = b.basePos.y + Math.sin(time * 3.4 + b.phase) * 0.14;
      }
      // Update living traffic (cruising autos & horn-dodge nudging!)
      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        if ((obs.type !== 'auto' && obs.type !== 'truck') || !obs.mesh || obs.smashed) continue;
        const spd = obs.moveSpeed ?? 0;
        const hasDodge = obs.targetX !== undefined && Math.abs(obs.targetX - obs.x) > 0.02;
        if (spd > 0 && obs.minS !== undefined && obs.maxS !== undefined) {
          // Only cruise once the bike is within ~170m so autos appear naturally ahead!
          if (Math.abs(obs.s - playerS) < 170) {
            obs.s += spd * dt;
            if (obs.s > obs.maxS) obs.s = obs.minS;
          }
        }
        if (hasDodge && obs.targetX !== undefined) {
          obs.x = THREE.MathUtils.lerp(obs.x, obs.targetX, 1 - Math.exp(-5.5 * dt));
        }
        if (spd > 0 || hasDodge) {
          const bounce = Math.sin(time * 16 + i) * (spd > 0 ? 0.032 : 0.0);
          spline.place(obs.mesh, obs.s, obs.x, bounce);
        }
      }
      // Golden floating petals / twilight fireflies in Temple & Mountain zones!
      if (playerPos && playerFwd) {
        const showPetals = playerS > 1020 && playerS < 2120;
        ambientFxObj.points.visible = showPetals;
        if (showPetals) {
          ambientFxObj.points.position.copy(playerPos).addScaledVector(playerFwd, 12);
          ambientFxObj.uniforms.uTime.value = time;
        }
      }
    },
    honkNear(playerS: number, playerX: number): boolean {
      let anyDodged = false;
      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        if (obs.type !== 'auto' && obs.type !== 'truck') continue;
        const ahead = obs.s - playerS;
        if (ahead > 2 && ahead < 42 && Math.abs(obs.x - playerX) < 3.6) {
          const shiftDir = obs.x >= playerX ? 1 : -1;
          const nextX = Math.max(-PLAYER_LIMIT_X + 0.8, Math.min(PLAYER_LIMIT_X - 0.8, obs.x + shiftDir * 2.5));
          obs.targetX = nextX;
          obs.dodgeTimer = 1.4;
          anyDodged = true;
        }
      }
      return anyDodged;
    },
    resetCollectibles() {
      for (let i = 0; i < bottles.length; i++) {
        bottles[i].collected = false;
        bottles[i].mesh.visible = true;
      }
      for (let i = 0; i < obstacles.length; i++) {
        obstacles[i].clearedGiven = false;
        obstacles[i].nearMissGiven = false;
        obstacles[i].smashed = false;
        if (obstacles[i].mesh) obstacles[i].mesh!.visible = true;
      }
    },
    resetTraffic() {
      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        if (obs.baseS !== undefined) obs.s = obs.baseS;
        if (obs.baseX !== undefined) {
          obs.x = obs.baseX;
          obs.targetX = obs.baseX;
        }
        obs.dodgeTimer = 0;
        obs.nearMissGiven = false;
        obs.smashed = false;
        if (obs.mesh) {
          obs.mesh.visible = true;
          spline.place(obs.mesh, obs.s, obs.x, 0);
        }
      }
    },
    resetRampsFrom(sMin: number) {
      for (let i = 0; i < ramps.length; i++) {
        if (ramps[i].s >= sMin) ramps[i].triggered = false;
      }
    }
  };
}
