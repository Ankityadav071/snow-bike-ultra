import * as THREE from 'three';
import type { PBRTextureSet } from '../engine/Textures';
import { createWetSurfaceMaterial } from '../engine/WetSurfaceMaterial';
import type {
  BuildingBox,
  FoodStall,
  Pedestrian,
  Pothole,
  RivalBiker,
  RoadRect,
  TrafficLightNode,
  TrafficVehicle,
  WeatherMode,
  WorldCoin,
  WorldRamp
} from './types';

export const DELHI_HALF_WORLD = 176;
export const RING_COORD = 152;
export const RING_HALF_W = 12.5;
export const CROSS_HALF_W = 10.5;

export interface DelhiWorld {
  group: THREE.Group;
  roads: RoadRect[];
  buildings: BuildingBox[];
  vehicles: TrafficVehicle[];
  rivals: RivalBiker[];
  peds: Pedestrian[];
  potholes: Pothole[];
  stalls: FoodStall[];
  lights: TrafficLightNode[];
  coins: WorldCoin[];
  ramps: WorldRamp[];
  beacon: THREE.Group;
  roadMat: THREE.MeshStandardMaterial;
  wetRoadMat: THREE.MeshStandardMaterial;
  setWeather(weather: WeatherMode): void;
  update(dt: number, elapsed: number, playerX: number, playerZ: number): void;
}

function makeLabelTexture(bg: string, border: string, l1: string, l2: string, w = 512, h = 160): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 46px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(l1, w / 2, h * 0.44);
  ctx.fillStyle = '#ffd84d'; ctx.font = 'bold 26px sans-serif';
  ctx.fillText(l2, w / 2, h * 0.78);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePotholeTexture(): THREE.CanvasTexture {
  const sz = 128;
  const c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, sz, sz);
  const g = ctx.createRadialGradient(sz / 2, sz / 2, 10, sz / 2, sz / 2, sz * 0.48);
  g.addColorStop(0.0, 'rgba(34, 48, 56, 0.96)');
  g.addColorStop(0.45, 'rgba(22, 24, 28, 0.95)');
  g.addColorStop(0.75, 'rgba(54, 46, 38, 0.72)');
  g.addColorStop(1.0, 'rgba(20, 22, 26, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(sz / 2, sz / 2, sz * 0.46, sz * 0.36, 0.25, 0, Math.PI * 2); ctx.fill();
  // Cracked rim ticks
  ctx.strokeStyle = 'rgba(12,12,14,0.85)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sz / 2 + Math.cos(a) * 32, sz / 2 + Math.sin(a) * 24);
    ctx.lineTo(sz / 2 + Math.cos(a) * 52, sz / 2 + Math.sin(a) * 40);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeDTCBus(isRed: boolean): THREE.Group {
  const g = new THREE.Group();
  const bodyHex = isRed ? '#c62828' : '#188a42';
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: bodyHex, roughness: 0.28, metalness: 0.22, clearcoat: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#dde3e9', roughness: 0.42, metalness: 0.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#101d2e', roughness: 0.06, metalness: 0.82, clearcoat: 1.0 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#15181d', roughness: 0.92 });
  const hlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.3, 1.5) });
  const tlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.3, 0.2) });

  // Soft grounded shadow
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 9.8),
    new THREE.MeshBasicMaterial({ color: '#090c12', transparent: true, opacity: 0.46, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.65, 2.55, 9.0), bodyMat);
  hull.position.y = 1.62; hull.castShadow = true; g.add(hull);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 8.9), roofMat);
  roof.position.y = 2.95; g.add(roof);
  const ac = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 2.6), roofMat);
  ac.position.set(0, 3.16, 0.4); g.add(ac);

  // Continuous tinted window bands
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.92, 7.6), glassMat);
  sideWin.position.y = 2.1; g.add(sideWin);
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.25, 0.1), glassMat);
  frontGlass.position.set(0, 2.02, -4.52); g.add(frontGlass);

  // Amber LED destination header
  const led = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.26, 0.12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.35, 0.2) }));
  led.position.set(0, 2.72, -4.53); g.add(led);

  // Headlights & brake taillights
  [-0.92, 0.92].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), hlMat);
    hl.position.set(lx, 0.85, -4.53); g.add(hl);
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), tlMat);
    tl.position.set(lx, 0.92, 4.53); g.add(tl);
  });

  // Wheels
  [[-1.32, -2.7], [1.32, -2.7], [-1.32, 2.6], [1.32, 2.6]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.28, 12), wheelMat);
    w.rotation.z = Math.PI / 2; w.position.set(wx, 0.46, wz); w.castShadow = true; g.add(w);
  });
  return g;
}

