import * as THREE from 'three';
import type { PBRTextureSet } from '../engine/Textures';
import type { TrackSpline } from '../track/TrackSpline';

export const SUBWAY_LENGTH = 1040;
export const SUBWAY_RUNOUT = 90;
export const SUBWAY_TOTAL = SUBWAY_LENGTH + SUBWAY_RUNOUT;
export const SUBWAY_HALF_WIDTH = 13.6;
export const SUBWAY_LIMIT_X = 12.6;
export const RAIL_TRACK_XS = [-6.0, -2.0, 2.0, 6.0] as const;

export type TrainLivery = 'blue' | 'rajdhani' | 'vande';

export interface SubwayRamp {
  s: number; x: number; halfW: number; length: number; height: number;
  launchVy: number; boostSpeed: number; triggered: boolean;
}

export interface SubwayObstacle {
  s: number; x: number; halfW: number; halfL: number; clearH: number;
  type: 'auto' | 'barricade' | 'block' | 'gate';
}

export interface CollectibleCoin {
  mesh: THREE.Mesh; s: number; x: number; y: number; collected: boolean;
  baseS: number; baseX: number; baseY: number;
}

export interface MagnetPickup {
  mesh: THREE.Group; s: number; x: number; collected: boolean;
}

export interface OncomingTrain {
  group: THREE.Group;
  warningStrip: THREE.Mesh;
  trackIdx: number;
  x: number;
  s: number;
  length: number;
  speed: number;
  halfW: number;
  clearH: number;
  hornPlayed: boolean;
  passPlayed: boolean;
  nearMissGiven: boolean;
  jumpBonusGiven: boolean;
}

export interface IndianSubwayWorld {
  group: THREE.Group;
  ramps: SubwayRamp[];
  obstacles: SubwayObstacle[];
  coins: CollectibleCoin[];
  magnets: MagnetPickup[];
  trains: OncomingTrain[];
  checkpoints: { id: number; s: number; reached: boolean; bannerMat: THREE.MeshStandardMaterial; flagMat: THREE.MeshStandardMaterial }[];
  update(dt: number, elapsed: number, playerS: number): void;
  resetDynamic(playerS: number): void;
}

function createRoundedCoachGeometry(width: number, height: number, length: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + 0.14, 0);
  shape.lineTo(hw - 0.14, 0);
  shape.quadraticCurveTo(hw, 0.06, hw, 0.28);
  shape.lineTo(hw, height - 0.62);
  shape.quadraticCurveTo(hw, height - 0.12, hw - 0.42, height - 0.04);
  shape.quadraticCurveTo(0, height + 0.24, -hw + 0.42, height - 0.04);
  shape.quadraticCurveTo(-hw, height - 0.12, -hw, height - 0.62);
  shape.lineTo(-hw, 0.28);
  shape.quadraticCurveTo(-hw, 0.06, -hw + 0.14, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 2, curveSegments: 8
  });
  geo.translate(0, 0, -length * 0.5);
  return geo;
}

function makeNeemTree(foliageMat: THREE.MeshStandardMaterial, trunkMat: THREE.MeshStandardMaterial, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 4.0, 8), trunkMat);
  trunk.position.y = 2.0; trunk.castShadow = true; g.add(trunk);

  const cardGeo = new THREE.PlaneGeometry(5.1, 4.6);
  for (let i = 0; i < 4; i++) {
    const card = new THREE.Mesh(cardGeo, foliageMat);
    card.position.set(0, 4.5 + (i % 2) * 0.35, 0);
    card.rotation.y = (i / 4) * Math.PI + 0.25;
    card.rotation.x = i % 2 === 0 ? 0.16 : -0.16;
    card.castShadow = i < 2;
    g.add(card);
  }
  const crown = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), foliageMat);
  crown.rotation.x = -Math.PI / 2 + 0.12;
  crown.position.y = 5.65;
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

function makeSubwayRampMesh(tex: PBRTextureSet, width: number, length: number, height: number): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.lineTo(length, 0); shape.lineTo(length, height); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  geo.rotateY(Math.PI / 2); geo.translate(-width / 2, 0, length / 2);
  const side = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#7a5812', roughness: 0.5, metalness: 0.42 }));
  side.castShadow = true; side.receiveShadow = true; g.add(side);

  const slopeLen = Math.hypot(length, height);
  const angle = Math.atan2(height, length);
  const deck = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.14, slopeLen + 0.06),
    new THREE.MeshStandardMaterial({ map: tex.rampAlbedo, normalMap: tex.rampNormal, emissive: '#6e3f00', emissiveIntensity: 0.26, roughness: 0.38, metalness: 0.24 })
  );
  deck.position.set(0, height * 0.5 + 0.04, 0); deck.rotation.x = -Math.PI / 2 + angle; g.add(deck);

  const railMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.28) });
  [-width / 2 + 0.08, width / 2 - 0.08].forEach((rx) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, slopeLen - 0.3), railMat);
    b.position.set(rx, height * 0.5 + 0.2, 0); b.rotation.x = angle; g.add(b);
  });
  return g;
}

