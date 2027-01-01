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
  minDuckH?: number; // high overhead barrier you can duck under!
  type: 'auto' | 'barricade' | 'block' | 'gate';
}

export interface CollectibleCoin {
  mesh: THREE.Mesh;
  s: number;
  x: number;
  y: number;
  collected: boolean;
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
  jumpBonusGiven: boolean;
}

export interface IndianSubwayWorld {
  group: THREE.Group;
  ramps: SubwayRamp[];
  obstacles: SubwayObstacle[];
  coins: CollectibleCoin[];
  trains: OncomingTrain[];
  checkpoints: { id: number; s: number; reached: boolean; bannerMat: THREE.MeshStandardMaterial; flagMat: THREE.MeshStandardMaterial }[];
  update(dt: number, elapsed: number, playerS: number): void;
  resetDynamic(playerS: number): void;
}

/**
 * Shared sculpted rounded cross-section for Indian locomotive & passenger coaches
 * (curved arched roof, subtle tumblehome walls, beveled lower skirt — zero raw boxes!).
 */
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
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 8
  });
  geo.translate(0, 0, -length * 0.5);
  return geo;
}

function makeSubwayRampMesh(tex: PBRTextureSet, width: number, length: number, height: number): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(length, 0);
  shape.lineTo(length, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  geo.rotateY(Math.PI / 2);
  geo.translate(-width / 2, 0, length / 2);
  const sideMat = new THREE.MeshStandardMaterial({ color: '#8a6518', roughness: 0.55, metalness: 0.35 });
  const side = new THREE.Mesh(geo, sideMat);
  side.castShadow = true; side.receiveShadow = true; g.add(side);

  const slopeLen = Math.hypot(length, height);
  const angle = Math.atan2(height, length);
  const deckMat = new THREE.MeshStandardMaterial({
    map: tex.rampAlbedo,
    normalMap: tex.rampNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    emissive: '#4d2e00',
    emissiveIntensity: 0.14,
    roughness: 0.42,
    metalness: 0.2
  });
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.14, slopeLen + 0.06), deckMat);
  deck.position.set(0, height * 0.5 + 0.04, 0);
  deck.rotation.x = -Math.PI / 2 + angle;
  g.add(deck);

  const railMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.35, 0.28) });
  [-width / 2 + 0.08, width / 2 - 0.08].forEach((rx) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, slopeLen - 0.3), railMat);
    b.position.set(rx, height * 0.5 + 0.2, 0); b.rotation.x = angle; g.add(b);
  });
  return g;
}

function makeAutoRickshaw(): THREE.Group {
  const g = new THREE.Group();
  const matGreen = new THREE.MeshPhysicalMaterial({ color: '#147a3c', roughness: 0.32, metalness: 0.2, clearcoat: 0.8 });
  const matYellow = new THREE.MeshPhysicalMaterial({ color: '#f0c020', roughness: 0.34, metalness: 0.15, clearcoat: 0.7 });
  const matRoof = new THREE.MeshStandardMaterial({ color: '#1d2229', roughness: 0.82 });
  const matTire = new THREE.MeshStandardMaterial({ color: '#16181d', roughness: 0.92 });
  const matGlass = new THREE.MeshPhysicalMaterial({ color: '#9ed2e6', roughness: 0.08, transparent: true, opacity: 0.72, clearcoat: 1.0 });

  // Rounded front apron & curved body
  const base = new THREE.Mesh(new THREE.CapsuleGeometry(0.68, 1.3, 8, 14), matGreen);
  base.rotation.x = Math.PI / 2; base.scale.set(1.0, 1.0, 0.58); base.position.y = 0.62; base.castShadow = true; g.add(base);
  const cabin = new THREE.Mesh(new THREE.CapsuleGeometry(0.65, 1.0, 8, 14), matYellow);
  cabin.rotation.x = Math.PI / 2; cabin.scale.set(1.02, 1.0, 0.62); cabin.position.set(0, 1.15, 0.15); cabin.castShadow = true; g.add(cabin);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 2.05, 14, 1, false, 0, Math.PI), matRoof);
  roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.set(1.0, 0.42, 1.02); roof.position.set(0, 1.48, 0.14); g.add(roof);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.08), matGlass);
  glass.position.set(0, 1.32, -0.84); glass.rotation.x = 0.16; g.add(glass);

  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.3, 0.2) });
  [-0.45, 0.45].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), tailMat);
    tl.position.set(tx, 0.82, 1.24); g.add(tl);
  });
  [[0, -1.04], [-0.66, 0.82], [0.66, 0.82]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 16), matTire);
    w.rotation.y = Math.PI / 2; w.position.set(wx, 0.28, wz); w.castShadow = true; g.add(w);
  });
  return g;
}

