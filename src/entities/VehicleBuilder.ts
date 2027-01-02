import * as THREE from 'three';
import type { HeroId, VehicleId } from './Roster.ts';
import type { BikeLiveryId } from './Player.ts';

export interface VehicleRigResult {
  group: THREE.Group;
  spinWheels: THREE.Object3D[];
  flameCones: THREE.Mesh[];
  hoverRing?: THREE.Mesh;
}

export interface HeroRigResult {
  group: THREE.Group;
  capeGeo: THREE.PlaneGeometry;
  capeMat: THREE.MeshStandardMaterial;
  capeWidth: number;
  capeLenBase: number;
}

function makeFlameMat(r: number, g: number, b: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color(r, g, b),
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
}

function buildSpokeWheel(outerR: number, rubberMat: THREE.Material, chromeMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.TorusGeometry(outerR - 0.035, 0.032, 10, 28), rubberMat);
  tire.rotation.y = Math.PI / 2; tire.castShadow = true; g.add(tire);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(outerR - 0.055, 0.015, 6, 24), chromeMat);
  rim.rotation.y = Math.PI / 2; g.add(rim);
  const spGeo = new THREE.CylinderGeometry(0.008, 0.008, (outerR - 0.06) * 2, 4);
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(spGeo, chromeMat);
    sp.rotation.x = (i / 6) * Math.PI;
    g.add(sp);
  }
  return g;
}

function createCleanIndiaBand(): THREE.MeshBasicMaterial {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0e8544'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#f5f8fc'; ctx.fillRect(0, 6, 256, 6); ctx.fillRect(0, 52, 256, 6);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('TURBO BIN 3000', 128, 34);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex });
}