function makeAutoRickshaw(): THREE.Group {
  const g = new THREE.Group();
  const matGreen = new THREE.MeshPhysicalMaterial({ color: '#0d7a36', roughness: 0.24, metalness: 0.28, clearcoat: 0.95 });
  const matYellow = new THREE.MeshPhysicalMaterial({ color: '#f7c116', roughness: 0.28, metalness: 0.18, clearcoat: 0.85 });
  const matRoof = new THREE.MeshStandardMaterial({ color: '#1b2028', roughness: 0.8 });
  const matTire = new THREE.MeshStandardMaterial({ color: '#14161a', roughness: 0.92 });
  const matGlass = new THREE.MeshPhysicalMaterial({ color: '#8cc6e0', roughness: 0.08, transparent: true, opacity: 0.72, clearcoat: 1.0 });

  // Ground contact shadow
  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 16),
    new THREE.MeshBasicMaterial({ color: '#090d14', transparent: true, opacity: 0.48, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2; sh.scale.set(0.85, 1.25, 1); sh.position.y = 0.03; g.add(sh);

  const base = new THREE.Mesh(new THREE.CapsuleGeometry(0.68, 1.3, 8, 14), matGreen);
  base.rotation.x = Math.PI / 2; base.scale.set(1.0, 1.0, 0.58); base.position.y = 0.62; base.castShadow = true; g.add(base);
  const cabin = new THREE.Mesh(new THREE.CapsuleGeometry(0.65, 1.0, 8, 14), matYellow);
  cabin.rotation.x = Math.PI / 2; cabin.scale.set(1.02, 1.0, 0.62); cabin.position.set(0, 1.15, 0.15); cabin.castShadow = true; g.add(cabin);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 2.05, 14, 1, false, 0, Math.PI), matRoof);
  roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.set(1.0, 0.42, 1.02); roof.position.set(0, 1.48, 0.14); g.add(roof);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.08), matGlass);
  glass.position.set(0, 1.32, -0.84); glass.rotation.x = 0.16; g.add(glass);

  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.3, 0.18) });
  [-0.45, 0.45].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), tailMat);
    tl.position.set(tx, 0.82, 1.24); g.add(tl);
  });
  [[0, -1.04], [-0.66, 0.82], [0.66, 0.82]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 16), matTire);
    w.rotation.y = Math.PI / 2; w.position.set(wx, 0.28, wz); w.castShadow = true; g.add(w);
  });
  return g;
}

function makeBarricade(width = 3.0): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d92626'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#f8fafc';
  for (let x = -64; x < 320; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 32, 0); ctx.lineTo(x + 8, 64); ctx.lineTo(x - 24, 64); ctx.closePath(); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.BoxGeometry(width, 0.56, 0.16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }));
  board.position.y = 0.78; board.castShadow = true; g.add(board);
  const legMat = new THREE.MeshStandardMaterial({ color: '#272e38', roughness: 0.48, metalness: 0.72 });
  [-width * 0.4, width * 0.4].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.9, 8), legMat);
    leg.position.set(lx, 0.45, 0); leg.castShadow = true; g.add(leg);
  });
  // Glowing amber warning beacons on ends
  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.2) });
  [-width * 0.42, width * 0.42].forEach((bx) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), beaconMat);
    b.position.set(bx, 1.14, 0); g.add(b);
  });
  return g;
}

function makeOverheadDuckGate(width = 3.5): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0d479c'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#f8c83c'; ctx.fillRect(0, 0, 256, 10); ctx.fillRect(0, 54, 256, 10);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('▼  DUCK  ▼', 128, 42);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const poleMat = new THREE.MeshStandardMaterial({ color: '#bfc9d4', metalness: 0.78, roughness: 0.32 });
  [-width / 2, width / 2].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.0, 10), poleMat);
    p.position.set(px, 1.5, 0); p.castShadow = true; g.add(p);
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.95, 0.16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38 }));
  sign.position.y = 2.02; sign.castShadow = true; g.add(sign);
  return g;
}

function makeConcreteBlock(): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5be18'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#181b20';
  for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 32, 64);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const shape = new THREE.Shape();
  shape.moveTo(-1.25, 0); shape.lineTo(1.25, 0); shape.lineTo(1.08, 0.85); shape.lineTo(-1.08, 0.85); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  geo.translate(0, 0, -0.35);
  const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 }));
  b.castShadow = true; g.add(b);
  return g;
}

function makeMagnetMesh(): THREE.Group {
  const g = new THREE.Group();
  const matCyan = new THREE.MeshPhysicalMaterial({
    color: '#00d8ff', emissive: '#0099cc', emissiveIntensity: 0.75,
    roughness: 0.14, metalness: 0.65, clearcoat: 1.0
  });
  const matTip = new THREE.MeshBasicMaterial({ color: '#ff3b30' });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.13, 12, 22, Math.PI), matCyan);
  arc.position.y = 0.2; g.add(arc);
  [-0.45, 0.45].forEach((tx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.36, 10), matCyan);
    leg.position.set(tx, 0.02, 0); g.add(leg);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.14, 10), matTip);
    tip.position.set(tx, -0.18, 0); g.add(tip);
  });
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.72, 20),
    new THREE.MeshBasicMaterial({ color: '#4ff0ff', transparent: true, opacity: 0.6, side: THREE.DoubleSide })
  );
  g.add(ring);
  return g;
}

