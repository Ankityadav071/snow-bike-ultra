import * as THREE from 'three';

export function createGoldCoinRefs() {
  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.09, 16);
  coinGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.TorusGeometry(0.4, 0.045, 6, 18);
  rimGeo.rotateY(Math.PI / 2);
  const matGold = new THREE.MeshPhysicalMaterial({
    color: '#ffd43b',
    emissive: '#b87608',
    emissiveIntensity: 0.45,
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 1.0,
    envMapIntensity: 2.1
  });
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d')!;
  const rg = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  rg.addColorStop(0.0, 'rgba(255, 224, 96, 0.72)');
  rg.addColorStop(0.55, 'rgba(255, 192, 42, 0.22)');
  rg.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, 64, 64);
  const matGlow = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const glowGeo = new THREE.PlaneGeometry(1.1, 1.1);
  return () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(coinGeo, matGold), new THREE.Mesh(rimGeo, matGold));
    const halo = new THREE.Mesh(glowGeo, matGlow); halo.rotation.x = -Math.PI / 2; halo.position.y = -0.45; g.add(halo);
    return g;
  };
}

export function createDiamondRefs() {
  const gemGeo = new THREE.OctahedronGeometry(0.56, 0);
  gemGeo.scale(0.88, 1.25, 0.88);
  const ringGeo = new THREE.TorusGeometry(0.68, 0.032, 6, 20);
  const matGem = new THREE.MeshPhysicalMaterial({
    color: '#4cf2ff',
    emissive: '#0896b8',
    emissiveIntensity: 0.82,
    roughness: 0.06,
    metalness: 0.45,
    clearcoat: 1.0,
    envMapIntensity: 2.2
  });
  const matRing = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.8, 3.6), transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d')!;
  const rg = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  rg.addColorStop(0.0, 'rgba(92, 240, 255, 0.85)');
  rg.addColorStop(0.5, 'rgba(42, 178, 255, 0.3)');
  rg.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, 64, 64);
  const matGlow = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
  const glowGeo = new THREE.PlaneGeometry(1.7, 1.7);
  return () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(gemGeo, matGem), new THREE.Mesh(ringGeo, matRing));
    const halo = new THREE.Mesh(glowGeo, matGlow); halo.rotation.x = -Math.PI / 2; halo.position.y = -0.68; g.add(halo);
    return g;
  };
}

export function createSurgePowerUpRefs() {
  const starGeo = new THREE.OctahedronGeometry(0.5, 0);
  const ringGeo = new THREE.TorusGeometry(0.76, 0.042, 8, 24);
  const matStar = new THREE.MeshPhysicalMaterial({ color: '#ffdf38', emissive: '#e69408', emissiveIntensity: 0.78, roughness: 0.14, metalness: 0.88, clearcoat: 1.0 });
  const matRing = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.5, 0.4), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  return () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(starGeo, matStar), new THREE.Mesh(ringGeo, matRing));
    g.scale.setScalar(1.08);
    return g;
  };
}

export function createCityBus(
  shared: {
    matRubber: THREE.MeshStandardMaterial;
    matDark: THREE.MeshStandardMaterial;
    matGlass: THREE.MeshPhysicalMaterial;
    matHeadlight: THREE.MeshBasicMaterial;
    matTaillight: THREE.MeshBasicMaterial;
    matShadow: THREE.MeshBasicMaterial;
  },
  bodyColor = '#d9541a',
  stripeColor = '#f5d24b'
): THREE.Group {
  const g = new THREE.Group();
  const matBody = new THREE.MeshPhysicalMaterial({ color: bodyColor, roughness: 0.3, metalness: 0.2, clearcoat: 0.7 });
  const matStripe = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.45 });
  const matLed = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.8, 0.3) });

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 10.6), shared.matShadow);
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.58, 2.55, 9.6), matBody);
  hull.position.set(0, 1.65, 0); hull.castShadow = true; hull.receiveShadow = true; g.add(hull);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.38, 9.64), matStripe);
  stripe.position.set(0, 1.18, 0); g.add(stripe);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.24, 9.4), new THREE.MeshStandardMaterial({ color: '#e6edf4', roughness: 0.65 }));
  roof.position.set(0, 3.04, 0); g.add(roof);
  const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 2.6), new THREE.MeshStandardMaterial({ color: '#ced8e2', roughness: 0.55 }));
  acPod.position.set(0, 3.3, -0.6); g.add(acPod);

  // Side windows band
  [-1.31, 1.31].forEach((sx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.96, 8.2), shared.matGlass);
    win.position.set(sx, 2.08, 0); g.add(win);
  });
  const frontWin = new THREE.Mesh(new THREE.BoxGeometry(2.28, 1.25, 0.08), shared.matGlass);
  frontWin.position.set(0, 2.02, -4.82); g.add(frontWin);
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.88, 0.08), shared.matGlass);
  rearWin.position.set(0, 2.15, 4.82); g.add(rearWin);
  const led = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.26, 0.08), matLed);
  led.position.set(0, 2.75, 4.82); g.add(led);

  [-0.95, 0.95].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.08), shared.matTaillight);
    tl.position.set(tx, 0.96, 4.82); g.add(tl);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.08), shared.matHeadlight);
    hl.position.set(tx, 0.92, -4.82); g.add(hl);
  });
  const wGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 16); wGeo.rotateZ(Math.PI / 2);
  for (const wz of [-3.1, 2.8]) {
    for (const wx of [-1.22, 1.22]) {
      const tire = new THREE.Mesh(wGeo, shared.matRubber);
      tire.position.set(wx, 0.48, wz); tire.castShadow = true; g.add(tire);
    }
  }
  return g;
}

