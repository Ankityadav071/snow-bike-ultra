import * as THREE from 'three';
import type { PBRTextureSet } from '../engine/Textures';
import type { TrackSpline } from '../track/TrackSpline';

export const SUBWAY_LENGTH = 1040;
export const SUBWAY_RUNOUT = 90;
export const SUBWAY_TOTAL = SUBWAY_LENGTH + SUBWAY_RUNOUT;
export const SUBWAY_HALF_WIDTH = 13.6;
export const SUBWAY_LIMIT_X = 12.6;
export const RAIL_TRACK_XS = [-6.0, -2.0, 2.0, 6.0] as const;

export interface SubwayRamp {
  s: number;
  x: number;
  halfW: number;
  length: number;
  height: number;
  launchVy: number;
  boostSpeed: number;
  triggered: boolean;
}

export interface SubwayObstacle {
  s: number;
  x: number;
  halfW: number;
  halfL: number;
  clearH: number;
  type: 'auto' | 'barricade' | 'block';
}

export interface OncomingTrain {
  group: THREE.Group;
  trackIdx: number;
  x: number;
  s: number;          // front nose position along spline
  length: number;     // total train length extending behind nose (+s)
  speed: number;      // moves toward decreasing s (head-on!)
  halfW: number;
  clearH: number;
  hornPlayed: boolean;
  passPlayed: boolean;
  jumpBonusGiven: boolean;
}

export interface IndianSubwayWorld {
  group: THREE.Group;
  ramps: SubwayRamp[];
  obstacles: SubwayObstacle[];
  trains: OncomingTrain[];
  checkpoints: { id: number; s: number; reached: boolean; bannerMat: THREE.MeshStandardMaterial; flagMat: THREE.MeshStandardMaterial }[];
  update(dt: number, elapsed: number, playerS: number): void;
  resetDynamic(playerS: number): void;
}

function makeSubwayRampMesh(tex: PBRTextureSet, width: number, length: number, height: number): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(length, 0);
  shape.lineTo(length, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geo.rotateY(Math.PI / 2);
  geo.translate(-width / 2, 0, length / 2);

  const sideMat = new THREE.MeshStandardMaterial({ color: '#7a5916', roughness: 0.62, metalness: 0.35 });
  const side = new THREE.Mesh(geo, sideMat);
  side.castShadow = true;
  side.receiveShadow = true;
  g.add(side);

  const slopeLen = Math.hypot(length, height);
  const angle = Math.atan2(height, length);
  const deckMat = new THREE.MeshStandardMaterial({
    map: tex.rampAlbedo,
    normalMap: tex.rampNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    emissive: '#593600',
    emissiveIntensity: 0.16,
    roughness: 0.44,
    metalness: 0.2
  });
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.14, slopeLen + 0.06), deckMat);
  deck.position.set(0, height * 0.5 + 0.035, 0);
  deck.rotation.x = -Math.PI / 2 + angle;
  g.add(deck);

  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 1.7, 0.3) });
  [-width / 2 + 0.08, width / 2 - 0.08].forEach((rx) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, slopeLen - 0.4), beaconMat);
    b.position.set(rx, height * 0.5 + 0.22, 0);
    b.rotation.x = angle;
    g.add(b);
  });
  return g;
}

function makeAutoRickshaw(): THREE.Group {
  const g = new THREE.Group();
  const matGreen = new THREE.MeshPhysicalMaterial({ color: '#1b6d38', roughness: 0.35, metalness: 0.2, clearcoat: 0.7 });
  const matYellow = new THREE.MeshPhysicalMaterial({ color: '#e5b81e', roughness: 0.38, metalness: 0.12, clearcoat: 0.6 });
  const matRoof = new THREE.MeshStandardMaterial({ color: '#1c2026', roughness: 0.85 });
  const matTire = new THREE.MeshStandardMaterial({ color: '#15171a', roughness: 0.92 });
  const matGlass = new THREE.MeshPhysicalMaterial({ color: '#9ed2e6', roughness: 0.1, transparent: true, opacity: 0.72 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.68, 2.55), matGreen);
  base.position.y = 0.62; base.castShadow = true; g.add(base);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.55, 2.2), matYellow);
  mid.position.set(0, 1.15, 0.12); mid.castShadow = true; g.add(mid);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 2.15), matRoof);
  roof.position.set(0, 1.72, 0.12); roof.castShadow = true; g.add(roof);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.46, 0.08), matGlass);
  glass.position.set(0, 1.44, -0.95); glass.rotation.x = 0.16; g.add(glass);

  // Rear red taillights + front headlight
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.3, 0.2) });
  [-0.5, 0.5].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), tailMat);
    tl.position.set(tx, 0.84, 1.29); g.add(tl);
  });

  // 3 wheels
  [[0, -1.05], [-0.66, 0.82], [0.66, 0.82]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12), matTire);
    w.rotation.z = Math.PI / 2; w.position.set(wx, 0.28, wz); w.castShadow = true; g.add(w);
  });
  return g;
}