function makeCityAuto(): THREE.Group {
  const g = new THREE.Group();
  const matGreen = new THREE.MeshPhysicalMaterial({ color: '#0d7a36', roughness: 0.26, metalness: 0.25, clearcoat: 0.9 });
  const matYellow = new THREE.MeshPhysicalMaterial({ color: '#f7c116', roughness: 0.28, metalness: 0.18, clearcoat: 0.85 });
  const matRoof = new THREE.MeshStandardMaterial({ color: '#1b2028', roughness: 0.8 });
  const matTire = new THREE.MeshStandardMaterial({ color: '#14161a', roughness: 0.92 });
  const matGlass = new THREE.MeshPhysicalMaterial({ color: '#8cc6e0', roughness: 0.08, transparent: true, opacity: 0.72 });

  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(1.2, 14),
    new THREE.MeshBasicMaterial({ color: '#090c12', transparent: true, opacity: 0.44, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2; sh.scale.set(0.85, 1.35, 1); sh.position.y = 0.03; g.add(sh);

  const base = new THREE.Mesh(new THREE.CapsuleGeometry(0.68, 1.3, 8, 12), matGreen);
  base.rotation.x = Math.PI / 2; base.scale.set(1.0, 1.0, 0.58); base.position.y = 0.62; base.castShadow = true; g.add(base);
  const cabin = new THREE.Mesh(new THREE.CapsuleGeometry(0.65, 1.0, 8, 12), matYellow);
  cabin.rotation.x = Math.PI / 2; cabin.scale.set(1.02, 1.0, 0.62); cabin.position.set(0, 1.15, 0.15); g.add(cabin);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 2.05, 12, 1, false, 0, Math.PI), matRoof);
  roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.set(1.0, 0.42, 1.02); roof.position.set(0, 1.48, 0.14); g.add(roof);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.08), matGlass);
  glass.position.set(0, 1.32, -0.84); g.add(glass);

  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.4) }));
  hl.position.set(0, 0.72, -1.32); g.add(hl);
  const tlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 0.3, 0.2) });
  [-0.45, 0.45].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), tlMat);
    tl.position.set(tx, 0.82, 1.24); g.add(tl);
  });
  [[0, -1.04], [-0.66, 0.82], [0.66, 0.82]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 12), matTire);
    w.rotation.y = Math.PI / 2; w.position.set(wx, 0.28, wz); g.add(w);
  });
  return g;
}

function makeCityCar(isTaxi: boolean, colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: isTaxi ? '#181c22' : colorHex, roughness: 0.22, metalness: 0.45, clearcoat: 0.96 });
  const topMat = isTaxi ? new THREE.MeshPhysicalMaterial({ color: '#f2bd1c', roughness: 0.26, clearcoat: 0.85 }) : bodyMat;
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#111e2e', roughness: 0.05, metalness: 0.85, clearcoat: 1.0 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#16181d', roughness: 0.9 });

  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 4.9),
    new THREE.MeshBasicMaterial({ color: '#090c12', transparent: true, opacity: 0.44, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.3), bodyMat);
  lower.position.y = 0.68; lower.castShadow = true; g.add(lower);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.64, 2.25), topMat);
  cab.position.set(0, 1.32, 0.22); cab.castShadow = true; g.add(cab);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.46, 2.3), glassMat);
  wind.position.set(0, 1.3, 0.22); g.add(wind);

  const hlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.2, 1.5) });
  const tlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.3, 0.2) });
  [-0.68, 0.68].forEach((lx) => {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), hlMat); h.position.set(lx, 0.72, -2.16); g.add(h);
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), tlMat); t.position.set(lx, 0.76, 2.16); g.add(t);
  });
  [[-0.95, -1.35], [0.95, -1.35], [-0.95, 1.35], [0.95, 1.35]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10), wheelMat);
    w.rotation.z = Math.PI / 2; w.position.set(wx, 0.32, wz); g.add(w);
  });
  return g;
}

function makeRivalBiker(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const bikeMat = new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.18, metalness: 0.48, clearcoat: 1.0 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1a1f28', roughness: 0.7 });
  const helmMat = new THREE.MeshPhysicalMaterial({ color: '#f2c12e', roughness: 0.16, clearcoat: 0.95 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.1, 8, 12), bikeMat);
  body.rotation.x = Math.PI / 2; body.position.y = 0.85; body.castShadow = true; g.add(body);
  [-0.72, 0.72].forEach((wz) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.1, 8, 14), darkMat);
    w.rotation.y = Math.PI / 2; w.position.set(0, 0.4, wz); g.add(w);
  });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.42, 8, 12), darkMat);
  torso.position.set(0, 1.32, 0.08); torso.rotation.x = 0.42; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), helmMat);
  head.position.set(0, 1.76, -0.14); head.castShadow = true; g.add(head);
  // Floating crimson target diamond above rival biker so players spot fights fast!
  const mark = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.35, 0.25) })
  );
  mark.position.y = 2.55; g.add(mark);
  return g;
}

function makePedestrian(shirtHex: string, pantsHex: string): {
  group: THREE.Group; leftLeg: THREE.Mesh; rightLeg: THREE.Mesh; leftArm: THREE.Mesh; rightArm: THREE.Mesh;
} {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: '#b57b52', roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.88 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1a1512', roughness: 0.9 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.44, 6, 10), shirtMat);
  torso.position.y = 1.18; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), skinMat);
  head.position.y = 1.72; head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.185, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.y = 1.74; g.add(hair);

  const legGeo = new THREE.CapsuleGeometry(0.085, 0.5, 4, 8);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat); leftLeg.position.set(-0.11, 0.42, 0); g.add(leftLeg);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat); rightLeg.position.set(0.11, 0.42, 0); g.add(rightLeg);
  const armGeo = new THREE.CapsuleGeometry(0.068, 0.4, 4, 8);
  const leftArm = new THREE.Mesh(armGeo, shirtMat); leftArm.position.set(-0.29, 1.15, 0); g.add(leftArm);
  const rightArm = new THREE.Mesh(armGeo, shirtMat); rightArm.position.set(0.29, 1.15, 0); g.add(rightArm);

  return { group: g, leftLeg, rightLeg, leftArm, rightArm };
}