export function createSedanCar(
  shared: {
    matRubber: THREE.MeshStandardMaterial;
    matDark: THREE.MeshStandardMaterial;
    matGlass: THREE.MeshPhysicalMaterial;
    matHeadlight: THREE.MeshBasicMaterial;
    matTaillight: THREE.MeshBasicMaterial;
    matShadow: THREE.MeshBasicMaterial;
  },
  bodyColor = '#d6dce6'
): THREE.Group {
  const g = new THREE.Group();
  const matBody = new THREE.MeshPhysicalMaterial({ color: bodyColor, roughness: 0.2, metalness: 0.45, clearcoat: 1.0, envMapIntensity: 1.8 });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 4.6), shared.matShadow);
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.62, 4.1), matBody);
  chassis.position.set(0, 0.62, 0); chassis.castShadow = true; chassis.receiveShadow = true; g.add(chassis);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.56, 2.25), matBody);
  cabin.position.set(0, 1.18, 0.14); cabin.castShadow = true; g.add(cabin);
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 0.08), shared.matGlass);
  rearWin.position.set(0, 1.18, 1.26); rearWin.rotation.x = 0.34; g.add(rearWin);
  const frontWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 0.08), shared.matGlass);
  frontWin.position.set(0, 1.18, -0.98); frontWin.rotation.x = -0.34; g.add(frontWin);
  [-0.68, 0.68].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.08), shared.matTaillight);
    tl.position.set(tx, 0.72, 2.06); g.add(tl);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), shared.matHeadlight);
    hl.position.set(tx, 0.66, -2.06); g.add(hl);
  });
  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14); wGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.92, -1.28], [0.92, -1.28], [-0.92, 1.28], [0.92, 1.28]]) {
    const tire = new THREE.Mesh(wGeo, shared.matRubber); tire.position.set(wx, 0.32, wz); tire.castShadow = true; g.add(tire);
  }
  return g;
}

export function createRiotBruiser(matShadow: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  const matArmor = new THREE.MeshPhysicalMaterial({ color: '#241b26', roughness: 0.42, metalness: 0.58 });
  const matAccent = new THREE.MeshStandardMaterial({ color: '#b52222', roughness: 0.48, metalness: 0.32 });
  const matVisor = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 0.35, 0.2) });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), matShadow);
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);

  [-0.24, 0.24].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.56, 6, 8), matArmor);
    leg.position.set(lx, 0.46, 0); leg.castShadow = true; g.add(leg);
  });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.56), matArmor);
  torso.position.set(0, 1.25, 0); torso.castShadow = true; g.add(torso);
  [-0.56, 0.56].forEach((sx) => {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), matAccent);
    pad.position.set(sx, 1.58, 0); g.add(pad);
  });
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.44), matArmor);
  head.position.set(0, 1.9, 0); head.castShadow = true; g.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.08), matVisor);
  visor.position.set(0, 1.92, 0.22); g.add(visor);
  // Heavy glowing baton/club
  const club = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 1.05, 8), matAccent);
  club.position.set(0.64, 1.48, 0.28); club.rotation.x = 0.65; g.add(club);
  g.scale.setScalar(1.06);
  return g;
}

export function createSyndicateDrone(): THREE.Group {
  const g = new THREE.Group();
  const matMetal = new THREE.MeshStandardMaterial({ color: '#1b2430', roughness: 0.28, metalness: 0.82 });
  const matEye = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 0.35, 0.2) });
  const matBlade = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 2.5, 3.6), transparent: true, opacity: 0.72, side: THREE.DoubleSide });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), matMetal);
  body.scale.set(1.3, 0.62, 1.1); body.position.set(0, 2.28, 0); body.castShadow = true; g.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), matEye);
  eye.position.set(0, 2.24, 0.5); g.add(eye);

  // Quad rotor arms + spinning discs
  for (const [rx, rz] of [[-0.86, -0.58], [0.86, -0.58], [-0.86, 0.58], [0.86, 0.58]]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.9), matMetal);
    arm.position.set(rx * 0.52, 2.34, rz * 0.52); arm.lookAt(rx, 2.34, rz); g.add(arm);
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.42, 14), matBlade);
    disc.rotation.x = -Math.PI / 2; disc.position.set(rx, 2.44, rz); g.add(disc);
  }
  // Warning ground laser cone (visual cue: SLIDE ↓ or STRIKE ⚔️!)
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.75, 2.0, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 0.25, 0.2), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  beam.position.set(0, 1.15, 0); g.add(beam);
  return g;
}

export function createSpeedBreaker(width = 14.2): THREE.Mesh {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f5c226' : '#1b1f26';
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(2, 1);
  const geo = new THREE.CylinderGeometry(0.28, 0.28, width, 10, 1, false, 0, Math.PI);
  geo.rotateZ(Math.PI / 2);
  geo.scale(1, 0.52, 2.2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 }));
  mesh.receiveShadow = true;
  return mesh;
}

export function createWetPuddle(): THREE.Mesh {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d')!;
  const rg = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  rg.addColorStop(0.0, 'rgba(65, 148, 224, 0.58)');
  rg.addColorStop(0.65, 'rgba(42, 108, 178, 0.34)');
  rg.addColorStop(1.0, 'rgba(20, 62, 118, 0.0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 5.2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}