function makeBarricade(width = 3.2): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d93025'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#f4f6f8';
  for (let x = -64; x < 320; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 32, 0); ctx.lineTo(x + 8, 64); ctx.lineTo(x - 24, 64); ctx.closePath(); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.BoxGeometry(width, 0.56, 0.16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
  board.position.y = 0.78; board.castShadow = true; g.add(board);
  const legMat = new THREE.MeshStandardMaterial({ color: '#333a44', roughness: 0.5, metalness: 0.65 });
  [-width * 0.4, width * 0.4].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.9, 8), legMat);
    leg.position.set(lx, 0.45, 0); leg.castShadow = true; g.add(leg);
  });
  return g;
}

function makeOverheadDuckGate(width = 3.6): THREE.Group {
  // Subway Surfers high sign barrier: swipe down to tuck underneath!
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#144b96'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#f5c84b'; ctx.fillRect(0, 0, 256, 10); ctx.fillRect(0, 54, 256, 10);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('▼  DUCK  ▼', 128, 42);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;

  const poleMat = new THREE.MeshStandardMaterial({ color: '#cfd6de', metalness: 0.7, roughness: 0.35 });
  [-width / 2, width / 2].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.0, 10), poleMat);
    p.position.set(px, 1.5, 0); p.castShadow = true; g.add(p);
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.95, 0.16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }));
  sign.position.y = 2.02; sign.castShadow = true; g.add(sign);
  return g;
}

function makeConcreteBlock(): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f0bc1e'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1a1d22';
  for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 32, 64);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const shape = new THREE.Shape();
  shape.moveTo(-1.3, 0); shape.lineTo(1.3, 0); shape.lineTo(1.12, 0.85); shape.lineTo(-1.12, 0.85); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  geo.translate(0, 0, -0.35);
  const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  b.castShadow = true; g.add(b);
  return g;
}

/**
 * Sculpted Realistic Indian Express (WAP-7) & Vande Bharat Bullet Train!
 * - Arched rounded coach roofs, beveled skirts, aerodynamic bullet nose
 * - Recessed dark wrap-around windshield, red buffer beam + cylindrical buffers
 * - Visible steel bogie frames & spinning wheel pairs, black accordion gangway connectors
 * - Rooftop AC units, diamond pantograph reaching overhead wire
 * - Balanced crisp LED twin headlights (no blinding fog washout!)
 */