export function buildVehicleRig(id: VehicleId): VehicleRigResult {
  const group = new THREE.Group();
  const spinWheels: THREE.Object3D[] = [];
  const flameCones: THREE.Mesh[] = [];
  let hoverRing: THREE.Mesh | undefined;

  const matChrome = new THREE.MeshStandardMaterial({ color: '#eef4fa', roughness: 0.14, metalness: 0.94, envMapIntensity: 1.9 });
  const matSteel = new THREE.MeshStandardMaterial({ color: '#a8b4c2', roughness: 0.24, metalness: 0.88, envMapIntensity: 1.7 });
  const matBrass = new THREE.MeshPhysicalMaterial({ color: '#eab62c', roughness: 0.18, metalness: 0.92, clearcoat: 0.9, envMapIntensity: 1.9 });
  const matRubber = new THREE.MeshStandardMaterial({ color: '#181a1f', roughness: 0.92 });
  const matDark = new THREE.MeshStandardMaterial({ color: '#1c2028', roughness: 0.56, metalness: 0.42 });

  if (id === 'cycle') {
    const matFrame = new THREE.MeshPhysicalMaterial({ color: '#0d7a5a', roughness: 0.22, metalness: 0.55, clearcoat: 1.0 });
    const matBasket = new THREE.MeshStandardMaterial({ color: '#9c6e3b', roughness: 0.84 });
    const fw = buildSpokeWheel(0.42, matRubber, matChrome);
    fw.position.set(0, 0.42, -0.78); group.add(fw); spinWheels.push(fw);
    const rw = buildSpokeWheel(0.42, matRubber, matChrome);
    rw.position.set(0, 0.42, 0.78); group.add(rw); spinWheels.push(rw);

    const tubes: Array<[number[], number[]]> = [
      [[0, 0.42, 0.78], [0, 0.96, 0.2]],
      [[0, 0.96, 0.2], [0, 0.98, -0.58]],
      [[0, 0.42, 0.16], [0, 0.96, 0.2]],
      [[0, 0.42, 0.16], [0, 0.98, -0.58]],
      [[0, 0.42, 0.16], [0, 0.42, 0.78]],
      [[0, 0.42, -0.78], [0, 1.18, -0.62]]
    ];
    for (const [a, b] of tubes) {
      const p0 = new THREE.Vector3(a[0], a[1], a[2]);
      const p1 = new THREE.Vector3(b[0], b[1], b[2]);
      const curve = new THREE.LineCurve3(p0, p1);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 2, 0.026, 6, false), matFrame);
      mesh.castShadow = true; group.add(mesh);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.82, 8), matChrome);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.2, -0.62); group.add(bar);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), matBrass);
    bell.position.set(0.24, 1.26, -0.6); group.add(bell);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.34), matBasket);
    basket.position.set(0, 1.0, -0.82); basket.castShadow = true; group.add(basket);
    const carrier = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.56), matChrome);
    carrier.position.set(0, 0.88, 0.78); group.add(carrier);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.34), matDark);
    seat.position.set(0, 1.0, 0.22); group.add(seat);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.8, 8), makeFlameMat(2.8, 2.2, 0.4));
    flame.rotation.x = Math.PI / 2; flame.position.set(0, 0.52, 1.15); flame.visible = false;
    group.add(flame); flameCones.push(flame);
    return { group, spinWheels, flameCones };
  }

  if (id === 'dustbin') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.46, 1.04, 18), matSteel);
    drum.position.set(0, 0.68, 0.08); drum.castShadow = true; drum.receiveShadow = true; group.add(drum);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.52, 0.26, 18, 1, true), createCleanIndiaBand());
    band.position.set(0, 0.72, 0.08); group.add(band);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), matChrome);
      rib.position.set(Math.sin(ang) * 0.51, 0.68, 0.08 + Math.cos(ang) * 0.51);
      rib.rotation.y = ang; group.add(rib);
    }
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 20), matChrome);
    rim.rotation.x = Math.PI / 2; rim.position.set(0, 1.2, 0.08); group.add(rim);
    // Angled flying lid acting as an aero spoiler & front shield!
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.1, 18), matSteel);
    lid.position.set(0, 1.32, -0.44); lid.rotation.x = 1.05; lid.castShadow = true; group.add(lid);
    const lidHandle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12, Math.PI), matChrome);
    lidHandle.position.set(0, 1.36, -0.5); lidHandle.rotation.x = -0.5; group.add(lidHandle);

    // 4 caster wheels
    const wGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.1, 12); wGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.42, -0.32], [0.42, -0.32], [-0.42, 0.46], [0.42, 0.46]]) {
      const w = new THREE.Mesh(wGeo, matRubber); w.position.set(wx, 0.17, wz); w.castShadow = true; group.add(w);
      spinWheels.push(w);
    }
    // Dual side-mounted orange rocket thrusters!
    const matRocket = new THREE.MeshPhysicalMaterial({ color: '#e65818', roughness: 0.25, metalness: 0.55, clearcoat: 0.8 });
    [-0.64, 0.64].forEach((rx) => {
      const thr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.88, 12), matRocket);
      thr.rotation.x = Math.PI / 2; thr.position.set(rx, 0.54, 0.26); thr.castShadow = true; group.add(thr);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.05, 10), makeFlameMat(3.4, 1.5, 0.25));
      cone.rotation.x = Math.PI / 2; cone.position.set(rx, 0.54, 1.18); cone.visible = false;
      group.add(cone); flameCones.push(cone);
    });
    return { group, spinWheels, flameCones };
  }

  if (id === 'plate') {
    // Gleaming brass/steel oversized serving-plate racer sled!
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.72, 0.12, 28), matSteel);
    base.position.set(0, 0.28, 0.02); base.castShadow = true; group.add(base);
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.075, 10, 32), matBrass);
    outerRim.rotation.x = Math.PI / 2; outerRim.position.set(0, 0.34, 0.02); group.add(outerRim);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.022, 8, 28), matBrass);
    innerRing.rotation.x = Math.PI / 2; innerRing.position.set(0, 0.35, 0.02); group.add(innerRing);
    // Small ornamental gold katori bowls on nose
    const bowlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.75, 0.35) });
    [-0.36, 0.36].forEach((bx) => {
      const k = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.09, 12), bowlMat);
      k.position.set(bx, 0.38, -0.46); group.add(k);
    });
    // Twin rear glowing rim jets
    [-0.4, 0.4].forEach((jx) => {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.1, 10), makeFlameMat(3.4, 2.2, 0.35));
      flame.rotation.x = Math.PI / 2; flame.position.set(jx, 0.28, 1.24); flame.visible = false;
      group.add(flame); flameCones.push(flame);
    });
    hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.92, 28),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.0, 0.4), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    hoverRing.rotation.x = -Math.PI / 2; hoverRing.position.set(0, 0.14, 0.02); group.add(hoverRing);
    return { group, spinWheels, flameCones, hoverRing };
  }

  if (id === 'car') {
    const matPaint = new THREE.MeshPhysicalMaterial({ color: '#c41f28', roughness: 0.18, metalness: 0.55, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 2.0 });
    const matGlass = new THREE.MeshPhysicalMaterial({ color: '#142436', roughness: 0.06, metalness: 0.85, clearcoat: 1.0 });
    const matNeon = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.35, 0.3) });
    const matHead = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.8, 2.1) });

    // Low-slung Indian muscle car sized cleanly for 1 lane width!
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.52, 2.95), matPaint);
    body.position.set(0, 0.48, 0); body.castShadow = true; body.receiveShadow = true; group.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.46, 1.48), matPaint);
    cabin.position.set(0, 0.92, 0.16); cabin.castShadow = true; group.add(cabin);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.36, 0.08), matGlass);
    windshield.position.set(0, 0.92, -0.58); windshield.rotation.x = -0.3; group.add(windshield);
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.34, 0.08), matGlass);
    rearGlass.position.set(0, 0.92, 0.9); rearGlass.rotation.x = 0.3; group.add(rearGlass);
    // Gold racing stripes + hood scoop + rear wing spoiler
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 2.96), matBrass);
    stripe.position.set(0, 0.75, 0); group.add(stripe);
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.58), matDark);
    scoop.position.set(0, 0.82, -0.92); group.add(scoop);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.34), matDark);
    wing.position.set(0, 1.12, 1.38); wing.castShadow = true; group.add(wing);
    [-0.52, 0.52].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.12), matDark);
      strut.position.set(sx, 0.94, 1.36); group.add(strut);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.06), matNeon);
      tl.position.set(sx, 0.56, 1.49); group.add(tl);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.06), matHead);
      hl.position.set(sx, 0.52, -1.49); group.add(hl);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.15, 10), makeFlameMat(1.2, 2.2, 3.6));
      flame.rotation.x = Math.PI / 2; flame.position.set(sx * 0.7, 0.34, 2.02); flame.visible = false;
      group.add(flame); flameCones.push(flame);
    });
    const underglow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.68, 2.8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.3, 0.3), transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    underglow.rotation.x = -Math.PI / 2; underglow.position.y = 0.06; group.add(underglow);

    const wGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 16); wGeo.rotateZ(Math.PI / 2);
    const rGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.24, 10); rGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.78, -0.96], [0.78, -0.96], [-0.78, 0.96], [0.78, 0.96]]) {
      const wg = new THREE.Group();
      wg.add(new THREE.Mesh(wGeo, matRubber), new THREE.Mesh(rGeo, matBrass));
      wg.position.set(wx, 0.28, wz); wg.castShadow = true; group.add(wg); spinWheels.push(wg);
    }
    return { group, spinWheels, flameCones };
  }

  // hover_disk ("Chakra Disk")
  const matDisk = new THREE.MeshPhysicalMaterial({ color: '#132234', roughness: 0.16, metalness: 0.85, clearcoat: 1.0, envMapIntensity: 2.0 });
  const matGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.8, 3.6) });
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.94, 0.18, 28), matDisk);
  disk.position.set(0, 0.48, 0); disk.castShadow = true; group.add(disk);
  const goldRim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 8, 32), matBrass);
  goldRim.rotation.x = Math.PI / 2; goldRim.position.set(0, 0.48, 0); group.add(goldRim);
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.036, 8, 28), matGlow);
  coreRing.rotation.x = Math.PI / 2; coreRing.position.set(0, 0.58, 0); group.add(coreRing);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.46), matGlow);
    fin.position.set(Math.sin(a) * 0.88, 0.48, Math.cos(a) * 0.88);
    fin.rotation.y = a; group.add(fin);
  }
  hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(0.52, 0.98, 28),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.6, 3.6), transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  hoverRing.rotation.x = -Math.PI / 2; hoverRing.position.set(0, 0.1, 0); group.add(hoverRing);
  const hFlame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 12), makeFlameMat(0.4, 2.8, 3.8));
  hFlame.rotation.x = Math.PI / 2; hFlame.position.set(0, 0.48, 1.52); hFlame.visible = false;
  group.add(hFlame); flameCones.push(hFlame);
  return { group, spinWheels, flameCones, hoverRing };
}