function makeBarricade(width = 3.2): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d93025'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#f2f4f6';
  for (let x = -64; x < 320; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 32, 0); ctx.lineTo(x + 8, 64); ctx.lineTo(x - 24, 64); ctx.closePath(); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.BoxGeometry(width, 0.65, 0.18), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  board.position.y = 0.85; board.castShadow = true; g.add(board);
  const legMat = new THREE.MeshStandardMaterial({ color: '#333840', roughness: 0.6, metalness: 0.6 });
  [-width * 0.4, width * 0.4].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.55), legMat);
    leg.position.set(lx, 0.45, 0); leg.castShadow = true; g.add(leg);
  });
  return g;
}

function makeConcreteBlock(): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e5b21e'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1b1d22';
  for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 32, 64);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 0.85), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 }));
  b.position.y = 0.475; b.castShadow = true; g.add(b);
  return g;
}

function makeIndianTrain(tex: PBRTextureSet, isVandeBharat: boolean, coachCount: number): { group: THREE.Group; length: number } {
  const g = new THREE.Group();
  const coachLen = 15.0;
  const gap = 0.45;
  const w = 3.05;
  const h = 3.65;
  const totalLen = coachLen * (coachCount + 1) + gap * coachCount;

  const sideMat = new THREE.MeshPhysicalMaterial({
    map: isVandeBharat ? tex.vandeBharatSide : tex.indianCoachBlue,
    roughness: isVandeBharat ? 0.24 : 0.44,
    metalness: isVandeBharat ? 0.35 : 0.22,
    clearcoat: isVandeBharat ? 0.9 : 0.35,
    envMapIntensity: 1.4
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: isVandeBharat ? '#aeb8c4' : '#58606a',
    roughness: 0.55,
    metalness: 0.45
  });
  const underMat = new THREE.MeshStandardMaterial({ color: '#1b1e22', roughness: 0.9, metalness: 0.3 });
  const frontMat = new THREE.MeshPhysicalMaterial({
    color: isVandeBharat ? '#eef2f6' : '#18448c',
    roughness: 0.28,
    metalness: isVandeBharat ? 0.35 : 0.25,
    clearcoat: 0.85
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: isVandeBharat ? '#ed7418' : '#e03e28',
    roughness: 0.42
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#182433',
    roughness: 0.08,
    metalness: 0.75,
    clearcoat: 1.0,
    envMapIntensity: 1.8
  });
  const headlightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.05, 1.45) });
  const markerMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.25, 0.32) });

  // Train nose faces +Z (toward approaching player coming from decreasing s!)
  // Wait: place() maps local -Z -> fwd (+s downhill). So oncoming train front facing player (toward -s) is local +Z!
  const frontZ = 0;

  // Engine / Lead Cab Car (spans z = 0 .. -coachLen)
  const loco = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h - 0.5, coachLen),
    [sideMat, sideMat, roofMat, underMat, frontMat, frontMat]
  );
  body.position.set(0, 0.65 + (h - 0.5) * 0.5, -coachLen * 0.5);
  body.castShadow = true;
  loco.add(body);

  // Sloped nose cowling / bumper at local +Z (facing the player head-on!)
  if (isVandeBharat) {
    const nose = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 1.7, 2.2), frontMat);
    nose.position.set(0, 1.5, 0.85);
    nose.rotation.x = 0.26;
    loco.add(nose);
    const orangeBand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.99, 0.36, 2.1), stripeMat);
    orangeBand.position.set(0, 1.25, 0.92);
    loco.add(orangeBand);
  } else {
    // Classic WAP-7 / Indian Express flat-angle cab + red cowcatcher buffer beam
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.62, 0.52), stripeMat);
    bumper.position.set(0, 0.9, 0.2);
    loco.add(bumper);
    const grill = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.42, 0.4), underMat);
    grill.position.set(0, 0.45, 0.28);
    loco.add(grill);
  }

  // Windshield cab glass
  const wind = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.95, 0.16), glassMat);
  wind.position.set(0, 2.85, isVandeBharat ? 0.55 : 0.06);
  if (isVandeBharat) wind.rotation.x = -0.35;
  loco.add(wind);

  // Twin HDR glowing warm projector headlights + top warning beacon
  [-0.78, 0.78].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14), headlightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(hx, 1.65, isVandeBharat ? 1.85 : 0.14);
    loco.add(hl);
  });
  const topLamp = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.16), headlightMat);
  topLamp.position.set(0, 3.68, 0.1);
  loco.add(topLamp);

  [-1.08, 1.08].forEach((mx) => {
    const mk = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), markerMat);
    mk.position.set(mx, 2.05, isVandeBharat ? 1.4 : 0.12);
    loco.add(mk);
  });

  // Subtle volumetric oncoming headlight beam projected toward player
  const beamGeo = new THREE.ConeGeometry(2.8, 18, 16, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  beamGeo.translate(0, 0, 9.2);
  const beam = new THREE.Mesh(
    beamGeo,
    new THREE.MeshBasicMaterial({
      color: '#ffdf9e',
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  beam.position.set(0, 1.6, 0.2);
  loco.add(beam);

  // Roof diamond pantograph reaching toward OHE wire
  const pantoMat = new THREE.MeshStandardMaterial({ color: '#454a52', metalness: 0.8, roughness: 0.35 });
  const pArm1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), pantoMat);
  pArm1.position.set(0, 4.25, -4.5); pArm1.rotation.x = 0.45; loco.add(pArm1);
  const pArm2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), pantoMat);
  pArm2.position.set(0, 4.95, -4.3); pArm2.rotation.x = -0.45; loco.add(pArm2);
  const pBar = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.22), pantoMat);
  pBar.position.set(0, 5.45, -4.6); loco.add(pBar);

  // Bogie chassis shadow base
  const bogie = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.55, coachLen * 0.86), underMat);
  bogie.position.set(0, 0.38, -coachLen * 0.5);
  loco.add(bogie);
  g.add(loco);

  // Trailing passenger coaches behind locomotive (-Z)
  for (let c = 1; c <= coachCount; c++) {
    const zCenter = frontZ - c * (coachLen + gap) - coachLen * 0.5;
    const coach = new THREE.Mesh(
      new THREE.BoxGeometry(w, h - 0.5, coachLen),
      [sideMat, sideMat, roofMat, underMat, underMat, underMat]
    );
    coach.position.set(0, 0.65 + (h - 0.5) * 0.5, zCenter);
    coach.castShadow = true;
    g.add(coach);

    const b = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.52, coachLen * 0.86), underMat);
    b.position.set(0, 0.36, zCenter);
    g.add(b);
  }

  return { group: g, length: totalLen };
}