function makeIndianTrain(
  tex: PBRTextureSet,
  livery: TrainLivery,
  coachCount: number,
  warningTex: THREE.Texture
): { group: THREE.Group; length: number } {
  const g = new THREE.Group();
  const coachLen = 14.5;
  const gap = 0.65;
  const w = 3.04;
  const h = 3.18;
  const totalLen = coachLen * (coachCount + 1) + gap * coachCount + 2.0;

  const isVande = livery === 'vande';
  const isRaj = livery === 'rajdhani';
  const sideMap = isVande ? tex.vandeBharatSide : isRaj ? tex.rajdhaniSide : tex.indianCoachBlue;

  const sideMat = new THREE.MeshPhysicalMaterial({
    map: sideMap,
    roughness: isVande ? 0.18 : isRaj ? 0.22 : 0.28,
    metalness: isVande ? 0.46 : isRaj ? 0.42 : 0.34,
    clearcoat: isVande ? 0.96 : 0.72,
    envMapIntensity: 1.75
  });
  const bodyColor = isVande ? '#e6ecf4' : isRaj ? '#a8181f' : '#0b2d7a';
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: isVande ? 0.2 : 0.28,
    metalness: 0.38,
    clearcoat: isVande ? 0.95 : 0.75,
    envMapIntensity: 1.7
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isVande ? '#f56a12' : isRaj ? '#f2c230' : '#e6401e',
    roughness: 0.3,
    metalness: 0.22
  });
  const blueStripeMat = new THREE.MeshStandardMaterial({ color: '#0d4aa6', roughness: 0.34 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: isVande ? '#b6c0cc' : isRaj ? '#7a8490' : '#3d4756',
    roughness: 0.4,
    metalness: 0.65
  });
  const underMat = new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.92, metalness: 0.35 });
  const wheelSteelMat = new THREE.MeshStandardMaterial({ color: '#a8b4c0', roughness: 0.24, metalness: 0.92 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0b1422', roughness: 0.04, metalness: 0.9, clearcoat: 1.0, envMapIntensity: 2.2
  });
  const headlightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 2.5, 1.7) });
  const markerMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.38, 0.18) });

  const coachGeo = createRoundedCoachGeometry(w, h, coachLen);
  const panelGeo = new THREE.PlaneGeometry(coachLen - 0.55, 2.3);

  const addBogies = (parent: THREE.Group, zCenter: number) => {
    for (const bo of [-4.4, 4.4]) {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.36, 2.95), underMat);
      bogie.position.set(0, 0.44, zCenter + bo); parent.add(bogie);
      for (const wo of [-0.95, 0.95]) {
        const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, w * 0.66, 12), wheelSteelMat);
        ax.rotation.z = Math.PI / 2; ax.position.set(0, 0.42, zCenter + bo + wo); parent.add(ax);
      }
    }
  };
  const addRoofPods = (parent: THREE.Group, zCenter: number) => {
    // Sleek flat beveled metallic HVAC units (realistic modern coach roofs!)
    for (const oz of [-3.6, 3.6]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.24, 3.2), roofMat);
      pod.position.set(0, 0.68 + h + 0.14, zCenter + oz); parent.add(pod);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 2.5), underMat);
      vent.position.set(0, 0.68 + h + 0.26, zCenter + oz); parent.add(vent);
    }
  };

  // Contact shadow underneath full train
  const trainShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 0.6, totalLen + 1.0),
    new THREE.MeshBasicMaterial({ color: '#080c12', transparent: true, opacity: 0.48, depthWrite: false })
  );
  trainShadow.rotation.x = -Math.PI / 2;
  trainShadow.position.set(0, 0.04, -totalLen * 0.5 + 1.8);
  g.add(trainShadow);

  const loco = new THREE.Group();
  const locoShell = new THREE.Mesh(coachGeo, bodyMat);
  locoShell.position.set(0, 0.68, -coachLen * 0.5); locoShell.castShadow = true; loco.add(locoShell);

  [-w * 0.5 - 0.055, w * 0.5 + 0.055].forEach((sx, idx) => {
    const p = new THREE.Mesh(panelGeo, sideMat);
    p.position.set(sx, 2.02, -coachLen * 0.5); p.rotation.y = idx === 0 ? -Math.PI / 2 : Math.PI / 2; loco.add(p);
  });

  if (isVande) {
    const noseShape = new THREE.Shape();
    noseShape.moveTo(0, 0.7); noseShape.quadraticCurveTo(2.4, 0.75, 2.75, 1.22);
    noseShape.quadraticCurveTo(2.22, 2.42, 0.5, 3.58); noseShape.lineTo(0, 3.88); noseShape.closePath();
    const noseGeo = new THREE.ExtrudeGeometry(noseShape, { depth: w - 0.18, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 4 });
    noseGeo.rotateY(-Math.PI / 2); noseGeo.translate((w - 0.18) * 0.5, 0, 0);
    const nose = new THREE.Mesh(noseGeo, bodyMat); nose.castShadow = true; loco.add(nose);

    const s1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, w - 0.24, 6, 12), accentMat);
    s1.rotation.z = Math.PI / 2; s1.position.set(0, 1.56, 2.28); loco.add(s1);
    const s2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, w - 0.34, 6, 12), blueStripeMat);
    s2.rotation.z = Math.PI / 2; s2.position.set(0, 1.32, 2.46); loco.add(s2);

    const visor = new THREE.Mesh(new THREE.SphereGeometry(1.16, 16, 10), glassMat);
    visor.scale.set(1.1, 0.62, 0.6); visor.position.set(0, 2.76, 1.3); visor.rotation.x = 0.28; loco.add(visor);
    [-0.86, 0.86].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 6, 10), headlightMat);
      hl.rotation.z = Math.PI / 2; hl.position.set(hx, 1.72, 2.18); loco.add(hl);
    });
  } else {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.24, 0.65), roofMat);
    brow.position.set(0, 3.42, 0.28); loco.add(brow);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.48, 0.38), accentMat);
    beam.position.set(0, 0.85, 0.16); loco.add(beam);
    [-1.02, 1.02].forEach((bx) => {
      const buf = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 10), wheelSteelMat);
      buf.rotation.x = Math.PI / 2; buf.position.set(bx, 0.85, 0.42); loco.add(buf);
    });
    const cow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.42, 0.36), underMat);
    cow.position.set(0, 0.42, 0.24); loco.add(cow);
    [-0.68, 0.68].forEach((wx) => {
      const wPane = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 0.1), glassMat);
      wPane.position.set(wx, 2.86, 0.08); loco.add(wPane);
    });
    const frontBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.32, 0.14), accentMat);
    frontBand.position.set(0, 1.85, 0.07); loco.add(frontBand);
    [-0.78, 0.78].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14), headlightMat);
      hl.rotation.x = Math.PI / 2; hl.position.set(hx, 1.56, 0.14); loco.add(hl);
    });
    const topHl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 12), headlightMat);
    topHl.rotation.x = Math.PI / 2; topHl.position.set(0, 3.62, 0.12); loco.add(topHl);
    [-1.12, 1.12].forEach((mx) => {
      const mk = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), markerMat);
      mk.position.set(mx, 2.15, 0.12); loco.add(mk);
    });
  }

  // Soft volumetric warm headlight beam cone projecting along track toward player!
  const beamMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.0, 0.84, 0.48),
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const beamCone = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 2.2, 16, 14, 1, true), beamMat);
  beamCone.rotation.x = Math.PI / 2;
  beamCone.position.set(0, 1.25, isVande ? 10.2 : 8.2);
  loco.add(beamCone);

  const pantoMat = new THREE.MeshStandardMaterial({ color: '#2b313a', metalness: 0.85, roughness: 0.28 });
  const pA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.1), pantoMat);
  pA.position.set(0, 4.18, -4.5); pA.rotation.x = 0.45; loco.add(pA);
  const pB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.1), pantoMat);
  pB.position.set(0, 4.9, -4.3); pB.rotation.x = -0.45; loco.add(pB);
  const pBar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 0.2), pantoMat);
  pBar.position.set(0, 5.42, -4.6); loco.add(pBar);

  addBogies(loco, -coachLen * 0.5);
  addRoofPods(loco, -coachLen * 0.5);
  g.add(loco);

  for (let c = 1; c <= coachCount; c++) {
    const zCenter = -c * (coachLen + gap) - coachLen * 0.5;
    const coach = new THREE.Mesh(coachGeo, bodyMat);
    coach.position.set(0, 0.68, zCenter); coach.castShadow = true; g.add(coach);
    [-w * 0.5 - 0.055, w * 0.5 + 0.055].forEach((sx, idx) => {
      const p = new THREE.Mesh(panelGeo, sideMat);
      p.position.set(sx, 2.02, zCenter); p.rotation.y = idx === 0 ? -Math.PI / 2 : Math.PI / 2; g.add(p);
    });
    const gangway = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, h * 0.72, gap + 0.22), underMat);
    gangway.position.set(0, 0.68 + h * 0.4, zCenter + coachLen * 0.5 + gap * 0.5); g.add(gangway);
    addBogies(g, zCenter);
    addRoofPods(g, zCenter);
  }

  // Animated glowing chevron warning lane ahead of oncoming train (clean, zero ugly flat pink box!)
  const warnMat = new THREE.MeshBasicMaterial({
    map: warningTex,
    transparent: true,
    opacity: 0.75,
    depthWrite: false
  });
  const warningStrip = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 36), warnMat);
  warningStrip.rotation.x = -Math.PI / 2;
  warningStrip.position.set(0, 0.125, 20);
  g.add(warningStrip);

  return { group: g, length: totalLen };
}