function makeIndianTrain(tex: PBRTextureSet, isVandeBharat: boolean, coachCount: number): { group: THREE.Group; length: number } {
  const g = new THREE.Group();
  const coachLen = 14.5;
  const gap = 0.65;
  const w = 3.0;
  const h = 3.15;
  const totalLen = coachLen * (coachCount + 1) + gap * coachCount + 1.8;

  const sideMat = new THREE.MeshPhysicalMaterial({
    map: isVandeBharat ? tex.vandeBharatSide : tex.indianCoachBlue,
    roughness: isVandeBharat ? 0.22 : 0.38,
    metalness: isVandeBharat ? 0.38 : 0.26,
    clearcoat: isVandeBharat ? 0.92 : 0.45,
    envMapIntensity: 1.5
  });
  const bodyColor = isVandeBharat ? '#eef2f6' : '#184b9c';
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: isVandeBharat ? 0.24 : 0.36,
    metalness: 0.3,
    clearcoat: isVandeBharat ? 0.9 : 0.5,
    envMapIntensity: 1.5
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isVandeBharat ? '#ef7014' : '#e03926',
    roughness: 0.38,
    metalness: 0.18
  });
  const blueStripeMat = new THREE.MeshStandardMaterial({ color: '#1455b2', roughness: 0.4 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: isVandeBharat ? '#b8c1cb' : '#646d78',
    roughness: 0.5,
    metalness: 0.48
  });
  const underMat = new THREE.MeshStandardMaterial({ color: '#1c1f25', roughness: 0.88, metalness: 0.35 });
  const wheelSteelMat = new THREE.MeshStandardMaterial({ color: '#9ca6b2', roughness: 0.32, metalness: 0.88 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#101d2e',
    roughness: 0.06,
    metalness: 0.82,
    clearcoat: 1.0,
    envMapIntensity: 2.0
  });
  // Crisp balanced HDR LED headlights (bright & unmistakable, zero screen white-out!)
  const headlightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.5) });
  const markerMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.15, 0.2) });

  const coachGeo = createRoundedCoachGeometry(w, h, coachLen);

  // Helper: add steel bogies + visible wheelsets under each car
  const addBogies = (parent: THREE.Group, zCenter: number) => {
    for (const bo of [-4.4, 4.4]) {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.36, 2.9), underMat);
      bogie.position.set(0, 0.44, zCenter + bo);
      parent.add(bogie);
      for (const wo of [-0.95, 0.95]) {
        const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, w * 0.66, 12), wheelSteelMat);
        ax.rotation.z = Math.PI / 2;
        ax.position.set(0, 0.42, zCenter + bo + wo);
        parent.add(ax);
      }
    }
  };

  // Helper: curved roof AC pod units
  const addRoofPods = (parent: THREE.Group, zCenter: number) => {
    for (const oz of [-3.6, 3.6]) {
      const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.8, 6, 10), roofMat);
      pod.rotation.x = Math.PI / 2;
      pod.scale.set(1.6, 0.42, 1.0);
      pod.position.set(0, 0.68 + h + 0.14, zCenter + oz);
      parent.add(pod);
    }
  };

  // Lead Locomotive / Cab Car (nose faces +Z directly toward player!)
  const loco = new THREE.Group();
  const locoShell = new THREE.Mesh(coachGeo, bodyMat);
  locoShell.position.set(0, 0.68, -coachLen * 0.5);
  locoShell.castShadow = true;
  loco.add(locoShell);

  // Textured side window skin panels neatly overlaid on left/right faces
  const panelGeo = new THREE.PlaneGeometry(coachLen - 0.8, 2.1);
  [-w * 0.5 - 0.055, w * 0.5 + 0.055].forEach((sx, idx) => {
    const p = new THREE.Mesh(panelGeo, sideMat);
    p.position.set(sx, 2.02, -coachLen * 0.5);
    p.rotation.y = idx === 0 ? -Math.PI / 2 : Math.PI / 2;
    loco.add(p);
  });

  if (isVandeBharat) {
    // Sculpted aerodynamic bullet nose cone
    const noseShape = new THREE.Shape();
    noseShape.moveTo(0, 0.7);
    noseShape.quadraticCurveTo(2.4, 0.75, 2.7, 1.2);
    noseShape.quadraticCurveTo(2.2, 2.4, 0.5, 3.55);
    noseShape.lineTo(0, 3.85);
    noseShape.closePath();
    const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
      depth: w - 0.2,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 4
    });
    noseGeo.rotateY(-Math.PI / 2);
    noseGeo.translate((w - 0.2) * 0.5, 0, 0);
    const nose = new THREE.Mesh(noseGeo, bodyMat);
    nose.castShadow = true;
    loco.add(nose);

    // Bold Saffron & Blue wrapping nose speed stripes
    const s1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, w - 0.25, 6, 12), accentMat);
    s1.rotation.z = Math.PI / 2;
    s1.position.set(0, 1.56, 2.25);
    loco.add(s1);

    const s2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, w - 0.35, 6, 12), blueStripeMat);
    s2.rotation.z = Math.PI / 2;
    s2.position.set(0, 1.32, 2.42);
    loco.add(s2);

    // Dark curved bullet windshield
    const visor = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 10), glassMat);
    visor.scale.set(1.1, 0.62, 0.6);
    visor.position.set(0, 2.75, 1.28);
    visor.rotation.x = 0.28;
    loco.add(visor);

    // Crisp recessed twin LED headlights
    [-0.86, 0.86].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.28, 6, 10), headlightMat);
      hl.rotation.z = Math.PI / 2;
      hl.position.set(hx, 1.72, 2.15);
      loco.add(hl);
    });
  } else {
    // Classic WAP-7 Indian Express Locomotive Cab face
    const brow = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.24, 0.65), roofMat);
    brow.position.set(0, 3.38, 0.28); loco.add(brow);

    // Red-and-cream buffer beam + cylindrical steel buffers + central coupler!
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.48, 0.38), accentMat);
    beam.position.set(0, 0.85, 0.16); loco.add(beam);
    [-1.02, 1.02].forEach((bx) => {
      const buf = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 10), wheelSteelMat);
      buf.rotation.x = Math.PI / 2; buf.position.set(bx, 0.85, 0.42); loco.add(buf);
    });
    const cow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.4, 0.35), underMat);
    cow.position.set(0, 0.42, 0.24); loco.add(cow);

    // Twin framed cab windshields
    [-0.68, 0.68].forEach((wx) => {
      const wPane = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.1), glassMat);
      wPane.position.set(wx, 2.86, 0.08); loco.add(wPane);
    });

    // Iconic crimson front stripe + twin warm projector headlights + marker lights
    const frontBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.32, 0.14), accentMat);
    frontBand.position.set(0, 1.85, 0.07); loco.add(frontBand);

    [-0.78, 0.78].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 14), headlightMat);
      hl.rotation.x = Math.PI / 2; hl.position.set(hx, 1.56, 0.14); loco.add(hl);
    });
    const topHl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 12), headlightMat);
    topHl.rotation.x = Math.PI / 2; topHl.position.set(0, 3.6, 0.12); loco.add(topHl);
    [-1.12, 1.12].forEach((mx) => {
      const mk = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), markerMat);
      mk.position.set(mx, 2.15, 0.12); loco.add(mk);
    });
  }

  // Subtle tight rail headlight spill on ballast directly ahead of nose (NO blinding glare!)
  const spill = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 10.5),
    new THREE.MeshBasicMaterial({
      color: '#ffebb8',
      transparent: true,
      opacity: 0.14,
      depthWrite: false
    })
  );
  spill.rotation.x = -Math.PI / 2;
  spill.position.set(0, 0.12, 6.2);
  loco.add(spill);

  // Roof diamond pantograph reaching toward overhead OHE wire
  const pantoMat = new THREE.MeshStandardMaterial({ color: '#3b424c', metalness: 0.8, roughness: 0.32 });
  const pA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.1), pantoMat);
  pA.position.set(0, 4.18, -4.5); pA.rotation.x = 0.45; loco.add(pA);
  const pB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.1), pantoMat);
  pB.position.set(0, 4.9, -4.3); pB.rotation.x = -0.45; loco.add(pB);
  const pBar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.2), pantoMat);
  pBar.position.set(0, 5.42, -4.6); loco.add(pBar);

  addBogies(loco, -coachLen * 0.5);
  addRoofPods(loco, -coachLen * 0.5);
  g.add(loco);

  // Trailing rounded passenger coaches linked with black flexible accordion gangways!
  for (let c = 1; c <= coachCount; c++) {
    const zCenter = -c * (coachLen + gap) - coachLen * 0.5;
    const coach = new THREE.Mesh(coachGeo, bodyMat);
    coach.position.set(0, 0.68, zCenter);
    coach.castShadow = true;
    g.add(coach);

    [-w * 0.5 - 0.055, w * 0.5 + 0.055].forEach((sx, idx) => {
      const p = new THREE.Mesh(panelGeo, sideMat);
      p.position.set(sx, 2.02, zCenter);
      p.rotation.y = idx === 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(p);
    });

    // Flexible rubber inter-coach gangway bellows
    const gangway = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, h * 0.72, gap + 0.22), underMat);
    gangway.position.set(0, 0.68 + h * 0.4, zCenter + coachLen * 0.5 + gap * 0.5);
    g.add(gangway);

    addBogies(g, zCenter);
    addRoofPods(g, zCenter);
  }

  // Ground warning chevron strip ahead of train on the track for Subway Surfers sightline clarity!
  const warnMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.4, 0.24, 0.12),
    transparent: true,
    opacity: 0.45,
    depthWrite: false
  });
  const warningStrip = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 46), warnMat);
  warningStrip.rotation.x = -Math.PI / 2;
  warningStrip.position.set(0, 0.12, 24);
  g.add(warningStrip);

  return { group: g, length: totalLen };
}

