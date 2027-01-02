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
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
}

function createWebSuitTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c81c24'; ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(12, 16, 28, 0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createCleanIndiaBand(): THREE.MeshBasicMaterial {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0a7a3e'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(0, 0, 256, 7); ctx.fillRect(0, 57, 256, 7);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 24px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('TURBO BIN 3000', 128, 33);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex });
}

function buildSpokeWheel(outerR: number, rubberMat: THREE.Material, chromeMat: THREE.Material, caliperMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.TorusGeometry(outerR - 0.036, 0.034, 12, 30), rubberMat);
  tire.rotation.y = Math.PI / 2; tire.castShadow = true; g.add(tire);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(outerR - 0.06, 0.014, 8, 26), chromeMat);
  rim.rotation.y = Math.PI / 2; g.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 12), chromeMat);
  hub.rotation.z = Math.PI / 2; g.add(hub);
  const spGeo = new THREE.CylinderGeometry(0.007, 0.007, (outerR - 0.06) * 2, 4);
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Mesh(spGeo, chromeMat);
    sp.rotation.x = (i / 8) * Math.PI;
    g.add(sp);
  }
  const disc = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 18), caliperMat);
  disc.rotation.y = Math.PI / 2; disc.position.x = 0.045; g.add(disc);
  return g;
}