export function buildIndianSubwayWorld(spline: TrackSpline, tex: PBRTextureSet): IndianSubwayWorld {
  const group = new THREE.Group();
  const segs = 220;

  // --- Surface Geometry: Left Road + 4 Ballast Tracks + Right Road ---
  const ballastMat = new THREE.MeshStandardMaterial({
    map: tex.ballastAlbedo,
    normalMap: tex.ballastNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.94,
    metalness: 0.04
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: tex.asphaltAlbedo,
    normalMap: tex.asphaltNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.72,
    metalness: 0.08,
    envMapIntensity: 1.15
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: tex.concreteAlbedo,
    normalMap: tex.concreteNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.86
  });
  const railSteelMat = new THREE.MeshStandardMaterial({
    color: '#c4cdd6',
    roughness: 0.24,
    metalness: 0.92,
    envMapIntensity: 1.8
  });

  function buildStrip(xL: number, xR: number, yOff: number, mat: THREE.Material): THREE.Mesh {
    const pts: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const s = (i / segs) * SUBWAY_TOTAL;
      const f = spline.getFrame(s);
      const pL = f.pos.clone().addScaledVector(f.right, xL).addScaledVector(f.up, yOff);
      const pR = f.pos.clone().addScaledVector(f.right, xR).addScaledVector(f.up, yOff);
      pts.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
      uvs.push(0, i / segs, 1, i / segs);
      if (i < segs) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  // Center 4-track railway ballast bed (-8.4 .. +8.4)
  group.add(buildStrip(-8.5, 8.5, 0.0, ballastMat));
  // Left & Right asphalt roads (-13.6..-8.5 and +8.5..+13.6)
  group.add(buildStrip(-13.8, -8.5, 0.04, asphaltMat));
  group.add(buildStrip(8.5, 13.8, 0.04, asphaltMat));

  // Flanking raised concrete sidewalks & retaining walls
  group.add(buildStrip(-17.8, -13.8, 0.45, concreteMat));
  group.add(buildStrip(13.8, 17.8, 0.45, concreteMat));

  // 8 gleaming steel broad-gauge rails (4 tracks x 2 rails!) + 4 overhead contact wires
  const wireMat = new THREE.MeshBasicMaterial({ color: '#2b3036' });
  for (const tx of RAIL_TRACK_XS) {
    for (const ro of [-0.84, 0.84]) {
      group.add(buildStrip(tx + ro - 0.06, tx + ro + 0.06, 0.095, railSteelMat));
    }
    // Overhead OHE catenary wire spanning the corridor
    group.add(buildStrip(tx - 0.025, tx + 0.025, 5.52, wireMat));
  }

  // Yellow/black zebra curb stripes dividing roads from the 4 rail tracks
  const curbCanvas = document.createElement('canvas'); curbCanvas.width = 128; curbCanvas.height = 64;
  const cc = curbCanvas.getContext('2d')!;
  cc.fillStyle = '#e5b21e'; cc.fillRect(0, 0, 128, 64);
  cc.fillStyle = '#181a1f';
  cc.fillRect(0, 0, 64, 64);
  const curbTex = new THREE.CanvasTexture(curbCanvas);
  curbTex.wrapS = curbTex.wrapT = THREE.RepeatWrapping;
  curbTex.repeat.set(1, 220);
  curbTex.colorSpace = THREE.SRGBColorSpace;
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.78 });
  group.add(buildStrip(-8.75, -8.32, 0.09, curbMat));
  group.add(buildStrip(8.32, 8.75, 0.09, curbMat));

  // --- Overhead OHE Steel Portal Gantries, Streetlights, Concrete Walls & Urban Skyline ---
  const steelGantryMat = new THREE.MeshStandardMaterial({ color: '#6b7480', roughness: 0.5, metalness: 0.72 });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 2.05, 0.95) });
  const bldgWinMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.55, 0.72) });
  const bldgMats = [
    new THREE.MeshStandardMaterial({ color: '#70685e', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#5c646e', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#806e5c', roughness: 0.92 })
  ];

  for (let s = 24; s < SUBWAY_TOTAL; s += 34) {
    // OHE Steel gantry spanning all 4 rail tracks (-8.8 to +8.8)
    const gantry = new THREE.Group();
    [-8.6, 8.6].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.8, 0.42), steelGantryMat);
      col.position.set(px, 3.4, 0); col.castShadow = true; gantry.add(col);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.46, 0.42), steelGantryMat);
    beam.position.set(0, 6.15, 0); beam.castShadow = true; gantry.add(beam);

    // Warm sodium-vapor streetlights flanking the left & right asphalt roads
    [-14.1, 14.1].forEach((lx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.6, 8), steelGantryMat);
      pole.position.set(lx, 3.8, 0); gantry.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.1), steelGantryMat);
      arm.position.set(lx + (lx < 0 ? 1.0 : -1.0), 7.55, 0); gantry.add(arm);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.34), lampGlowMat);
      bulb.position.set(lx + (lx < 0 ? 1.85 : -1.85), 7.46, 0); gantry.add(bulb);
    });
    spline.place(gantry, s, 0, 0);
    group.add(gantry);

    // Low-rise urban Indian buildings & warm shop windows flanking corridor
    [-1, 1].forEach((side) => {
      const bw = 10 + ((s * 7 + side * 3) % 8);
      const bh = 10 + ((s * 13 + side * 5) % 18);
      const bd = 14 + ((s * 11) % 10);
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bldgMats[(Math.floor(s) + (side > 0 ? 1 : 0)) % bldgMats.length]);
      bldg.position.y = bh * 0.5;
      const wg = new THREE.Group();
      wg.add(bldg);
      // Warm glowing shopfront/apartment window strips
      for (let wy = 2.8; wy < bh - 2; wy += 3.6) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, bd * 0.68), bldgWinMat);
        win.position.set(side > 0 ? -bw * 0.5 - 0.05 : bw * 0.5 + 0.05, wy, 0);
        wg.add(win);
      }
      spline.place(wg, s + 10, side * (22 + bw * 0.5), 0);
      group.add(wg);
    });
  }

  // Concrete Metro Flyover Bridges crossing overhead!
  for (const bs of [190, 440, 690, 910]) {
    const bridge = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(36, 2.2, 9.5), concreteMat);
    deck.position.y = 8.4; deck.castShadow = true; bridge.add(deck);
    [-15.2, 15.2].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.8, 8.6, 3.2), concreteMat);
      pier.position.set(px, 4.3, 0); pier.castShadow = true; bridge.add(pier);
    });
    // Under-bridge warm golden lights
    for (const lx of [-8, 0, 8]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 0.6), lampGlowMat);
      l.position.set(lx, 7.25, 0); bridge.add(l);
    }
    spline.place(bridge, bs, 0, 0);
    group.add(bridge);
  }

  // Indian Metro / Subway Station Platform Canopies
  for (const ss of [340, 760]) {
    [-15.6, 15.6].forEach((px) => {
      const canopy = new THREE.Group();
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.45, 28), new THREE.MeshStandardMaterial({ color: '#1e5aa8', roughness: 0.45, metalness: 0.3 }));
      roof.position.y = 5.4; roof.castShadow = true; canopy.add(roof);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 28), new THREE.MeshStandardMaterial({ color: '#ed7418', roughness: 0.4 }));
      strip.position.y = 5.15; canopy.add(strip);
      [-10, 0, 10].forEach((pz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.2, 10), steelGantryMat);
        col.position.set(0, 2.6, pz); canopy.add(col);
      });
      spline.place(canopy, ss, px, 0.45);
      group.add(canopy);
    });
  }

  // --- Start Arch, Checkpoints, Finish Gantry ---
  const makeGate = (colorHex: string, checker = false) => {
    const g = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: '#cbd5df', roughness: 0.4, metalness: 0.6 });
    [-13.5, 13.5].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 7.2, 12), postMat);
      p.position.set(px, 3.6, 0); g.add(p);
    });
    const bannerMat = checker
      ? new THREE.MeshStandardMaterial({ map: tex.finishCheck, roughness: 0.7, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.26, roughness: 0.45, side: THREE.DoubleSide });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(27.6, 1.35, 0.26), bannerMat);
    banner.position.y = 6.95; g.add(banner);
    const flagMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.22, side: THREE.DoubleSide });
    return { group: g, bannerMat, flagMat };
  };

  const startGate = makeGate('#ed7418', false);
  spline.place(startGate.group, 30, 0, 0);
  group.add(startGate.group);

  const checkpoints = [360, 700].map((s, id) => {
    const gate = makeGate('#f5c84b', false);
    spline.place(gate.group, s, 0, 0);
    group.add(gate.group);
    return { id, s, reached: false, bannerMat: gate.bannerMat, flagMat: gate.flagMat };
  });

  const finishGate = makeGate('#ffffff', true);
  spline.place(finishGate.group, SUBWAY_LENGTH, 0, 0);
  group.add(finishGate.group);

  // --- Boost Ramps (launch over barriers or right over oncoming trains!) ---
  const rampSpecs = [
    { s: 138, x: -2.0, w: 3.4, l: 8.6, h: 2.35, vy: 19.6, bs: 50 },
    { s: 278, x: 2.0, w: 3.4, l: 8.8, h: 2.5, vy: 20.4, bs: 51 },
    { s: 410, x: -11.0, w: 3.6, l: 8.2, h: 2.05, vy: 16.5, bs: 49 },
    { s: 560, x: 6.0, w: 3.4, l: 8.8, h: 2.55, vy: 20.8, bs: 52 },
    { s: 735, x: -6.0, w: 3.4, l: 8.8, h: 2.5, vy: 20.4, bs: 52 },
    { s: 880, x: 11.0, w: 3.6, l: 8.4, h: 2.1, vy: 17.0, bs: 52 }
  ];
  const ramps: SubwayRamp[] = rampSpecs.map((r) => {
    const m = makeSubwayRampMesh(tex, r.w, r.l, r.h);
    spline.place(m, r.s, r.x, 0);
    group.add(m);
    return { s: r.s, x: r.x, halfW: r.w * 0.56, length: r.l, height: r.h, launchVy: r.vy, boostSpeed: r.bs, triggered: false };
  });

  // --- Road Obstacles (Indian Auto-Rickshaws, Red/White Barricades, Yellow/Black Blocks) ---
  const obstacleSpecs: { type: 'auto' | 'barricade' | 'block'; s: number; x: number }[] = [
    { type: 'auto', s: 96, x: -10.8 },
    { type: 'barricade', s: 122, x: 11.0 },
    { type: 'auto', s: 220, x: 11.2 },
    { type: 'block', s: 262, x: -11.0 },
    { type: 'barricade', s: 325, x: -10.6 },
    { type: 'auto', s: 392, x: 10.8 },
    { type: 'block', s: 472, x: -11.2 },
    { type: 'auto', s: 524, x: -10.7 },
    { type: 'barricade', s: 598, x: 11.0 },
    { type: 'auto', s: 668, x: 11.2 },
    { type: 'block', s: 785, x: -10.8 },
    { type: 'auto', s: 842, x: -11.2 },
    { type: 'barricade', s: 942, x: 10.8 }
  ];
  const obstacles: SubwayObstacle[] = obstacleSpecs.map((o) => {
    let m: THREE.Group, halfW = 0.78, halfL = 1.25, clearH = 1.75;
    if (o.type === 'auto') {
      m = makeAutoRickshaw();
      halfW = 0.72; halfL = 1.3; clearH = 1.75;
    } else if (o.type === 'barricade') {
      m = makeBarricade(3.2);
      halfW = 1.5; halfL = 0.4; clearH = 1.15;
    } else {
      m = makeConcreteBlock();
      halfW = 1.25; halfL = 0.45; clearH = 0.96;
    }
    spline.place(m, o.s, o.x, 0.04);
    group.add(m);
    return { s: o.s, x: o.x, halfW, halfL, clearH, type: o.type };
  });

  // --- Oncoming Indian Trains on ALL 4 Rail Tracks! ---
  const initialTrainConfigs = [
    { trackIdx: 1, s: 170, vande: false, coaches: 2, speed: 22 },
    { trackIdx: 2, s: 255, vande: true, coaches: 2, speed: 28 },
    { trackIdx: 0, s: 335, vande: false, coaches: 2, speed: 24 },
    { trackIdx: 3, s: 410, vande: true, coaches: 2, speed: 30 },
    { trackIdx: 1, s: 515, vande: true, coaches: 2, speed: 26 },
    { trackIdx: 0, s: 605, vande: false, coaches: 2, speed: 25 },
    { trackIdx: 3, s: 660, vande: false, coaches: 2, speed: 27 },
    { trackIdx: 2, s: 760, vande: true, coaches: 2, speed: 32 }
  ];

  const trains: OncomingTrain[] = initialTrainConfigs.map((cfg) => {
    const built = makeIndianTrain(tex, cfg.vande, cfg.coaches);
    const x = RAIL_TRACK_XS[cfg.trackIdx];
    spline.place(built.group, cfg.s, x, 0.08);
    group.add(built.group);
    return {
      group: built.group,
      trackIdx: cfg.trackIdx,
      x,
      s: cfg.s,
      length: built.length,
      speed: cfg.speed,
      halfW: 1.55,
      clearH: 3.9,
      hornPlayed: false,
      passPlayed: false,
      jumpBonusGiven: false
    };
  });

  function resetDynamic(playerS: number): void {
    initialTrainConfigs.forEach((cfg, i) => {
      const tr = trains[i];
      tr.s = Math.max(playerS + 115 + (i % 4) * 65, cfg.s);
      tr.hornPlayed = false;
      tr.passPlayed = false;
      tr.jumpBonusGiven = false;
      spline.place(tr.group, tr.s, tr.x, 0.08);
    });
    ramps.forEach((r) => { r.triggered = false; });
    checkpoints.forEach((cp) => {
      cp.reached = false;
      cp.bannerMat.color.set('#f5c84b');
      cp.bannerMat.emissive.set('#f5c84b');
      cp.flagMat.color.set('#f5c84b');
    });
  }

  function update(dt: number, _elapsed: number, playerS: number): void {
    for (const tr of trains) {
      // Roar head-on toward the player (decreasing s!)
      tr.s -= tr.speed * dt;
      // Recycle smoothly far ahead once completely passed behind player
      if (tr.s + tr.length < playerS - 28) {
        tr.s = Math.min(SUBWAY_TOTAL - 10, playerS + 230 + Math.random() * 140);
        tr.hornPlayed = false;
        tr.passPlayed = false;
        tr.jumpBonusGiven = false;
      }
      spline.place(tr.group, tr.s, tr.x, 0.08);
    }
  }

  return { group, ramps, obstacles, trains, checkpoints, update, resetDynamic };
}