export function buildIndianSubwayWorld(spline: TrackSpline, tex: PBRTextureSet): IndianSubwayWorld {
  const group = new THREE.Group();
  const segs = 220;

  const ballastMat = new THREE.MeshStandardMaterial({
    map: tex.ballastAlbedo,
    normalMap: tex.ballastNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.92,
    metalness: 0.04
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: tex.asphaltAlbedo,
    normalMap: tex.asphaltNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.74,
    metalness: 0.08,
    envMapIntensity: 1.15
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: tex.concreteAlbedo,
    normalMap: tex.concreteNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.86
  });
  const railSteelMat = new THREE.MeshStandardMaterial({
    color: '#d4dde6',
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.85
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

  group.add(buildStrip(-8.5, 8.5, 0.0, ballastMat));
  group.add(buildStrip(-13.8, -8.5, 0.04, asphaltMat));
  group.add(buildStrip(8.5, 13.8, 0.04, asphaltMat));
  group.add(buildStrip(-18.2, -13.8, 0.45, concreteMat));
  group.add(buildStrip(13.8, 18.2, 0.45, concreteMat));

  const wireMat = new THREE.MeshBasicMaterial({ color: '#383e46' });
  for (const tx of RAIL_TRACK_XS) {
    for (const ro of [-0.84, 0.84]) {
      group.add(buildStrip(tx + ro - 0.06, tx + ro + 0.06, 0.095, railSteelMat));
    }
    group.add(buildStrip(tx - 0.022, tx + 0.022, 5.5, wireMat));
  }

  const curbCanvas = document.createElement('canvas'); curbCanvas.width = 128; curbCanvas.height = 64;
  const cc = curbCanvas.getContext('2d')!;
  cc.fillStyle = '#f0bc1e'; cc.fillRect(0, 0, 128, 64);
  cc.fillStyle = '#1b1e24'; cc.fillRect(0, 0, 64, 64);
  const curbTex = new THREE.CanvasTexture(curbCanvas);
  curbTex.wrapS = curbTex.wrapT = THREE.RepeatWrapping; curbTex.repeat.set(1, 220); curbTex.colorSpace = THREE.SRGBColorSpace;
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.78 });
  group.add(buildStrip(-8.75, -8.32, 0.09, curbMat));
  group.add(buildStrip(8.32, 8.75, 0.09, curbMat));

  // OHE gantries, bright daylight streetlamps & lush roadside urban skyline
  const steelMat = new THREE.MeshStandardMaterial({ color: '#78828e', roughness: 0.48, metalness: 0.68 });
  const bldgMats = [
    new THREE.MeshStandardMaterial({ color: '#dfd6ca', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#ccd4dc', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#e6cfc0', roughness: 0.88 })
  ];
  const winMat = new THREE.MeshStandardMaterial({ color: '#3b536b', roughness: 0.25, metalness: 0.6 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: '#2e6b36', roughness: 0.88 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c432c', roughness: 0.92 });

  for (let s = 26; s < SUBWAY_TOTAL; s += 38) {
    const gantry = new THREE.Group();
    [-8.6, 8.6].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.38, 6.8, 0.38), steelMat);
      col.position.set(px, 3.4, 0); col.castShadow = true; gantry.add(col);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.38, 0.38), steelMat);
    beam.position.set(0, 6.1, 0); gantry.add(beam);
    spline.place(gantry, s, 0, 0);
    group.add(gantry);

    // Roadside green Indian neem trees & clean daylight city buildings
    [-1, 1].forEach((side) => {
      const tree = new THREE.Group();
      const trk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 3.2, 8), trunkMat);
      trk.position.y = 1.6; tree.add(trk);
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 1), foliageMat);
      canopy.scale.set(1.15, 0.85, 1.15); canopy.position.y = 4.1; canopy.castShadow = true; tree.add(canopy);
      spline.place(tree, s + 14, side * 15.8, 0.45);
      group.add(tree);

      const bw = 11 + ((s * 7 + side * 3) % 8);
      const bh = 12 + ((s * 11 + side * 5) % 18);
      const bd = 15 + ((s * 9) % 10);
      const bg = new THREE.Group();
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bldgMats[(Math.floor(s) + (side > 0 ? 1 : 0)) % bldgMats.length]);
      bldg.position.y = bh * 0.5; bldg.castShadow = true; bg.add(bldg);
      for (let wy = 3.2; wy < bh - 2.2; wy += 3.8) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, bd * 0.68), winMat);
        win.position.set(side > 0 ? -bw * 0.5 - 0.04 : bw * 0.5 + 0.04, wy, 0);
        bg.add(win);
      }
      spline.place(bg, s + 8, side * (24 + bw * 0.5), 0);
      group.add(bg);
    });
  }

  // Metro Flyover Bridges crossing high overhead
  for (const bs of [210, 480, 740, 940]) {
    const bridge = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(36, 2.0, 8.8), concreteMat);
    deck.position.y = 9.0; deck.castShadow = true; bridge.add(deck);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(36.1, 0.34, 8.95), new THREE.MeshStandardMaterial({ color: '#1b5eb2', roughness: 0.4 }));
    stripe.position.y = 8.4; bridge.add(stripe);
    [-15.2, 15.2].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.7, 9.2, 2.8), concreteMat);
      pier.position.set(px, 4.6, 0); bridge.add(pier);
    });
    spline.place(bridge, bs, 0, 0);
    group.add(bridge);
  }

  // Start / Checkpoints / Finish Gates
  const makeGate = (colorHex: string, label: string, checker = false) => {
    const g = new THREE.Group();
    [-13.5, 13.5].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 7.6, 12), steelMat);
      p.position.set(px, 3.8, 0); g.add(p);
    });
    let bannerMat: THREE.MeshStandardMaterial;
    if (checker) {
      bannerMat = new THREE.MeshStandardMaterial({ map: tex.finishCheck, roughness: 0.7, side: THREE.DoubleSide });
    } else {
      const c = document.createElement('canvas'); c.width = 512; c.height = 64;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = colorHex; ctx.fillRect(0, 0, 512, 64);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(label, 256, 44);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      bannerMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, side: THREE.DoubleSide });
    }
    const banner = new THREE.Mesh(new THREE.BoxGeometry(27.6, 1.45, 0.28), bannerMat);
    banner.position.y = 7.25; g.add(banner);
    const flagMat = new THREE.MeshStandardMaterial({ color: colorHex, side: THREE.DoubleSide });
    return { group: g, bannerMat, flagMat };
  };

  const startGate = makeGate('#ed7418', 'INDIAN SUBWAY EXPRESS');
  spline.place(startGate.group, 34, 0, 0); group.add(startGate.group);

  const checkpoints = [360, 700].map((s, id) => {
    const gate = makeGate('#1964c4', `CHECKPOINT ${id + 1}`);
    spline.place(gate.group, s, 0, 0); group.add(gate.group);
    return { id, s, reached: false, bannerMat: gate.bannerMat, flagMat: gate.flagMat };
  });

  const finishGate = makeGate('#ffffff', 'FINISH', true);
  spline.place(finishGate.group, SUBWAY_LENGTH, 0, 0); group.add(finishGate.group);

  // Boost Ramps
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
    spline.place(m, r.s, r.x, 0); group.add(m);
    return { s: r.s, x: r.x, halfW: r.w * 0.56, length: r.l, height: r.h, launchVy: r.vy, boostSpeed: r.bs, triggered: false };
  });

  // Obstacles including Subway Surfers Jumpable Barricades & Duckable Overhead Gates!
  const obstacleSpecs: { type: 'auto' | 'barricade' | 'block' | 'gate'; s: number; x: number }[] = [
    { type: 'auto', s: 98, x: -11.0 },
    { type: 'barricade', s: 124, x: 11.0 },
    { type: 'gate', s: 168, x: 2.0 },
    { type: 'auto', s: 220, x: 11.2 },
    { type: 'block', s: 262, x: -11.0 },
    { type: 'barricade', s: 325, x: -10.6 },
    { type: 'gate', s: 382, x: -2.0 },
    { type: 'auto', s: 392, x: 10.8 },
    { type: 'block', s: 472, x: -11.2 },
    { type: 'auto', s: 524, x: -10.7 },
    { type: 'gate', s: 585, x: -6.0 },
    { type: 'barricade', s: 598, x: 11.0 },
    { type: 'auto', s: 668, x: 11.2 },
    { type: 'block', s: 785, x: -10.8 },
    { type: 'auto', s: 842, x: -11.2 },
    { type: 'gate', s: 895, x: 2.0 },
    { type: 'barricade', s: 942, x: 10.8 }
  ];
  const obstacles: SubwayObstacle[] = obstacleSpecs.map((o) => {
    let m: THREE.Group, halfW = 0.78, halfL = 1.25, clearH = 1.75, minDuckH: number | undefined;
    if (o.type === 'auto') { m = makeAutoRickshaw(); halfW = 0.72; halfL = 1.3; clearH = 1.72; }
    else if (o.type === 'barricade') { m = makeBarricade(3.2); halfW = 1.5; halfL = 0.4; clearH = 1.05; }
    else if (o.type === 'gate') { m = makeOverheadDuckGate(3.6); halfW = 1.65; halfL = 0.35; clearH = 2.6; minDuckH = 1.35; }
    else { m = makeConcreteBlock(); halfW = 1.22; halfL = 0.45; clearH = 0.9; }
    spline.place(m, o.s, o.x, 0.04); group.add(m);
    return { s: o.s, x: o.x, halfW, halfL, clearH, minDuckH, type: o.type };
  });

  // Collectible spinning gold Coin Lines (true Subway Surfers reward & lane guidance!)
  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 16);
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshPhysicalMaterial({
    color: '#ffcf2c',
    emissive: '#8f5d00',
    emissiveIntensity: 0.25,
    roughness: 0.16,
    metalness: 0.92,
    envMapIntensity: 1.8
  });

  const coins: CollectibleCoin[] = [];
  const addCoinLine = (sStart: number, count: number, x: number, y = 0.95, step = 4.2, arcPeak = 0) => {
    for (let i = 0; i < count; i++) {
      const s = sStart + i * step;
      const t = count > 1 ? i / (count - 1) : 0;
      const cy = y + Math.sin(t * Math.PI) * arcPeak;
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      spline.place(mesh, s, x, cy);
      group.add(mesh);
      coins.push({ mesh, s, x, y: cy, collected: false });
    }
  };
  addCoinLine(46, 7, 2.0);
  addCoinLine(82, 6, 11.0);
  addCoinLine(134, 7, -2.0, 1.3, 3.8, 3.2);
  addCoinLine(196, 8, -11.0);
  addCoinLine(274, 7, 2.0, 1.3, 3.8, 3.5);
  addCoinLine(352, 7, 6.0);
  addCoinLine(444, 7, -11.0);
  addCoinLine(556, 7, 6.0, 1.3, 3.8, 3.5);
  addCoinLine(642, 8, -2.0);
  addCoinLine(730, 7, -6.0, 1.3, 3.8, 3.4);
  addCoinLine(820, 7, 11.0);
  addCoinLine(918, 8, 2.0);

  // Oncoming Sculpted Indian Express & Vande Bharat Trains
  const initialTrainConfigs = [
    { trackIdx: 1, s: 185, vande: false, coaches: 2, speed: 20 },
    { trackIdx: 2, s: 290, vande: true, coaches: 2, speed: 26 },
    { trackIdx: 0, s: 380, vande: false, coaches: 2, speed: 22 },
    { trackIdx: 3, s: 470, vande: true, coaches: 2, speed: 28 },
    { trackIdx: 1, s: 580, vande: true, coaches: 2, speed: 24 },
    { trackIdx: 0, s: 685, vande: false, coaches: 2, speed: 23 },
    { trackIdx: 3, s: 760, vande: false, coaches: 2, speed: 25 },
    { trackIdx: 2, s: 860, vande: true, coaches: 2, speed: 29 }
  ];

  const trains: OncomingTrain[] = initialTrainConfigs.map((cfg) => {
    const built = makeIndianTrain(tex, cfg.vande, cfg.coaches);
    const warningStrip = built.group.children[built.group.children.length - 1] as THREE.Mesh;
    const x = RAIL_TRACK_XS[cfg.trackIdx];
    spline.place(built.group, cfg.s, x, 0.08);
    group.add(built.group);
    return {
      group: built.group,
      warningStrip,
      trackIdx: cfg.trackIdx,
      x,
      s: cfg.s,
      length: built.length,
      speed: cfg.speed,
      halfW: 1.52,
      clearH: 3.9,
      hornPlayed: false,
      passPlayed: false,
      jumpBonusGiven: false
    };
  });

  function resetDynamic(playerS: number): void {
    initialTrainConfigs.forEach((cfg, i) => {
      const tr = trains[i];
      tr.s = Math.max(playerS + 140 + (i % 4) * 70, cfg.s);
      tr.hornPlayed = false; tr.passPlayed = false; tr.jumpBonusGiven = false;
      spline.place(tr.group, tr.s, tr.x, 0.08);
    });
    ramps.forEach((r) => { r.triggered = false; });
    coins.forEach((c) => { c.collected = false; c.mesh.visible = true; });
    checkpoints.forEach((cp) => {
      cp.reached = false;
      cp.bannerMat.color.set('#1964c4'); cp.flagMat.color.set('#1964c4');
    });
  }

  function update(dt: number, elapsed: number, playerS: number): void {
    for (const c of coins) {
      if (!c.collected) c.mesh.rotateY(dt * 3.4);
    }
    const pulse = 0.25 + (Math.sin(elapsed * 9) * 0.5 + 0.5) * 0.35;
    for (const tr of trains) {
      tr.s -= tr.speed * dt;
      if (tr.s + tr.length < playerS - 28) {
        tr.s = Math.min(SUBWAY_TOTAL - 10, playerS + 250 + Math.random() * 140);
        tr.hornPlayed = false; tr.passPlayed = false; tr.jumpBonusGiven = false;
      }
      (tr.warningStrip.material as THREE.MeshBasicMaterial).opacity =
        tr.s - playerS < 160 && tr.s - playerS > 0 ? pulse : 0.0;
      spline.place(tr.group, tr.s, tr.x, 0.08);
    }
  }

  return { group, ramps, obstacles, coins, trains, checkpoints, update, resetDynamic };
}