export function buildVehicleRig(id: VehicleId): VehicleRigResult {
  const group = new THREE.Group();
  const spinWheels: THREE.Object3D[] = [];
  const flameCones: THREE.Mesh[] = [];
  let hoverRing: THREE.Mesh | undefined;

  const matChrome = new THREE.MeshStandardMaterial({ color: '#f2f7fc', roughness: 0.12, metalness: 0.96, envMapIntensity: 2.1 });
  const matSteel = new THREE.MeshStandardMaterial({ color: '#9fb0c4', roughness: 0.22, metalness: 0.9, envMapIntensity: 1.8 });
  const matBrass = new THREE.MeshPhysicalMaterial({ color: '#f0b828', roughness: 0.16, metalness: 0.92, clearcoat: 1.0, envMapIntensity: 2.0 });
  const matRubber = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.92 });
  const matDark = new THREE.MeshStandardMaterial({ color: '#191e27', roughness: 0.48, metalness: 0.48 });
  const matRed = new THREE.MeshPhysicalMaterial({ color: '#d42228', roughness: 0.2, metalness: 0.55, clearcoat: 1.0 });

  if (id === 'cycle') {
    const matFrame = new THREE.MeshPhysicalMaterial({ color: '#0b8a62', roughness: 0.18, metalness: 0.65, clearcoat: 1.0, envMapIntensity: 1.8 });
    const matBasket = new THREE.MeshStandardMaterial({ color: '#a8743c', roughness: 0.82 });
    const matLeather = new THREE.MeshStandardMaterial({ color: '#5c3118', roughness: 0.68 });
    const matHead = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.4, 1.5) });

    const fw = buildSpokeWheel(0.43, matRubber, matChrome, matSteel);
    fw.position.set(0, 0.43, -0.8); group.add(fw); spinWheels.push(fw);
    const rw = buildSpokeWheel(0.43, matRubber, matChrome, matSteel);
    rw.position.set(0, 0.43, 0.8); group.add(rw); spinWheels.push(rw);

    // Chrome curved mudguards
    [[-0.8, 0.43], [0.8, 0.43]].forEach(([fz, fy]) => {
      const fdr = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 6, 18, Math.PI * 0.72), matChrome);
      fdr.rotation.y = Math.PI / 2; fdr.rotation.z = -Math.PI * 0.14;
      fdr.position.set(0, fy, fz); group.add(fdr);
    });

    const tubes: Array<[number[], number[]]> = [
      [[0, 0.43, 0.8], [0, 0.98, 0.22]],
      [[0, 0.98, 0.22], [0, 1.0, -0.56]],
      [[0, 0.43, 0.16], [0, 0.98, 0.22]],
      [[0, 0.43, 0.16], [0, 1.0, -0.56]],
      [[0, 0.43, 0.16], [0, 0.43, 0.8]],
      [[0, 0.43, -0.8], [0, 1.2, -0.62]]
    ];
    for (const [a, b] of tubes) {
      const curve = new THREE.LineCurve3(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Vector3(b[0], b[1], b[2]));
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 2, 0.028, 8, false), matFrame);
      mesh.castShadow = true; group.add(mesh);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.84, 8), matChrome);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.2, -0.62); group.add(bar);
    [-0.36, 0.36].forEach((gx) => {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 8), matLeather);
      grip.rotation.z = Math.PI / 2; grip.position.set(gx, 1.2, -0.62); group.add(grip);
    });
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), matBrass);
    bell.position.set(0.24, 1.26, -0.58); group.add(bell);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.14, 12), matBrass);
    lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 1.06, -0.78); group.add(lamp);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), matHead);
    lens.position.set(0, 1.06, -0.855); lens.rotation.y = Math.PI; group.add(lens);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.32), matBasket);
    basket.position.set(0, 0.94, -0.94); basket.castShadow = true; group.add(basket);
    const carrier = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.62), matChrome);
    carrier.position.set(0, 0.9, 0.82); group.add(carrier);
    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.22, 6, 10), matLeather);
    seat.rotation.x = Math.PI / 2; seat.scale.set(1.2, 1, 0.55); seat.position.set(0, 1.02, 0.24); group.add(seat);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.9, 10), makeFlameMat(2.8, 2.2, 0.4));
    flame.rotation.x = Math.PI / 2; flame.position.set(0, 0.54, 1.22); flame.visible = false;
    group.add(flame); flameCones.push(flame);
    return { group, spinWheels, flameCones };
  }

  if (id === 'dustbin') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.48, 1.08, 24), matSteel);
    drum.position.set(0, 0.7, 0.06); drum.castShadow = true; drum.receiveShadow = true; group.add(drum);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.535, 0.28, 24, 1, true), createCleanIndiaBand());
    band.position.set(0, 0.74, 0.06); group.add(band);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.94, 0.055), matChrome);
      rib.position.set(Math.sin(ang) * 0.53, 0.7, 0.06 + Math.cos(ang) * 0.53);
      rib.rotation.y = ang; group.add(rib);
    }
    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.05, 10, 28), matChrome);
    topRim.rotation.x = Math.PI / 2; topRim.position.set(0, 1.24, 0.06); group.add(topRim);
    const botRim = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.045, 8, 24), matDark);
    botRim.rotation.x = Math.PI / 2; botRim.position.set(0, 0.2, 0.06); group.add(botRim);

    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.12, 24), matSteel);
    lid.position.set(0, 1.34, -0.44); lid.rotation.x = 1.05; lid.castShadow = true; group.add(lid);
    const lidHandle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 6, 14, Math.PI), matBrass);
    lidHandle.position.set(0, 1.4, -0.52); lidHandle.rotation.x = -0.5; group.add(lidHandle);

    const wGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.11, 14); wGeo.rotateZ(Math.PI / 2);
    const rGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.12, 10); rGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.44, -0.34], [0.44, -0.34], [-0.44, 0.48], [0.44, 0.48]]) {
      const wg = new THREE.Group();
      wg.add(new THREE.Mesh(wGeo, matRubber), new THREE.Mesh(rGeo, matBrass));
      wg.position.set(wx, 0.19, wz); wg.castShadow = true; group.add(wg); spinWheels.push(wg);
    }
    const matRocket = new THREE.MeshPhysicalMaterial({ color: '#ec4c16', roughness: 0.22, metalness: 0.65, clearcoat: 1.0 });
    [-0.68, 0.68].forEach((rx) => {
      const thr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.94, 16), matRocket);
      thr.rotation.x = Math.PI / 2; thr.position.set(rx, 0.56, 0.24); thr.castShadow = true; group.add(thr);
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.18, 14), matDark);
      noz.rotation.x = Math.PI / 2; noz.position.set(rx, 0.56, 0.74); group.add(noz);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.15, 12), makeFlameMat(3.4, 1.5, 0.22));
      cone.rotation.x = Math.PI / 2; cone.position.set(rx, 0.56, 1.3); cone.visible = false;
      group.add(cone); flameCones.push(cone);
    });
    return { group, spinWheels, flameCones };
  }

  if (id === 'plate') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.74, 0.14, 36), matChrome);
    base.position.set(0, 0.28, 0.02); base.castShadow = true; group.add(base);
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.078, 12, 36), matBrass);
    outerRim.rotation.x = Math.PI / 2; outerRim.position.set(0, 0.35, 0.02); group.add(outerRim);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.026, 8, 32), matBrass);
    innerRing.rotation.x = Math.PI / 2; innerRing.position.set(0, 0.36, 0.02); group.add(innerRing);
    const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.0, 0.38) });
    [-0.4, 0.4].forEach((bx) => {
      const k = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.085, 0.1, 14), glowMat);
      k.position.set(bx, 0.39, -0.46); group.add(k);
    });
    [-0.42, 0.42].forEach((jx) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.4, 12), matDark);
      pod.rotation.x = Math.PI / 2; pod.position.set(jx, 0.28, 0.76); group.add(pod);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.2, 12), makeFlameMat(3.4, 2.2, 0.35));
      flame.rotation.x = Math.PI / 2; flame.position.set(jx, 0.28, 1.46); flame.visible = false;
      group.add(flame); flameCones.push(flame);
    });
    hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.64, 0.98, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.0, 0.4), transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    hoverRing.rotation.x = -Math.PI / 2; hoverRing.position.set(0, 0.14, 0.02); group.add(hoverRing);
    return { group, spinWheels, flameCones, hoverRing };
  }

  if (id === 'car') {
    const matPaint = new THREE.MeshPhysicalMaterial({ color: '#c41822', roughness: 0.12, metalness: 0.65, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 2.2 });
    const matGlass = new THREE.MeshPhysicalMaterial({ color: '#0e1d2e', roughness: 0.04, metalness: 0.92, clearcoat: 1.0, envMapIntensity: 2.2 });
    const matTailBar = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 0.28, 0.24) });
    const matHead = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.0, 2.2) });

    // Sculpted wedge supercar silhouette!
    const sideProfile = new THREE.Shape();
    sideProfile.moveTo(-1.58, 0.22);
    sideProfile.lineTo(-1.62, 0.56);
    sideProfile.quadraticCurveTo(-1.18, 0.72, -0.58, 0.74);
    sideProfile.lineTo(-0.18, 1.12);
    sideProfile.quadraticCurveTo(0.28, 1.2, 0.76, 1.08);
    sideProfile.lineTo(1.22, 0.8);
    sideProfile.lineTo(1.6, 0.76);
    sideProfile.lineTo(1.56, 0.24);
    sideProfile.closePath();
    const carGeo = new THREE.ExtrudeGeometry(sideProfile, { depth: 1.48, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 4 });
    carGeo.rotateY(-Math.PI / 2);
    carGeo.translate(0.74, 0, 0);
    const carBody = new THREE.Mesh(carGeo, matPaint);
    carBody.castShadow = true; carBody.receiveShadow = true; group.add(carBody);

    // Tinted glass canopy overlay
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.34, 1.22), matGlass);
    canopy.position.set(0, 0.96, 0.26); canopy.rotation.x = 0.08; group.add(canopy);
    // Gold center racing stripe + front splitter + rear diffuser
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 3.12), matBrass);
    stripe.position.set(0, 0.76, -0.02); group.add(stripe);
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 0.28), matDark);
    splitter.position.set(0, 0.2, -1.56); group.add(splitter);
    // Carbon GT Wing
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.06, 0.32), matDark);
    wing.position.set(0, 1.14, 1.48); wing.castShadow = true; group.add(wing);
    [-0.56, 0.56].forEach((sx) => {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.14), matDark);
      st.position.set(sx, 0.94, 1.45); group.add(st);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.06), matHead);
      hl.position.set(sx, 0.52, -1.64); group.add(hl);
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), matChrome);
      ex.rotation.x = Math.PI / 2; ex.position.set(sx * 0.7, 0.3, 1.62); group.add(ex);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.25, 10), makeFlameMat(1.1, 2.3, 3.8));
      flame.rotation.x = Math.PI / 2; flame.position.set(sx * 0.7, 0.3, 2.24); flame.visible = false;
      group.add(flame); flameCones.push(flame);
    });
    // Full-width cyberpunk LED rear lightbar
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.09, 0.06), matTailBar);
    tailBar.position.set(0, 0.62, 1.62); group.add(tailBar);

    const underglow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.82, 3.0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.26, 0.26), transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    underglow.rotation.x = -Math.PI / 2; underglow.position.y = 0.05; group.add(underglow);

    const wGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.24, 20); wGeo.rotateZ(Math.PI / 2);
    const rGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.26, 12); rGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.275, 8); hubGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.82, -0.98], [0.82, -0.98], [-0.82, 1.0], [0.82, 1.0]]) {
      const wg = new THREE.Group();
      wg.add(new THREE.Mesh(wGeo, matRubber), new THREE.Mesh(rGeo, matBrass), new THREE.Mesh(hubGeo, matRed));
      wg.position.set(wx, 0.3, wz); wg.castShadow = true; group.add(wg); spinWheels.push(wg);
    }
    return { group, spinWheels, flameCones };
  }

  // hover_disk ("Chakra Disk") — Layered glowing anti-grav tech disc
  const matDisk = new THREE.MeshPhysicalMaterial({ color: '#0f1c2e', roughness: 0.14, metalness: 0.88, clearcoat: 1.0, envMapIntensity: 2.2 });
  const matGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.8, 3.8) });
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.98, 0.18, 36), matDisk);
  disk.position.set(0, 0.48, 0); disk.castShadow = true; group.add(disk);
  const goldRim = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.058, 10, 40), matBrass);
  goldRim.rotation.x = Math.PI / 2; goldRim.position.set(0, 0.48, 0); group.add(goldRim);
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.036, 8, 32), matGlow);
  coreRing.rotation.x = Math.PI / 2; coreRing.position.set(0, 0.58, 0); group.add(coreRing);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 8, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.9, 0.35) }));
  innerRing.rotation.x = Math.PI / 2; innerRing.position.set(0, 0.59, 0); group.add(innerRing);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.42), matGlow);
    fin.position.set(Math.sin(a) * 0.9, 0.48, Math.cos(a) * 0.9);
    fin.rotation.y = a; group.add(fin);
  }
  hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 1.02, 36),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.6, 3.8), transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  hoverRing.rotation.x = -Math.PI / 2; hoverRing.position.set(0, 0.09, 0); group.add(hoverRing);
  const hFlame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.45, 12), makeFlameMat(0.4, 2.8, 3.8));
  hFlame.rotation.x = Math.PI / 2; hFlame.position.set(0, 0.48, 1.56); hFlame.visible = false;
  group.add(hFlame); flameCones.push(hFlame);
  return { group, spinWheels, flameCones, hoverRing };
}