function makeFoodStall(name: string, tagline: string, awningHex: string): { group: THREE.Group; ring: THREE.Mesh } {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#704724', roughness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#9ca8b6', metalness: 0.72, roughness: 0.35 });
  const awningMat = new THREE.MeshStandardMaterial({ color: awningHex, roughness: 0.72, side: THREE.DoubleSide });
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.1, 1.1) });

  // Stall counter + stainless top
  const counter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.15, 2.2), woodMat);
  counter.position.y = 0.58; counter.castShadow = true; g.add(counter);
  const top = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.12, 2.35), steelMat);
  top.position.y = 1.2; g.add(top);

  // Corner poles + angled striped tarpaulin awning
  [[-2.4, -0.95], [2.4, -0.95], [-2.4, 0.95], [2.4, 0.95]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 8), steelMat);
    p.position.set(px, 1.5, pz); g.add(p);
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 3.4), awningMat);
  roof.position.set(0, 3.05, 0.2); roof.rotation.x = 0.16; roof.castShadow = true; g.add(roof);

  // Warm hanging market bulbs
  [-1.8, -0.6, 0.6, 1.8].forEach((bx) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bulbMat);
    b.position.set(bx, 2.75, 1.35); g.add(b);
  });

  // Big colorful signboard facing road
  const signTex = makeLabelTexture('#b5231b', '#ffd84d', name, tagline, 512, 128);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 1.15, 0.18),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4, emissive: '#3a0a06', emissiveIntensity: 0.2 })
  );
  sign.position.set(0, 3.85, 0.9); g.add(sign);

  // Glowing green pit-stop ring right beside the stall
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.2, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.3, 1.05), side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.08, 4.2);
  g.add(ring);

  return { group: g, ring };
}

function makeIndiaGate(): THREE.Group {
  const g = new THREE.Group();
  const sandstone = new THREE.MeshStandardMaterial({ color: '#cfa06e', roughness: 0.86, metalness: 0.04 });
  const darkSand = new THREE.MeshStandardMaterial({ color: '#a8784c', roughness: 0.9 });
  const warmGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.65, 0.68) });

  [-11.5, 11.5].forEach((px) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(7.2, 22, 8.2), sandstone);
    leg.position.set(px, 11, 0); leg.castShadow = true; leg.receiveShadow = true; g.add(leg);
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.2, 9.2), darkSand);
    base.position.set(px, 1.1, 0); g.add(base);
  });
  const top = new THREE.Mesh(new THREE.BoxGeometry(30.5, 6.2, 8.4), sandstone);
  top.position.y = 22.8; top.castShadow = true; g.add(top);
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(32.5, 1.8, 9.8), darkSand);
  cornice.position.y = 26.8; g.add(cornice);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(20, 2.6, 6.8), sandstone);
  crown.position.y = 29.0; g.add(crown);
  // Warm monument floodlight glow strip inside arch
  const archGlow = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.4, 1.0), warmGlow);
  archGlow.position.set(0, 19.6, 0); g.add(archGlow);
  return g;
}

function makeTrafficSignalGantry(x: number, z: number, phaseOffset: number): { group: THREE.Group; node: TrafficLightNode } {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: '#3b434d', metalness: 0.78, roughness: 0.38 });
  const housingMat = new THREE.MeshStandardMaterial({ color: '#181c22', roughness: 0.5 });

  const makeLens = () => new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: '#222222' }));
  const nsMeshes: { r: THREE.Mesh; y: THREE.Mesh; g: THREE.Mesh }[] = [];
  const ewMeshes: { r: THREE.Mesh; y: THREE.Mesh; g: THREE.Mesh }[] = [];

  // 4 corner signal posts around intersection
  [[-11.8, -11.8], [11.8, -11.8], [-11.8, 11.8], [11.8, 11.8]].forEach(([px, pz], idx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.6, 8), steelMat);
    post.position.set(px, 3.3, pz); g.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(px < 0 ? 4.4 : -4.4, 0.16, 0.16), steelMat);
    arm.position.set(px < 0 ? px + 2.2 : px - 2.2, 6.2, pz); g.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.05, 0.5), housingMat);
    const hx = px < 0 ? px + 3.8 : px - 3.8;
    head.position.set(hx, 5.65, pz); g.add(head);

    const r = makeLens(), y = makeLens(), gr = makeLens();
    r.position.set(hx, 6.22, pz + (pz > 0 ? 0.28 : -0.28));
    y.position.set(hx, 5.65, pz + (pz > 0 ? 0.28 : -0.28));
    gr.position.set(hx, 5.08, pz + (pz > 0 ? 0.28 : -0.28));
    g.add(r, y, gr);
    if (idx === 0 || idx === 3) nsMeshes.push({ r, y, g: gr });
    else ewMeshes.push({ r, y, g: gr });
  });

  g.position.set(x, 0, z);
  return {
    group: g,
    node: { x, z, phaseOffset, stateNS: 'green', nsMeshes, ewMeshes, fineCooldown: 0 }
  };
}

function makeNeemTree(foliageMat: THREE.MeshStandardMaterial, trunkMat: THREE.MeshStandardMaterial, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 4.2, 8), trunkMat);
  trunk.position.y = 2.1; trunk.castShadow = true; g.add(trunk);
  const cardGeo = new THREE.PlaneGeometry(5.2, 4.8);
  for (let i = 0; i < 4; i++) {
    const card = new THREE.Mesh(cardGeo, foliageMat);
    card.position.set(0, 4.8 + (i % 2) * 0.3, 0);
    card.rotation.y = (i / 4) * Math.PI + 0.25;
    card.rotation.x = i % 2 === 0 ? 0.16 : -0.16;
    g.add(card);
  }
  const crown = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), foliageMat);
  crown.rotation.x = -Math.PI / 2; crown.position.y = 6.0; g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

function makeHighwayRamp(tex: PBRTextureSet): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.lineTo(7.4, 0); shape.lineTo(7.4, 1.85); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 3.6, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  geo.rotateY(Math.PI / 2); geo.translate(-1.8, 0, 3.7);
  const side = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#7a5812', roughness: 0.5, metalness: 0.35 }));
  side.castShadow = true; g.add(side);
  const deck = new THREE.Mesh(
    new THREE.PlaneGeometry(3.45, Math.hypot(7.4, 1.85) + 0.05),
    new THREE.MeshStandardMaterial({ map: tex.rampAlbedo, normalMap: tex.rampNormal, emissive: '#6e3f00', emissiveIntensity: 0.26, roughness: 0.38 })
  );
  deck.position.set(0, 0.96, 0); deck.rotation.x = -Math.PI / 2 + Math.atan2(1.85, 7.4); g.add(deck);
  return g;
}