export function buildIndianSubwayWorld(spline: TrackSpline, tex: PBRTextureSet): IndianSubwayWorld {
  const group = new THREE.Group();
  const segs = 220;

  // Individual single-track ballast beds so concrete PSC sleepers & clips align EXACTLY under rails!
  const ballastMat = new THREE.MeshStandardMaterial({
    map: tex.ballastAlbedo, normalMap: tex.ballastNormal, normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.94, metalness: 0.04
  });
  const subBallastMat = new THREE.MeshStandardMaterial({ color: '#2b2724', roughness: 0.98 });
  // Monsoon-damp asphalt road with subtle golden sky reflection!
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: tex.asphaltAlbedo, normalMap: tex.asphaltNormal, normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.36, metalness: 0.22, envMapIntensity: 1.85
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: tex.concreteAlbedo, normalMap: tex.concreteNormal, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.84
  });
  // Realistic two-tone steel rail profile: dark weathered web base + narrow gleaming top head!
  const railBaseMat = new THREE.MeshStandardMaterial({ color: '#3b4048', roughness: 0.72, metalness: 0.65 });
  const railHeadMat = new THREE.MeshStandardMaterial({ color: '#b4c0cc', roughness: 0.18, metalness: 0.96, envMapIntensity: 2.1 });

  function buildStrip(xL: number, xR: number, yOff: number, mat: THREE.Material): THREE.Mesh {
    const pts: number[] = [], uvs: number[] = [], idx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const s = (i / segs) * SUBWAY_TOTAL;
      const f = spline.getFrame(s);
      const pL = f.pos.clone().addScaledVector(f.right, xL).addScaledVector(f.up, yOff);
      const pR = f.pos.clone().addScaledVector(f.right, xR).addScaledVector(f.up, yOff);
      pts.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
      uvs.push(0, i / segs, 1, i / segs);
      if (i < segs) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; return mesh;
  }

  // Dark shoulder base under all 4 rail tracks
  group.add(buildStrip(-8.6, 8.6, -0.02, subBallastMat));
  // 4 perfectly aligned broad-gauge track beds
  for (const tx of RAIL_TRACK_XS) {
    group.add(buildStrip(tx - 1.82, tx + 1.82, 0.0, ballastMat));
  }
  const sidewalkTex = tex.concreteAlbedo.clone();
  sidewalkTex.needsUpdate = true;
  sidewalkTex.wrapS = sidewalkTex.wrapT = THREE.RepeatWrapping;
  sidewalkTex.repeat.set(1, 95);
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: sidewalkTex, roughness: 0.86, color: '#d0d2d6'
  });
  // Damp reflective flanking asphalt roads + crisp tiled concrete footpaths
  group.add(buildStrip(-13.8, -8.5, 0.04, asphaltMat));
  group.add(buildStrip(8.5, 13.8, 0.04, asphaltMat));
  group.add(buildStrip(-18.2, -13.8, 0.45, sidewalkMat));
  group.add(buildStrip(13.8, 18.2, 0.45, sidewalkMat));

  // Realistic steel rails + overhead catenary contact wire + messenger wire
  const wireMat = new THREE.MeshBasicMaterial({ color: '#262d36' });
  for (const tx of RAIL_TRACK_XS) {
    for (const ro of [-0.84, 0.84]) {
      group.add(buildStrip(tx + ro - 0.085, tx + ro + 0.085, 0.06, railBaseMat));
      group.add(buildStrip(tx + ro - 0.042, tx + ro + 0.042, 0.105, railHeadMat));
    }
    group.add(buildStrip(tx - 0.018, tx + 0.018, 5.55, wireMat));
    group.add(buildStrip(tx - 0.012, tx + 0.012, 6.08, wireMat));
  }

  // Crisp yellow-and-black painted Indian concrete road kerbs
  const curbCanvas = document.createElement('canvas'); curbCanvas.width = 128; curbCanvas.height = 64;
  const cc = curbCanvas.getContext('2d')!;
  cc.fillStyle = '#f2bc1b'; cc.fillRect(0, 0, 128, 64); cc.fillStyle = '#181c22'; cc.fillRect(0, 0, 64, 64);
  const curbTex = new THREE.CanvasTexture(curbCanvas);
  curbTex.wrapS = curbTex.wrapT = THREE.RepeatWrapping; curbTex.repeat.set(1, 220); curbTex.colorSpace = THREE.SRGBColorSpace;
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.65 });
  group.add(buildStrip(-8.72, -8.34, 0.1, curbMat));
  group.add(buildStrip(8.34, 8.72, 0.1, curbMat));

  // Shared materials for gantries, lamps, signals, billboards, neem trees & buildings
  const trussMat = new THREE.MeshStandardMaterial({
    map: tex.steelTruss, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.78
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#586472', roughness: 0.42, metalness: 0.76 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: '#2b323b', roughness: 0.48, metalness: 0.8 });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.0) });
  const greenSigMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 2.8, 0.7) });
  const redSigMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 0.35, 0.25) });
  const facadeMats = [tex.facadeOchre, tex.facadeTerracotta, tex.facadeTeal].map(
    (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0.05 })
  );
  const roofCapMat = new THREE.MeshStandardMaterial({ color: '#7d858e', roughness: 0.88 });
  const waterTankMat = new THREE.MeshStandardMaterial({ color: '#14181e', roughness: 0.42 });
  const neemMat = new THREE.MeshStandardMaterial({
    map: tex.neemFoliage, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.86
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3520', roughness: 0.94 });
  const billboardMats = [
    new THREE.MeshStandardMaterial({ map: tex.billboardMetro, roughness: 0.4, emissive: '#142a4a', emissiveIntensity: 0.14 }),
    new THREE.MeshStandardMaterial({ map: tex.billboardChai, roughness: 0.4, emissive: '#4a1b08', emissiveIntensity: 0.14 })
  ];

  // Animated scrolling warning chevron texture shared across trains
  const warnTex = tex.warningChevron.clone();
  warnTex.needsUpdate = true;
  warnTex.wrapS = THREE.ClampToEdgeWrapping;
  warnTex.wrapT = THREE.RepeatWrapping;
  warnTex.repeat.set(1, 3);

  for (let s = 30; s < SUBWAY_TOTAL; s += 42) {
    // Clean OHE steel portal gantry spanning all 4 tracks (slim columns right on curb!)
    const gantry = new THREE.Group();
    [-8.55, 8.55].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.75, 0.32), steelMat);
      col.position.set(px, 3.38, 0); col.castShadow = true; gantry.add(col);
      // Concrete plinth collar at base
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.45, 0.54), concreteMat);
      plinth.position.set(px, 0.22, 0); gantry.add(plinth);
    });
    const truss = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 0.86), trussMat);
    truss.position.set(0, 6.22, 0); gantry.add(truss);
    // Steel top & bottom I-beam chords framing the lattice
    for (const cy of [5.8, 6.64]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.1, 0.2), darkSteelMat);
      beam.position.set(0, cy, 0); gantry.add(beam);
    }
    // Hanging porcelain insulators above every track
    for (const tx of RAIL_TRACK_XS) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 8), darkSteelMat);
      ins.position.set(tx, 5.65, 0); gantry.add(ins);
    }
    // Alternate commercial billboards atop gantries
    if ((Math.floor(s / 42) % 3) === 1 && s > 90) {
      const bb = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.9, 0.18), billboardMats[(Math.floor(s / 42)) % 2]);
      bb.position.set(0, 7.65, 0); gantry.add(bb);
    }
    spline.place(gantry, s, 0, 0);
    group.add(gantry);

    // Trackside railway signal mast every 2nd gantry
    if ((Math.floor(s / 42) % 2) === 0) {
      const sig = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 8), darkSteelMat);
      post.position.y = 2.2; sig.add(post);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.9, 0.22), darkSteelMat);
      box.position.y = 4.2; sig.add(box);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 6),
        (Math.floor(s / 42) % 4 === 0) ? greenSigMat : redSigMat
      );
      lamp.position.set(0, 4.34, 0.14); sig.add(lamp);
      spline.place(sig, s + 2, -8.1, 0);
      group.add(sig);
    }

    [-1, 1].forEach((side) => {
      // Warm street lamp arching over outer asphalt road
      const lampPost = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 6.2, 8), steelMat);
      pole.position.y = 3.1; lampPost.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.08), steelMat);
      arm.position.set(-side * 1.0, 6.1, 0); lampPost.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.22), lampGlowMat);
      head.position.set(-side * 1.9, 6.02, 0); lampPost.add(head);
      spline.place(lampPost, s + 20, side * 14.1, 0.45);
      group.add(lampPost);

      // Lush alpha-cutout neem tree
      const tree = makeNeemTree(neemMat, trunkMat, 0.95 + ((s + side) % 3) * 0.15);
      spline.place(tree, s + 12, side * 16.0, 0.45);
      group.add(tree);

      // Varied vibrant Indian city buildings with rooftop parapets, Sintex tanks & antennas
      const bw = 11 + ((s * 7 + side * 3) % 7);
      const bh = 12 + ((s * 13 + side * 5) % 18);
      const bd = 15 + ((s * 9) % 8);
      const fMat = facadeMats[(Math.floor(s / 42) + (side > 0 ? 1 : 0)) % facadeMats.length];
      const bg = new THREE.Group();
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bd),
        [fMat, fMat, roofCapMat, roofCapMat, fMat, fMat]
      );
      bldg.position.y = bh * 0.5; bldg.castShadow = true; bg.add(bldg);
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.35, 0.65, bd + 0.35), roofCapMat);
      parapet.position.y = bh + 0.32; bg.add(parapet);

      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.45, 12), waterTankMat);
      tank.position.set(side > 0 ? -bw * 0.26 : bw * 0.26, bh + 1.05, (s % 4) - 2);
      bg.add(tank);

      // Rooftop hoarding billboard on occasional buildings facing track
      if ((Math.floor(s / 42) + (side > 0 ? 1 : 0)) % 3 === 0) {
        const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.8, 7.2), billboardMats[(Math.floor(s / 42)) % 2]);
        sign.position.set(side > 0 ? -bw * 0.48 : bw * 0.48, bh + 2.1, 0);
        bg.add(sign);
      }

      spline.place(bg, s + 8, side * (22.5 + bw * 0.5), 0);
      group.add(bg);
    });
  }

  // Indian Railway Stations (DADAR JN. & RAJIV CHOWK)
  [
    { s: 320, tex: tex.stationDadar },
    { s: 720, tex: tex.stationRajiv }
  ].forEach((st) => {
    const boardMat = new THREE.MeshStandardMaterial({ map: st.tex, roughness: 0.45 });
    [-15.6, 15.6].forEach((px) => {
      const canopy = new THREE.Group();
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.45, 28), new THREE.MeshStandardMaterial({ color: '#144c99', roughness: 0.38, metalness: 0.32 }));
      roof.position.y = 5.4; roof.castShadow = true; canopy.add(roof);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.22, 28), new THREE.MeshStandardMaterial({ color: '#f07014', roughness: 0.34 }));
      strip.position.y = 5.14; canopy.add(strip);
      [-10, 0, 10].forEach((pz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.2, 10), steelMat);
        col.position.set(0, 2.6, pz); canopy.add(col);
      });
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 5.4), boardMat);
      board.position.set(px < 0 ? 2.3 : -2.3, 4.3, 0); canopy.add(board);
      spline.place(canopy, st.s, px, 0.45); group.add(canopy);
    });
  });

  // Concrete Metro Flyover Bridges crossing overhead
  for (const bs of [220, 490, 760, 950]) {
    const bridge = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(36, 1.9, 8.8), concreteMat);
    deck.position.y = 9.2; deck.castShadow = true; bridge.add(deck);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(36.1, 0.46, 8.95), new THREE.MeshStandardMaterial({ color: '#0f4aa6', roughness: 0.36 }));
    stripe.position.y = 8.65; bridge.add(stripe);
    [-15.2, 15.2].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.7, 9.4, 2.8), concreteMat);
      pier.position.set(px, 4.7, 0); bridge.add(pier);
    });
    spline.place(bridge, bs, 0, 0); group.add(bridge);
  }

  // Start / Checkpoints / Finish Gates
  const makeGate = (colorHex: string, label: string, checker = false) => {
    const g = new THREE.Group();
    [-14.3, 14.3].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 8.9, 12), steelMat);
      p.position.set(px, 4.45, 0); g.add(p);
    });
    let bannerMat: THREE.MeshStandardMaterial;
    if (checker) {
      bannerMat = new THREE.MeshStandardMaterial({ map: tex.finishCheck, roughness: 0.7, side: THREE.DoubleSide });
    } else {
      const c = document.createElement('canvas'); c.width = 512; c.height = 64;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = colorHex; ctx.fillRect(0, 0, 512, 64);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(label, 256, 42);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      bannerMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, side: THREE.DoubleSide });
    }
    const banner = new THREE.Mesh(new THREE.BoxGeometry(29.2, 1.18, 0.24), bannerMat);
    banner.position.y = 8.65; g.add(banner);
    const flagMat = new THREE.MeshStandardMaterial({ color: colorHex, side: THREE.DoubleSide });
    return { group: g, bannerMat, flagMat };
  };

  const startGate = makeGate('#ed7418', 'MUMBAI • DELHI EXPRESS');
  spline.place(startGate.group, 52, 0, 0); group.add(startGate.group);

  const checkpoints = [360, 700].map((s, id) => {
    const gate = makeGate('#1254b0', `CHECKPOINT ${id + 1}`);
    spline.place(gate.group, s, 0, 0); group.add(gate.group);
    return { id, s, reached: false, bannerMat: gate.bannerMat, flagMat: gate.flagMat };
  });

  const finishGate = makeGate('#ffffff', 'FINISH', true);
  spline.place(finishGate.group, SUBWAY_LENGTH, 0, 0); group.add(finishGate.group);

  // Boost Ramps placed cleanly on flanking asphalt roads (clear of gantries & obstacles!)
  const rampSpecs = [
    { s: 120, x: 11.1, w: 3.6, l: 8.2, h: 2.05, vy: 16.5, bs: 50 },
    { s: 252, x: -11.1, w: 3.6, l: 8.2, h: 2.05, vy: 16.8, bs: 51 },
    { s: 414, x: -11.1, w: 3.6, l: 8.2, h: 2.05, vy: 17.0, bs: 52 },
    { s: 564, x: 11.1, w: 3.6, l: 8.2, h: 2.1, vy: 17.4, bs: 53 },
    { s: 740, x: -11.1, w: 3.6, l: 8.2, h: 2.1, vy: 17.4, bs: 54 },
    { s: 882, x: 11.1, w: 3.6, l: 8.4, h: 2.15, vy: 17.6, bs: 55 }
  ];
  const ramps: SubwayRamp[] = rampSpecs.map((r) => {
    const m = makeSubwayRampMesh(tex, r.w, r.l, r.h);
    spline.place(m, r.s, r.x, 0); group.add(m);
    return { s: r.s, x: r.x, halfW: r.w * 0.56, length: r.l, height: r.h, launchVy: r.vy, boostSpeed: r.bs, triggered: false };
  });

  // Obstacles positioned away from gantry masts (gantries at 30, 72, 114, 156, 198, 240...)
  const obstacleSpecs: { type: 'auto' | 'barricade' | 'block' | 'gate'; s: number; x: number }[] = [
    { type: 'auto', s: 92, x: -11.2 },
    { type: 'barricade', s: 144, x: 11.2 },
    { type: 'gate', s: 178, x: 2.0 },
    { type: 'auto', s: 222, x: 11.2 },
    { type: 'block', s: 280, x: -11.2 },
    { type: 'barricade', s: 330, x: -11.0 },
    { type: 'gate', s: 382, x: -2.0 },
    { type: 'auto', s: 396, x: 11.1 },
    { type: 'block', s: 472, x: -11.2 },
    { type: 'auto', s: 526, x: -11.0 },
    { type: 'gate', s: 586, x: -6.0 },
    { type: 'barricade', s: 608, x: 11.2 },
    { type: 'auto', s: 672, x: 11.2 },
    { type: 'block', s: 786, x: -11.0 },
    { type: 'auto', s: 842, x: -11.2 },
    { type: 'gate', s: 896, x: 2.0 },
    { type: 'barricade', s: 944, x: 11.1 }
  ];
  const obstacles: SubwayObstacle[] = obstacleSpecs.map((o) => {
    let m: THREE.Group, halfW = 0.78, halfL = 1.25, clearH = 1.75;
    if (o.type === 'auto') { m = makeAutoRickshaw(); halfW = 0.72; halfL = 1.3; clearH = 1.72; }
    else if (o.type === 'barricade') { m = makeBarricade(3.0); halfW = 1.45; halfL = 0.4; clearH = 1.05; }
    else if (o.type === 'gate') { m = makeOverheadDuckGate(3.5); halfW = 1.6; halfL = 0.35; clearH = 2.6; }
    else { m = makeConcreteBlock(); halfW = 1.2; halfL = 0.45; clearH = 0.9; }
    spline.place(m, o.s, o.x, 0.04); group.add(m);
    return { s: o.s, x: o.x, halfW, halfL, clearH, type: o.type };
  });

  // Spinning Gold Coin Arcs + Glowing Cyan Magnet Power-Ups!
  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 16);
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshPhysicalMaterial({
    color: '#ffd026', emissive: '#b57200', emissiveIntensity: 0.34, roughness: 0.14, metalness: 0.94, envMapIntensity: 2.0
  });
  const coins: CollectibleCoin[] = [];
  const addCoinLine = (sStart: number, count: number, x: number, y = 0.95, step = 4.2, arcPeak = 0) => {
    for (let i = 0; i < count; i++) {
      const s = sStart + i * step;
      const t = count > 1 ? i / (count - 1) : 0;
      const cy = y + Math.sin(t * Math.PI) * arcPeak;
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      spline.place(mesh, s, x, cy); group.add(mesh);
      coins.push({ mesh, s, x, y: cy, baseS: s, baseX: x, baseY: cy, collected: false });
    }
  };
  addCoinLine(46, 8, 2.0);
  addCoinLine(80, 7, 11.1);
  addCoinLine(116, 7, 11.1, 1.3, 3.8, 3.2);
  addCoinLine(196, 9, -11.1);
  addCoinLine(248, 7, -11.1, 1.3, 3.8, 3.2);
  addCoinLine(352, 8, 6.0);
  addCoinLine(444, 8, -11.1);
  addCoinLine(560, 7, 11.1, 1.3, 3.8, 3.3);
  addCoinLine(642, 9, -2.0);
  addCoinLine(736, 7, -11.1, 1.3, 3.8, 3.2);
  addCoinLine(820, 8, 11.1);
  addCoinLine(918, 9, 2.0);

  const magnets: MagnetPickup[] = [
    { s: 132, x: -2.0 },
    { s: 495, x: 2.0 },
    { s: 805, x: -6.0 }
  ].map((m) => {
    const mesh = makeMagnetMesh();
    spline.place(mesh, m.s, m.x, 1.15); group.add(mesh);
    return { mesh, s: m.s, x: m.x, collected: false };
  });

  // Always-lively oncoming Indian Express, Rajdhani Crimson & Vande Bharat trains!
  // Carefully staggered so near + mid + far trains are ALWAYS visible right ahead of you!
  const initialTrainConfigs: { trackIdx: number; s: number; livery: TrainLivery; coaches: number; speed: number }[] = [
    { trackIdx: 1, s: 86, livery: 'blue', coaches: 2, speed: 20 },
    { trackIdx: 0, s: 128, livery: 'rajdhani', coaches: 2, speed: 23 },
    { trackIdx: 3, s: 162, livery: 'vande', coaches: 2, speed: 26 },
    { trackIdx: 2, s: 238, livery: 'rajdhani', coaches: 2, speed: 25 },
    { trackIdx: 1, s: 315, livery: 'vande', coaches: 2, speed: 28 },
    { trackIdx: 0, s: 385, livery: 'blue', coaches: 2, speed: 24 },
    { trackIdx: 3, s: 455, livery: 'rajdhani', coaches: 2, speed: 27 },
    { trackIdx: 2, s: 530, livery: 'blue', coaches: 2, speed: 25 }
  ];

  const trains: OncomingTrain[] = initialTrainConfigs.map((cfg) => {
    const built = makeIndianTrain(tex, cfg.livery, cfg.coaches, warnTex);
    const warningStrip = built.group.children[built.group.children.length - 1] as THREE.Mesh;
    const x = RAIL_TRACK_XS[cfg.trackIdx];
    spline.place(built.group, cfg.s, x, 0.08);
    group.add(built.group);
    return {
      group: built.group, warningStrip, trackIdx: cfg.trackIdx, x, s: cfg.s,
      length: built.length, speed: cfg.speed, halfW: 1.52, clearH: 3.9,
      hornPlayed: false, passPlayed: false, nearMissGiven: false, jumpBonusGiven: false
    };
  });

  function resetDynamic(playerS: number): void {
    initialTrainConfigs.forEach((cfg, i) => {
      const tr = trains[i];
      // Guarantee exciting trains immediately visible nearby on adjacent lanes!
      tr.s = playerS + cfg.s - 8;
      tr.hornPlayed = false; tr.passPlayed = false; tr.nearMissGiven = false; tr.jumpBonusGiven = false;
      spline.place(tr.group, tr.s, tr.x, 0.08);
    });
    ramps.forEach((r) => { r.triggered = false; });
    coins.forEach((c) => {
      c.collected = false; c.s = c.baseS; c.x = c.baseX; c.y = c.baseY;
      c.mesh.visible = true; spline.place(c.mesh, c.s, c.x, c.y);
    });
    magnets.forEach((m) => { m.collected = false; m.mesh.visible = true; });
    checkpoints.forEach((cp) => {
      cp.reached = false; cp.bannerMat.color.set('#1254b0'); cp.flagMat.color.set('#1254b0');
    });
  }

  function update(dt: number, elapsed: number, playerS: number): void {
    // Scroll chevron arrows cleanly toward player!
    warnTex.offset.y = (elapsed * 1.9) % 1;

    for (const c of coins) {
      if (!c.collected) c.mesh.rotateY(dt * 3.8);
    }
    for (const m of magnets) {
      if (!m.collected) {
        m.mesh.rotateY(dt * 2.8);
        m.mesh.position.y = Math.sin(elapsed * 4) * 0.14 + 1.15;
      }
    }
    const pulse = 0.45 + (Math.sin(elapsed * 9) * 0.5 + 0.5) * 0.42;
    for (let i = 0; i < trains.length; i++) {
      const tr = trains[i];
      tr.s -= tr.speed * dt;
      if (tr.s + tr.length < playerS - 26) {
        // Keep trains densely cycling inside the visible sweet-spot (165m–295m ahead)
        let nextS = playerS + 175 + (i % 4) * 28 + Math.random() * 45;
        // Avoid overlapping another train on the same track
        for (const other of trains) {
          if (other !== tr && other.trackIdx === tr.trackIdx && Math.abs(other.s - nextS) < tr.length + 28) {
            nextS = Math.max(nextS, other.s + other.length + 34);
          }
        }
        tr.s = Math.min(SUBWAY_TOTAL - 12, nextS);
        tr.hornPlayed = false; tr.passPlayed = false; tr.nearMissGiven = false; tr.jumpBonusGiven = false;
      }
      const dist = tr.s - playerS;
      (tr.warningStrip.material as THREE.MeshBasicMaterial).opacity =
        dist < 145 && dist > 2 ? pulse : 0.0;
      spline.place(tr.group, tr.s, tr.x, 0.08);
    }
  }

  return { group, ramps, obstacles, coins, magnets, trains, checkpoints, update, resetDynamic };
}