/**
 * v8 Sculpted Articulated Superhero Character Rig:
 * Layered armor plates, angular helmet with curved tinted visor, chin guard,
 * aero fin, segmented pauldrons, elbow/knee pads, gloved gauntlets, and dynamic hero packs!
 */
export function buildHeroRig(id: HeroId, _livery: BikeLiveryId): HeroRigResult {
  const group = new THREE.Group();
  const matDark = new THREE.MeshStandardMaterial({ color: '#141922', roughness: 0.56, metalness: 0.28 });
  const matGlove = new THREE.MeshStandardMaterial({ color: '#1a202c', roughness: 0.72, metalness: 0.14 });
  const matVisor = new THREE.MeshPhysicalMaterial({ color: '#0b223d', roughness: 0.04, metalness: 0.94, clearcoat: 1.0, envMapIntensity: 2.3 });
  const matWhite = new THREE.MeshPhysicalMaterial({ color: '#f2f6fb', roughness: 0.14, metalness: 0.35, clearcoat: 1.0 });

  let torsoColor = '#1c2432';
  let shoulderColor = '#d8282c';
  let helmColor = '#132036';
  let stripeColor = '#f5c238';
  let capeColor = '#d8282c';
  let capeWidth = 0.22;
  let capeLenBase = 1.05;
  let glowAccent: [number, number, number] = [0.45, 2.4, 3.6];
  let hasReactor = false;
  let hasWebLenses = false;
  let hasBackShield = false;
  let hasWingHelm = false;

  if (id === 'vajra') {
    torsoColor = '#a61818'; shoulderColor = '#eeb828'; helmColor = '#bd1818'; stripeColor = '#f5c226';
    capeColor = '#e6a818'; capeWidth = 0.18; glowAccent = [0.45, 2.9, 3.8]; hasReactor = true;
  } else if (id === 'jaal') {
    torsoColor = '#133a7e'; shoulderColor = '#d92228'; helmColor = '#d92228'; stripeColor = '#0c234d';
    capeColor = '#1d5ac8'; capeWidth = 0.16; glowAccent = [2.6, 2.8, 3.0]; hasWebLenses = true;
  } else if (id === 'kavach') {
    torsoColor = '#144491'; shoulderColor = '#eef4fa'; helmColor = '#113676'; stripeColor = '#e6edf6';
    capeColor = '#c82626'; capeWidth = 0.26; glowAccent = [0.7, 2.2, 3.8]; hasBackShield = true;
  } else if (id === 'toofan') {
    torsoColor = '#1b2230'; shoulderColor = '#c2d0e0'; helmColor = '#d4dfec'; stripeColor = '#2dd4ff';
    capeColor = '#c81c1c'; capeWidth = 0.48; capeLenBase = 1.28; glowAccent = [0.6, 2.6, 4.0]; hasWingHelm = true; hasReactor = true;
  }

  const matTorso = new THREE.MeshPhysicalMaterial({
    color: torsoColor,
    map: id === 'jaal' ? createWebSuitTexture() : null,
    roughness: 0.28,
    metalness: id === 'vajra' || id === 'toofan' ? 0.72 : 0.34,
    clearcoat: 0.85,
    envMapIntensity: 1.8
  });
  const matShoulder = new THREE.MeshPhysicalMaterial({ color: shoulderColor, roughness: 0.2, metalness: id === 'vajra' || id === 'toofan' ? 0.84 : 0.42, clearcoat: 1.0, envMapIntensity: 2.0 });
  const matHelm = new THREE.MeshPhysicalMaterial({ color: helmColor, roughness: 0.12, metalness: 0.65, clearcoat: 1.0, envMapIntensity: 2.1 });
  const matStripe = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.22, metalness: 0.58 });
  const matGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(...glowAccent) });

  // Sculpted Athletic Armored Torso (leaning aggressively forward)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.38, -0.06);
  bodyGroup.rotation.x = 0.58;
  group.add(bodyGroup);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.205, 0.26, 10, 16), matTorso);
  chest.scale.set(1.16, 1.0, 0.72);
  chest.position.set(0, 0.12, 0); chest.castShadow = true; bodyGroup.add(chest);
  const abs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.155, 0.24, 14), matDark);
  abs.scale.set(1.06, 1.0, 0.78);
  abs.position.set(0, -0.15, 0.01); bodyGroup.add(abs);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 6, 18), matStripe);
  belt.rotation.x = Math.PI / 2; belt.scale.set(1.08, 0.8, 1.0);
  belt.position.set(0, -0.25, 0.01); bodyGroup.add(belt);

  // Sleek contoured spine & back armor shell
  const backPlate = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.2, 8, 12), matShoulder);
  backPlate.scale.set(1.08, 1.0, 0.42);
  backPlate.position.set(0, 0.13, 0.135); backPlate.castShadow = true; bodyGroup.add(backPlate);
  // Crisp spine LED strip
  const spineStrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.22, 4, 8), matGlow);
  spineStrip.position.set(0, 0.13, 0.195); bodyGroup.add(spineStrip);
  // Contoured pectoral armor plates
  [-0.1, 0.1].forEach((px) => {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), matShoulder);
    pec.scale.set(1.0, 0.82, 0.45);
    pec.position.set(px, 0.19, -0.12); bodyGroup.add(pec);
  });

  // Contoured racing shoulder pauldrons tucked flush onto torso
  [-0.21, 0.21].forEach((sx) => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), matShoulder);
    pauldron.scale.set(0.95, 0.88, 1.12);
    pauldron.position.set(sx, 0.21, -0.02);
    pauldron.rotation.z = sx > 0 ? -0.32 : 0.32;
    pauldron.castShadow = true; bodyGroup.add(pauldron);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.013, 6, 16), matGlow);
    trim.position.set(sx, 0.19, -0.02);
    trim.rotation.x = Math.PI / 2;
    trim.rotation.y = sx > 0 ? -0.32 : 0.32;
    bodyGroup.add(trim);
  });

  if (hasReactor) {
    // Glowing Arc Core on chest AND twin back jet thrusters!
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 6), matGlow);
    core.rotation.x = Math.PI / 2; core.position.set(0, 0.18, -0.16); bodyGroup.add(core);
    const backCore = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.055, 6), matGlow);
    backCore.rotation.x = Math.PI / 2; backCore.position.set(0, 0.18, 0.21); bodyGroup.add(backCore);
    if (id === 'vajra') {
      [-0.14, 0.14].forEach((jx) => {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.26, 8), matStripe);
        pod.position.set(jx, 0.08, 0.22); bodyGroup.add(pod);
      });
    }
  }

  if (hasBackShield) {
    const sGroup = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.055, 28), new THREE.MeshPhysicalMaterial({ color: '#c82222', roughness: 0.16, metalness: 0.78, clearcoat: 1.0 }));
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.064, 24), matWhite);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.072, 20), new THREE.MeshPhysicalMaterial({ color: '#113f90', roughness: 0.18, metalness: 0.72 }));
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 5), matWhite);
    sGroup.add(outer, mid, inner, star);
    sGroup.rotation.x = Math.PI / 2;
    sGroup.position.set(0, 0.14, 0.24);
    bodyGroup.add(sGroup);
  }

  // Smooth aerodynamic neck collar connecting torso to helmet
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.16, 12), matDark);
  neck.position.set(0, 0.7, -0.2); group.add(neck);

  // Sculpted Full-Face MotoGP Racing Helmet (clean 360° silhouette, forward -Z visor!)
  const helmGroup = new THREE.Group();
  helmGroup.position.set(0, 0.86, -0.25);
  group.add(helmGroup);

  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.205, 26, 20), matHelm);
  shell.scale.set(0.92, 0.96, 1.14);
  shell.castShadow = true; helmGroup.add(shell);

  // Integrated sculpted lower-jaw chin bar (zero protruding cylinder snout!)
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 14), matHelm);
  chin.scale.set(1.06, 0.62, 1.05);
  chin.position.set(0, -0.095, -0.095);
  helmGroup.add(chin);
  const chinVent = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.04), matDark);
  chinVent.position.set(0, -0.092, -0.228);
  helmGroup.add(chinVent);

  // Curved mirrored wrap-around visor properly aligned straight forward (-Z = phi 1.5*PI!)
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.208, 24, 12, Math.PI * 1.5 - 0.72, 1.44, Math.PI * 0.34, Math.PI * 0.28),
    matVisor
  );
  visor.scale.set(0.94, 0.96, 1.15);
  helmGroup.add(visor);

  // Sleek tapered aero rear ducktail spoiler
  const rearFin = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.042, 0.19), matShoulder);
  rearFin.position.set(0, 0.1, 0.2); rearFin.rotation.x = -0.34; helmGroup.add(rearFin);
  // Smooth center racing crest stripe
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.02, 6, 22, Math.PI * 0.72), matStripe);
  crest.rotation.y = Math.PI / 2; crest.rotation.z = Math.PI * 0.16;
  crest.scale.set(1.12, 0.98, 1.0);
  crest.position.set(0, 0.015, 0.0);
  helmGroup.add(crest);
  // Crisp brow LED accent
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.04), matGlow);
  brow.position.set(0, 0.115, -0.185); helmGroup.add(brow);
  // Low-profile aerodynamic ear pods
  [-0.178, 0.178].forEach((ex) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.046, 0.032, 12), matDark);
    pod.rotation.z = Math.PI / 2; pod.position.set(ex, -0.01, 0.01); helmGroup.add(pod);
  });

  if (hasWebLenses) {
    const lensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.8, 3.0) });
    [-0.08, 0.08].forEach((lx) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.055, 0.03), lensMat);
      l.position.set(lx, 0.02, -0.195); l.rotation.z = lx > 0 ? 0.28 : -0.28; helmGroup.add(l);
    });
  }
  if (hasWingHelm) {
    const wMat = new THREE.MeshStandardMaterial({ color: '#eef4fc', roughness: 0.16, metalness: 0.88 });
    [-0.2, 0.2].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.04), wMat);
      wing.position.set(wx, 0.13, 0.06);
      wing.rotation.z = wx > 0 ? -0.45 : 0.45; wing.rotation.y = wx > 0 ? -0.35 : 0.35;
      helmGroup.add(wing);
    });
  }

  // Articulated Arms (upper arm + elbow pad + armored gauntlet + glove)
  [-1, 1].forEach((side) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.26, 0.56, -0.18),
      new THREE.Vector3(side * 0.38, 0.45, -0.44),
      new THREE.Vector3(side * 0.39, 0.36, -0.71)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.054, 8, false), matTorso));
    const elbow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.11), matShoulder);
    elbow.position.set(side * 0.38, 0.45, -0.44); group.add(elbow);
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.085, 0.12), matGlove);
    glove.position.set(side * 0.39, 0.36, -0.72); group.add(glove);

    // Articulated Legs + Knee Sliders + Riding Boots
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.16, 0.16, 0.16),
      new THREE.Vector3(side * 0.26, 0.0, -0.15),
      new THREE.Vector3(side * 0.22, -0.3, 0.04)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 10, 0.074, 8, false), matDark));
    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.1), matShoulder);
    knee.position.set(side * 0.28, 0.0, -0.17); group.add(knee);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.22), matGlove);
    boot.position.set(side * 0.22, -0.33, 0.0); group.add(boot);
  });

  // Dynamic fluttering cape / racing scarf
  const capeGeo = new THREE.PlaneGeometry(capeWidth, capeLenBase, 1, 6);
  capeGeo.translate(0, -capeLenBase * 0.5, 0);
  const capeMat = new THREE.MeshStandardMaterial({ color: capeColor, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
  const capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capeMesh.position.set(0, 0.74, 0.18);
  group.add(capeMesh);

  return { group, capeGeo, capeMat, capeWidth, capeLenBase };
}