export function buildDelhiWorld(tex: PBRTextureSet, sunDir: THREE.Vector3): DelhiWorld {
  const group = new THREE.Group();

  // Base city ground slab
  const groundMat = new THREE.MeshStandardMaterial({ color: '#39414a', roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; ground.receiveShadow = true;
  group.add(ground);

  // Park green grass quads inside the central 4 city blocks (Delhi Lutyens vibe!)
  const grassMat = new THREE.MeshStandardMaterial({ color: '#3d6934', roughness: 0.92 });
  [[-76, -76], [76, -76], [-76, 76], [76, 76]].forEach(([bx, bz]) => {
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(126, 126), grassMat);
    lawn.rotation.x = -Math.PI / 2; lawn.position.set(bx, 0.02, bz); lawn.receiveShadow = true; group.add(lawn);
  });

  // Custom GLSL Wet Monsoon Asphalt Material (matches Snowy Farm shader craft!)
  const asphaltTexZ = tex.asphaltAlbedo.clone(); asphaltTexZ.needsUpdate = true;
  asphaltTexZ.wrapS = asphaltTexZ.wrapT = THREE.RepeatWrapping; asphaltTexZ.repeat.set(1, 24);
  const asphaltNormZ = tex.asphaltNormal.clone(); asphaltNormZ.needsUpdate = true;
  asphaltNormZ.wrapS = asphaltNormZ.wrapT = THREE.RepeatWrapping; asphaltNormZ.repeat.set(1, 24);

  const roadMat = createWetSurfaceMaterial({
    albedo: asphaltTexZ, normal: asphaltNormZ, sunDir, wetness: 0.34, isNight: false
  });
  const wetRoadMat = createWetSurfaceMaterial({
    albedo: asphaltTexZ, normal: asphaltNormZ, sunDir, wetness: 0.92, isNight: true
  });

  const roads: RoadRect[] = [
    { x0: -168, x1: 168, z0: -RING_COORD - RING_HALF_W, z1: -RING_COORD + RING_HALF_W, axis: 'x', name: 'NH-48 RING ROAD NORTH' },
    { x0: -168, x1: 168, z0: RING_COORD - RING_HALF_W, z1: RING_COORD + RING_HALF_W, axis: 'x', name: 'LAJPAT NAGAR FLYWAY' },
    { x0: -RING_COORD - RING_HALF_W, x1: -RING_COORD + RING_HALF_W, z0: -168, z1: 168, axis: 'z', name: 'KAROL BAGH AVENUE' },
    { x0: RING_COORD - RING_HALF_W, x1: RING_COORD + RING_HALF_W, z0: -168, z1: 168, axis: 'z', name: 'RAJEEV CHOWK BLVD' },
    { x0: -CROSS_HALF_W, x1: CROSS_HALF_W, z0: -168, z1: 168, axis: 'z', name: 'KARTAVYA PATH • INDIA GATE' },
    { x0: -168, x1: 168, z0: -CROSS_HALF_W, z1: CROSS_HALF_W, axis: 'x', name: 'CONNAUGHT PLACE MARKET' }
  ];

  const roadMeshes: THREE.Mesh[] = [];
  roads.forEach((r) => {
    const w = r.x1 - r.x0;
    const d = r.z1 - r.z0;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
    m.rotation.x = -Math.PI / 2;
    if (r.axis === 'x') m.rotation.z = Math.PI / 2;
    if (r.axis === 'x') {
      m.geometry.dispose();
      m.geometry = new THREE.PlaneGeometry(d, w);
    }
    m.position.set((r.x0 + r.x1) * 0.5, 0.04 + (r.axis === 'x' ? 0.004 : 0), (r.z0 + r.z1) * 0.5);
    m.receiveShadow = true;
    roadMeshes.push(m);
    group.add(m);
  });

  // Grand Sandstone India Gate Monument spanning Kartavya Path!
  const indiaGate = makeIndiaGate();
  indiaGate.position.set(0, 0, -78);
  group.add(indiaGate);

  // Overhead Highway Sign Gantries
  const steelMat = new THREE.MeshStandardMaterial({ color: '#53606f', metalness: 0.78, roughness: 0.36 });
  [
    { x: 0, z: -130, rotY: 0, l1: 'NH-48 • INDIA GATE', l2: 'RING ROAD  ↑  2 KM' },
    { x: 0, z: 86, rotY: 0, l1: 'CONNAUGHT PLACE', l2: 'CP CIRCLE  ↑  85 M' },
    { x: 90, z: 0, rotY: Math.PI / 2, l1: 'RAJEEV CHOWK', l2: 'FOOD STALLS  •  METRO' },
    { x: -90, z: 0, rotY: Math.PI / 2, l1: 'KAROL BAGH', l2: 'MARKET ROAD  ←  →' }
  ].forEach((gs) => {
    const gg = new THREE.Group();
    [-12, 12].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 7.6, 8), steelMat);
      p.position.set(px, 3.8, 0); gg.add(p);
    });
    const st = makeLabelTexture('#0e6638', '#ffffff', gs.l1, gs.l2, 512, 128);
    const board = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.1, 0.26), new THREE.MeshStandardMaterial({ map: st, roughness: 0.42 }));
    board.position.y = 7.4; gg.add(board);
    gg.position.set(gs.x, 0, gs.z); gg.rotation.y = gs.rotY;
    group.add(gg);
  });

  // Authentic normal-mapped Delhi buildings + rooftop Sintex tanks inside each city block!
  const facadeMats = [tex.facadeOchre, tex.facadeTerracotta, tex.facadeTeal].map(
    (map) => new THREE.MeshStandardMaterial({
      map, normalMap: tex.facadeNormal, normalScale: new THREE.Vector2(1.0, 1.0), roughness: 0.8, metalness: 0.05
    })
  );
  const roofMat = new THREE.MeshStandardMaterial({ color: '#7c848e', roughness: 0.88 });
  const tankMat = new THREE.MeshStandardMaterial({ color: '#14181e', roughness: 0.45 });
  const buildings: BuildingBox[] = [];

  const placeBuilding = (x: number, z: number, w: number, h: number, d: number, matIdx: number) => {
    const fMat = facadeMats[matIdx % facadeMats.length];
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [fMat, fMat, roofMat, roofMat, fMat, fMat]);
    b.position.set(x, h * 0.5, z); b.castShadow = true; b.receiveShadow = true; group.add(b);
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.7, d + 0.4), roofMat);
    parapet.position.set(x, h + 0.35, z); group.add(parapet);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.6, 10), tankMat);
    tank.position.set(x + w * 0.24, h + 1.15, z); group.add(tank);
    buildings.push({ x0: x - w * 0.5 - 0.6, x1: x + w * 0.5 + 0.6, z0: z - d * 0.5 - 0.6, z1: z + d * 0.5 + 0.6 });
  };

  // Fill the 4 inner quadrants with spacious colorful Delhi neighborhoods
  let bIdx = 0;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (const ox of [44, 92]) {
        for (const oz of [44, 92]) {
          // Leave space around India Gate lawn & food stalls
          const x = sx * ox;
          const z = sz * oz;
          const w = 18 + (bIdx % 3) * 4;
          const d = 18 + ((bIdx + 1) % 3) * 4;
          const h = 14 + (bIdx % 4) * 5;
          placeBuilding(x, z, w, h, d, bIdx++);
        }
      }
    }
  }
  // Outer city skyline rim
  for (let i = -160; i <= 160; i += 40) {
    placeBuilding(i, -186, 22, 18 + Math.abs(i % 16), 16, bIdx++);
    placeBuilding(i, 186, 22, 18 + Math.abs((i + 7) % 16), 16, bIdx++);
    placeBuilding(-186, i, 16, 16 + Math.abs((i + 3) % 14), 22, bIdx++);
    placeBuilding(186, i, 16, 16 + Math.abs((i + 11) % 14), 22, bIdx++);
  }

  // Lush alpha-cutout Neem trees & warm streetlamps along avenues!
  const neemMat = new THREE.MeshStandardMaterial({ map: tex.neemFoliage, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.86 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3520', roughness: 0.94 });
  const lampGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.0) });

  for (let c = -132; c <= 132; c += 36) {
    if (Math.abs(c) < 20) continue;
    [[-15, c], [15, c], [c, -15], [c, 15]].forEach(([tx, tz], idx) => {
      const tr = makeNeemTree(neemMat, trunkMat, 0.92 + (idx % 2) * 0.16);
      tr.position.set(tx, 0, tz); group.add(tr);
    });
    // Highway lamps along North/South Ring Road
    [[-14, -RING_COORD + 14], [14, RING_COORD - 14]].forEach(() => { /* spaced below */ });
    const lp = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6.8, 6), steelMat);
    pole.position.y = 3.4; lp.add(pole);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.36), lampGlow);
    bulb.position.set(0, 6.8, 0.4); lp.add(bulb);
    lp.position.set(c, 0, -RING_COORD + 14); group.add(lp);
  }

  // Elevated Metro Viaduct running across North Ring Road (z = -170) with moving blue train!
  const metroMat = new THREE.MeshPhysicalMaterial({ color: '#1b64c4', roughness: 0.25, metalness: 0.5, clearcoat: 0.9 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#a8b0b8', roughness: 0.85 });
  const viaduct = new THREE.Mesh(new THREE.BoxGeometry(360, 1.5, 5.2), concreteMat);
  viaduct.position.set(0, 11.2, -168); viaduct.castShadow = true; group.add(viaduct);
  for (let px = -140; px <= 140; px += 35) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 11.0, 10), concreteMat);
    pier.position.set(px, 5.5, -168); group.add(pier);
  }
  const overheadMetro = new THREE.Group();
  for (let mc = 0; mc < 4; mc++) {
    const coach = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.9, 3.0), metroMat);
    coach.position.set(mc * 12.2 - 18, 13.4, -168); overheadMetro.add(coach);
    const win = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.9, 3.08), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.7, 2.0) }));
    win.position.set(mc * 12.2 - 18, 13.8, -168); overheadMetro.add(win);
  }
  group.add(overheadMetro);

  // Interactive Roadside Delhi Food Stalls!
  const stallSpecs = [
    { id: 'chhole', name: 'CHACHA CHHOLE', tagline: 'GARAM BHATURE • REFILL', x: 18, z: -26, rotY: -Math.PI / 2, color: '#d97706' },
    { id: 'chai', name: 'SHARMA JI CHAI', tagline: 'KULLAD CHAI • NITRO UP', x: -24, z: -18, rotY: 0, color: '#0e7490' },
    { id: 'momos', name: 'DELHI MOMOS', tagline: 'TEEKHI CHUTNEY • HP+', x: 64, z: -17, rotY: 0, color: '#b91c1c' },
    { id: 'kulcha', name: 'KULCHA KING', tagline: 'RING ROAD SPECIAL', x: -136, z: 54, rotY: Math.PI / 2, color: '#15803d' }
  ];
  const stalls: FoodStall[] = stallSpecs.map((s) => {
    const built = makeFoodStall(s.name, s.tagline, s.color);
    built.group.position.set(s.x, 0, s.z);
    built.group.rotation.y = s.rotY;
    group.add(built.group);
    // Calculate world position of the glowing pit-stop ring
    const off = new THREE.Vector3(0, 0, 4.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.rotY);
    return { id: s.id, name: s.name, tagline: s.tagline, x: s.x + off.x, z: s.z + off.z, cooldown: 0, group: built.group, ring: built.ring };
  });

  // Working Cycling Traffic Lights at main intersections!
  const lightCoords: [number, number, number][] = [
    [0, 0, 0],
    [0, -RING_COORD, 2.5],
    [0, RING_COORD, 5.2],
    [-RING_COORD, 0, 7.1],
    [RING_COORD, 0, 4.0]
  ];
  const lights: TrafficLightNode[] = lightCoords.map(([lx, lz, off]) => {
    const built = makeTrafficSignalGantry(lx, lz, off);
    group.add(built.group);
    return built.node;
  });

  // Road Potholes (dark cracked monsoon water craters — dodge or jump!)
  const potTex = makePotholeTexture();
  const potMat = new THREE.MeshBasicMaterial({ map: potTex, transparent: true, depthWrite: false });
  const potCoords: [number, number, number][] = [
    [-2.5, 42, 2.4], [3.5, 22, 2.1], [-4.0, -34, 2.3], [3.2, -52, 2.2],
    [38, 3.2, 2.3], [-48, -3.5, 2.4], [78, -2.8, 2.0], [-95, 3.6, 2.3],
    [42, -RING_COORD + 4, 2.5], [-66, -RING_COORD - 5, 2.4], [84, RING_COORD - 4, 2.4],
    [RING_COORD - 4, -58, 2.3], [-RING_COORD + 5, 62, 2.5], [-RING_COORD - 4, -74, 2.3]
  ];
  const potholes: Pothole[] = potCoords.map(([px, pz, rad]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rad * 2.2, rad * 1.8), potMat);
    m.rotation.x = -Math.PI / 2; m.position.set(px, 0.06, pz); group.add(m);
    return { x: px, z: pz, radius: rad * 0.85, mesh: m };
  });

  // Highway Boost Ramps
  const rampDefs = [
    { x: 0, z: -112, dirX: 0, dirZ: -1 },
    { x: 64, z: -RING_COORD - 5, dirX: -1, dirZ: 0 },
    { x: -64, z: RING_COORD + 5, dirX: 1, dirZ: 0 },
    { x: RING_COORD + 5, z: 68, dirX: 0, dirZ: -1 }
  ];
  const ramps: WorldRamp[] = rampDefs.map((rd) => {
    const m = makeHighwayRamp(tex);
    m.position.set(rd.x, 0, rd.z);
    if (rd.dirX < 0) m.rotation.y = Math.PI / 2;
    else if (rd.dirX > 0) m.rotation.y = -Math.PI / 2;
    else if (rd.dirZ > 0) m.rotation.y = Math.PI;
    group.add(m);
    return { mesh: m, x: rd.x, z: rd.z, dirX: rd.dirX, dirZ: rd.dirZ, halfW: 2.0, halfL: 3.8, cooldown: 0 };
  });

  // Live Moving Delhi Traffic: DTC Buses, Autos, Yellow-Top Taxis & Sedans!
  const vehicles: TrafficVehicle[] = [];
  const spawnVehicle = (
    kind: TrafficVehicle['kind'],
    axis: 'x' | 'z',
    roadCoord: number,
    posAlong: number,
    dir: 1 | -1,
    speed: number,
    carColor = '#d6dce2'
  ) => {
    const mesh =
      kind === 'dtc_bus' ? makeDTCBus(Math.random() > 0.45) :
      kind === 'auto' ? makeCityAuto() :
      makeCityCar(kind === 'taxi', carColor);
    const x = axis === 'z' ? roadCoord : posAlong;
    const z = axis === 'x' ? roadCoord : posAlong;
    const dirX = axis === 'x' ? dir : 0;
    const dirZ = axis === 'z' ? dir : 0;
    // Vehicle models face -Z locally
    mesh.position.set(x, 0, z);
    mesh.rotation.y = Math.atan2(-dirX, -dirZ);
    group.add(mesh);
    const halfW = kind === 'dtc_bus' ? 1.38 : kind === 'auto' ? 0.78 : 1.02;
    const halfL = kind === 'dtc_bus' ? 4.6 : kind === 'auto' ? 1.38 : 2.25;
    vehicles.push({
      group: mesh, kind, x, z, vx: dirX * speed, vz: dirZ * speed,
      dirX, dirZ, baseSpeed: speed, halfW, halfL, axis, roadCoord, hornCooldown: 0, hitTimer: 0
    });
  };

  // Populate lively DTC Buses, Autos, Taxis & Cars across all 6 connected roads!
  spawnVehicle('dtc_bus', 'z', 4.6, -40, -1, 14);
  spawnVehicle('dtc_bus', 'z', -4.6, 56, 1, 13);
  spawnVehicle('dtc_bus', 'x', -RING_COORD + 5.5, 45, 1, 17);
  spawnVehicle('dtc_bus', 'x', RING_COORD - 5.5, -55, -1, 16);
  spawnVehicle('auto', 'z', -5.2, 24, -1, 10);
  spawnVehicle('auto', 'z', 5.2, -98, 1, 10.5);
  spawnVehicle('auto', 'x', -4.8, 38, -1, 10);
  spawnVehicle('auto', 'x', 4.8, -56, 1, 11);
  spawnVehicle('taxi', 'x', -RING_COORD - 5.5, -30, -1, 19);
  spawnVehicle('taxi', 'x', RING_COORD + 5.5, 20, 1, 18);
  spawnVehicle('car', 'z', -RING_COORD - 5.5, -60, 1, 18, '#c9302c');
  spawnVehicle('car', 'z', RING_COORD + 5.5, 40, -1, 19, '#1969c7');
  spawnVehicle('car', 'x', -5.0, -90, 1, 15, '#e8ecf2');
  spawnVehicle('car', 'x', 5.0, 95, -1, 14, '#e09a1e');

  // Rival Street Bikers (Road Rash Fighting Targets!)
  const rivalColors = ['#d92626', '#9333ea', '#0284c7', '#ea580c'];
  const rivals: RivalBiker[] = rivalColors.map((col, idx) => {
    const mesh = makeRivalBiker(col);
    const rx = idx % 2 === 0 ? 4.2 : -4.2;
    const rz = 22 - idx * 42;
    mesh.position.set(rx, 0, rz);
    group.add(mesh);
    return {
      group: mesh, x: rx, z: rz, vx: 0, vz: -18, heading: 0, hp: 2,
      knockedTimer: 0, hitFlash: 0, loopIdx: idx, speed: 17 + idx * 1.6, tauntTimer: 0
    };
  });

  // Walking Delhi Pedestrians along footpaths & crossing edges
  const shirtPalette = ['#f59e0b', '#0284c7', '#db2777', '#16a34a', '#e2e8f0', '#ea580c'];
  const peds: Pedestrian[] = [];
  const pedDefs: [number, number, number, number, number][] = [
    [-12.2, 48, 0, -1, 32], [12.2, 32, 0, 1, 28], [-12.2, -38, 0, -1, 30], [12.2, -52, 0, 1, 34],
    [36, -12.4, 1, 0, 32], [-42, 12.4, -1, 0, 36], [68, 12.4, -1, 0, 30], [-74, -12.4, 1, 0, 30],
    [22, -RING_COORD + 13.8, 1, 0, 44], [-52, -RING_COORD + 13.8, -1, 0, 40],
    [-14, 12, 1, 0, 26], [14, -12, -1, 0, 26] // Market zebra crossers!
  ];
  pedDefs.forEach(([bx, bz, dx, dz, span], i) => {
    const p = makePedestrian(shirtPalette[i % shirtPalette.length], i % 2 === 0 ? '#1e293b' : '#374151');
    p.group.position.set(bx, 0, bz);
    p.group.rotation.y = Math.atan2(dx, dz);
    group.add(p.group);
    peds.push({
      group: p.group, leftLeg: p.leftLeg, rightLeg: p.rightLeg, leftArm: p.leftArm, rightArm: p.rightArm,
      x: bx, z: bz, baseX: bx, baseZ: bz, dirX: dx, dirZ: dz,
      speed: 2.2 + (i % 3) * 0.45, phase: i * 1.1, scaredTimer: 0, span
    });
  });

  // Spinning Gold Coins around roads
  const coinGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.12, 14);
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshPhysicalMaterial({ color: '#ffd026', emissive: '#b57200', emissiveIntensity: 0.35, metalness: 0.94, roughness: 0.14 });
  const coins: WorldCoin[] = [];
  const addCoin = (x: number, z: number) => {
    const m = new THREE.Mesh(coinGeo, coinMat);
    m.position.set(x, 1.0, z); group.add(m);
    coins.push({ mesh: m, x, z, collected: false, respawnTimer: 0 });
  };
  for (let z = 36; z >= -132; z -= 14) addCoin(0, z);
  for (let x = -126; x <= 126; x += 22) { if (Math.abs(x) > 12) addCoin(x, -RING_COORD); addCoin(x, RING_COORD); }
  for (let x = -112; x <= 112; x += 24) { if (Math.abs(x) > 12) addCoin(x, 0); }

  // Glowing tall vertical mission target beacon
  const beacon = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 2.2, 42, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.85, 0.25), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  beam.position.y = 21; beacon.add(beam);
  const bRing = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 3.6, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.0, 0.3), side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false })
  );
  bRing.rotation.x = -Math.PI / 2; bRing.position.y = 0.14; beacon.add(bRing);
  group.add(beacon);

  let metroX = -160;

  function setWeather(weather: WeatherMode): void {
    const mat = weather === 'barish' ? wetRoadMat : roadMat;
    roadMeshes.forEach((m) => { m.material = mat; });
  }

  function update(dt: number, elapsed: number, playerX: number, playerZ: number): void {
    // Animate overhead Delhi Metro train gliding across North viaduct
    metroX += 26 * dt;
    if (metroX > 220) metroX = -220;
    overheadMetro.position.x = metroX;

    // Spin coins & respawn collected coins
    for (const c of coins) {
      if (c.collected) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) { c.collected = false; c.mesh.visible = true; }
      } else {
        c.mesh.rotateY(dt * 3.5);
        c.mesh.position.y = 1.0 + Math.sin(elapsed * 3.5 + c.x * 0.2) * 0.12;
      }
    }

    // Pulse food stall pit-stop rings
    for (const st of stalls) {
      if (st.cooldown > 0) st.cooldown = Math.max(0, st.cooldown - dt);
      const pulse = 0.94 + Math.sin(elapsed * 5) * 0.08;
      st.ring.scale.set(pulse, pulse, 1);
    }

    // Pulse beacon
    beacon.rotation.y += dt * 1.4;
    for (const r of ramps) { if (r.cooldown > 0) r.cooldown = Math.max(0, r.cooldown - dt); }

    // Working Traffic Light Cycles (Red -> Green -> Yellow)
    const setColor = (m: THREE.Mesh, hex: string) => (m.material as THREE.MeshBasicMaterial).color.set(hex);
    for (const l of lights) {
      if (l.fineCooldown > 0) l.fineCooldown = Math.max(0, l.fineCooldown - dt);
      const cyc = (elapsed + l.phaseOffset) % 14;
      l.stateNS = cyc < 5.5 ? 'green' : cyc < 7.0 ? 'yellow' : 'red';
      const ns = l.stateNS;
      const ew = cyc >= 7.0 && cyc < 12.5 ? 'green' : cyc >= 12.5 ? 'yellow' : 'red';
      for (const m of l.nsMeshes) {
        setColor(m.r, ns === 'red' ? '#ff2a2a' : '#261414');
        setColor(m.y, ns === 'yellow' ? '#ffd020' : '#262214');
        setColor(m.g, ns === 'green' ? '#20ff72' : '#142619');
      }
      for (const m of l.ewMeshes) {
        setColor(m.r, ew === 'red' ? '#ff2a2a' : '#261414');
        setColor(m.y, ew === 'yellow' ? '#ffd020' : '#262214');
        setColor(m.g, ew === 'green' ? '#20ff72' : '#142619');
      }
    }

    // Move AI Traffic Vehicles (respecting red traffic lights gently!)
    for (const v of vehicles) {
      if (v.hornCooldown > 0) v.hornCooldown -= dt;
      if (v.hitTimer > 0) v.hitTimer -= dt;
      let speedMul = 1.0;
      for (const l of lights) {
        const isRed = v.axis === 'z' ? l.stateNS === 'red' : l.stateNS === 'green';
        if (!isRed) continue;
        const alongDist = v.axis === 'z' ? (l.z - v.z) * v.dirZ : (l.x - v.x) * v.dirX;
        const crossDist = v.axis === 'z' ? Math.abs(v.x - l.x) : Math.abs(v.z - l.z);
        if (crossDist < 12 && alongDist > 12 && alongDist < 22) { speedMul = 0.08; break; }
      }
      v.x += v.dirX * v.baseSpeed * speedMul * dt;
      v.z += v.dirZ * v.baseSpeed * speedMul * dt;
      if (v.x > 168) v.x = -168;
      if (v.x < -168) v.x = 168;
      if (v.z > 168) v.z = -168;
      if (v.z < -168) v.z = 168;
      v.group.position.set(v.x, 0, v.z);
      v.group.rotation.z = v.hitTimer > 0 ? Math.sin(elapsed * 45) * 0.14 : 0;
    }

    // Move Rival Bikers around connected roads
    for (const r of rivals) {
      if (r.hitFlash > 0) r.hitFlash -= dt;
      if (r.knockedTimer > 0) {
        r.knockedTimer -= dt;
        r.x += r.vx * dt; r.z += r.vz * dt;
        r.vx *= Math.exp(-3.5 * dt); r.vz *= Math.exp(-3.5 * dt);
        r.group.position.set(r.x, 0, r.z);
        r.group.rotation.z = Math.min(1.4, (2.2 - r.knockedTimer) * 4);
        if (r.knockedTimer <= 0) { r.hp = 2; r.group.rotation.z = 0; }
        continue;
      }
      // Cruise smoothly along Ring Road rectangle clockwise/counter-clockwise
      const d = RING_COORD - 5;
      const side = r.loopIdx % 2 === 0 ? 1 : -1;
      if (Math.abs(r.z) < d && Math.abs(r.x) < 20) {
        // Start straight heading north
        r.vx = 0; r.vz = -r.speed;
      } else {
        if (r.z <= -d && r.x < d) { r.vx = r.speed * side; r.vz = 0; if (r.x <= -d) r.vz = r.speed; }
        if (r.x >= d && r.z < d) { r.vx = 0; r.vz = r.speed; }
        if (r.z >= d && r.x > -d) { r.vx = -r.speed; r.vz = 0; }
        if (r.x <= -d && r.z > -d) { r.vx = 0; r.vz = -r.speed; }
      }
      r.x += r.vx * dt; r.z += r.vz * dt;
      r.x = Math.max(-162, Math.min(162, r.x));
      r.z = Math.max(-162, Math.min(162, r.z));
      r.heading = Math.atan2(-r.vx, -r.vz);
      r.group.position.set(r.x, 0, r.z);
      r.group.rotation.set(0, r.heading, r.hitFlash > 0 ? Math.sin(elapsed * 55) * 0.45 : 0);
      // Spin floating diamond above rival
      r.group.children[r.group.children.length - 1].rotation.y = elapsed * 2.5;
    }

    // Animated Walking Pedestrians (scatter away if player zooms close!)
    for (const p of peds) {
      if (p.scaredTimer > 0) p.scaredTimer -= dt;
      const dToPlayer = Math.hypot(p.x - playerX, p.z - playerZ);
      const sp = p.scaredTimer > 0 || dToPlayer < 8 ? p.speed * 2.4 : p.speed;
      p.x += p.dirX * sp * dt;
      p.z += p.dirZ * sp * dt;
      if (Math.hypot(p.x - p.baseX, p.z - p.baseZ) > p.span) {
        p.dirX = -p.dirX; p.dirZ = -p.dirZ;
        p.group.rotation.y = Math.atan2(p.dirX, p.dirZ);
      }
      const stride = Math.sin(elapsed * (sp * 3.1) + p.phase) * 0.55;
      p.leftLeg.rotation.x = stride; p.rightLeg.rotation.x = -stride;
      p.leftArm.rotation.x = -stride * 0.7; p.rightArm.rotation.x = stride * 0.7;
      p.group.position.set(p.x, Math.abs(stride) * 0.06, p.z);
    }
  }

  return {
    group, roads, buildings, vehicles, rivals, peds, potholes, stalls, lights, coins, ramps,
    beacon, roadMat, wetRoadMat, setWeather, update
  };
}