export function buildHeroRig(id: HeroId, _livery: BikeLiveryId): HeroRigResult {
  const group = new THREE.Group();
  const matDark = new THREE.MeshStandardMaterial({ color: '#181c24', roughness: 0.62, metalness: 0.12 });
  const matWhite = new THREE.MeshPhysicalMaterial({ color: '#f2f6fb', roughness: 0.14, metalness: 0.25, clearcoat: 1.0 });

  let torsoColor = '#1b2029';
  let shoulderColor = '#d62e2a';
  let helmColor = '#eef4fa';
  let stripeColor = '#0e60cf';
  let capeColor = '#d62e2a';
  let capeWidth = 0.2;
  let capeLenBase = 0.98;
  let hasReactor = false;
  let hasWebLenses = false;
  let hasBackShield = false;
  let hasWingHelm = false;

  if (id === 'vajra') {
    torsoColor = '#a81818'; shoulderColor = '#eab62c'; helmColor = '#c41c1c'; stripeColor = '#f5c226';
    capeColor = '#e6a818'; capeWidth = 0.18; hasReactor = true;
  } else if (id === 'jaal') {
    torsoColor = '#143878'; shoulderColor = '#d92228'; helmColor = '#d92228'; stripeColor = '#102c60';
    capeColor = '#1d5ac8'; capeWidth = 0.16; hasWebLenses = true;
  } else if (id === 'kavach') {
    torsoColor = '#16458f'; shoulderColor = '#eef4fa'; helmColor = '#12397a'; stripeColor = '#e6edf6';
    capeColor = '#c82626'; capeWidth = 0.24; hasBackShield = true;
  } else if (id === 'toofan') {
    torsoColor = '#222834'; shoulderColor = '#b8c6d8'; helmColor = '#cbd6e6'; stripeColor = '#2dd4ff';
    capeColor = '#c91a1a'; capeWidth = 0.44; capeLenBase = 1.24; hasWingHelm = true; hasReactor = true;
  }

  const matTorso = new THREE.MeshPhysicalMaterial({ color: torsoColor, roughness: 0.34, metalness: id === 'vajra' || id === 'toofan' ? 0.62 : 0.22, clearcoat: 0.65 });
  const matShoulder = new THREE.MeshPhysicalMaterial({ color: shoulderColor, roughness: 0.24, metalness: id === 'vajra' || id === 'toofan' ? 0.78 : 0.28, clearcoat: 0.85 });
  const matHelm = new THREE.MeshPhysicalMaterial({ color: helmColor, roughness: 0.14, metalness: id === 'vajra' || id === 'toofan' ? 0.7 : 0.28, clearcoat: 1.0, envMapIntensity: 1.9 });
  const matStripe = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.25, metalness: 0.45 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.34, 10, 14), matTorso);
  torso.scale.set(1.06, 1.0, 0.78); torso.position.set(0, 0.42, -0.08); torso.rotation.x = 0.56; torso.castShadow = true; group.add(torso);
  [-0.22, 0.22].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10), matShoulder);
    sh.position.set(sx, 0.59, -0.18); group.add(sh);
  });

  if (id === 'rider') {
    const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.26, 8, 12), matDark);
    pack.scale.set(1.05, 1.0, 0.56); pack.position.set(0, 0.48, 0.12); pack.rotation.x = 0.56; group.add(pack);
    const packStrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.16, 4, 8), matWhite);
    packStrip.rotation.z = Math.PI / 2; packStrip.position.set(0, 0.46, 0.215); group.add(packStrip);
  }

  if (hasReactor) {
    const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 2.8, 3.8) });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), glowMat);
    core.rotation.x = Math.PI / 2 + 0.56; core.position.set(0, 0.54, 0.12); group.add(core);
  }

  if (hasBackShield) {
    const sGroup = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 24), new THREE.MeshPhysicalMaterial({ color: '#c82222', roughness: 0.2, metalness: 0.72, clearcoat: 1.0 }));
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.068, 22), matWhite);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.075, 18), new THREE.MeshPhysicalMaterial({ color: '#134494', roughness: 0.22, metalness: 0.65 }));
    const star = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), matWhite); star.position.y = 0.04;
    sGroup.add(outer, mid, inner, star);
    sGroup.rotation.x = Math.PI / 2 - 0.56;
    sGroup.position.set(0, 0.52, 0.18);
    group.add(sGroup);
  }

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.195, 20, 16), matHelm);
  helmet.scale.set(0.92, 0.98, 1.15); helmet.position.set(0, 0.84, -0.26); helmet.castShadow = true; group.add(helmet);
  const hStripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 6, 8), matStripe);
  hStripe.rotation.x = Math.PI / 2 + 0.12; hStripe.position.set(0, 0.99, -0.25); group.add(hStripe);

  if (hasWebLenses) {
    const lensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.8, 3.0) });
    [-0.08, 0.08].forEach((lx) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.045, 0.04), lensMat);
      l.position.set(lx, 0.84, -0.45); l.rotation.z = lx > 0 ? 0.24 : -0.24; group.add(l);
    });
  }
  if (hasWingHelm) {
    const wMat = new THREE.MeshStandardMaterial({ color: '#e6eff8', roughness: 0.2, metalness: 0.85 });
    [-0.2, 0.2].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 4), wMat);
      wing.position.set(wx, 0.94, -0.18);
      wing.rotation.z = wx > 0 ? -0.65 : 0.65; wing.rotation.x = -0.35; group.add(wing);
    });
  }

  [-1, 1].forEach((side) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.24, 0.57, -0.18), new THREE.Vector3(side * 0.36, 0.45, -0.44), new THREE.Vector3(side * 0.39, 0.36, -0.72)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.058, 8, false), matTorso));
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.14, 0.14, 0.16), new THREE.Vector3(side * 0.25, 0.0, -0.16), new THREE.Vector3(side * 0.21, -0.32, 0.02)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 10, 0.078, 8, false), matDark));
  });

  const capeGeo = new THREE.PlaneGeometry(capeWidth, capeLenBase, 1, 6);
  capeGeo.translate(0, -capeLenBase * 0.5, 0);
  const capeMat = new THREE.MeshStandardMaterial({ color: capeColor, roughness: 0.68, side: THREE.DoubleSide });
  const capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capeMesh.position.set(id === 'toofan' ? 0 : 0.06, id === 'toofan' ? 0.72 : 0.76, 0.19);
  group.add(capeMesh);

  return { group, capeGeo, capeMat, capeWidth, capeLenBase };
}
