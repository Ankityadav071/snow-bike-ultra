import * as THREE from 'three';
import { createWetSurfaceMaterial } from '../engine/WetSurfaceMaterial';
import { CUSTOMER_PROFILES } from './recipes';
import type { CustomerNPC, PlanterPot } from './types';

export interface EmpireTextures {
  cobbleAlbedo: THREE.Texture;
  cobbleNormal: THREE.Texture;
  cobbleRough: THREE.Texture;
  plasterOchre: THREE.Texture;
  plasterTerracotta: THREE.Texture;
  plasterCream: THREE.Texture;
  plasterNormal: THREE.Texture;
  terracottaAlbedo: THREE.Texture;
  terracottaNormal: THREE.Texture;
  woodAlbedo: THREE.Texture;
  woodNormal: THREE.Texture;
  soilAlbedo: THREE.Texture;
  soilNormal: THREE.Texture;
  herbSprig: THREE.Texture;
  marigold: THREE.Texture;
  signChaiLab: THREE.Texture;
  signMandi: THREE.Texture;
  signMenu: THREE.Texture;
  neemFoliage: THREE.Texture;
}

export interface EmpireCollider {
  x0: number; x1: number; z0: number; z1: number;
}

export interface EmpireWorld {
  group: THREE.Group;
  planters: PlanterPot[];
  customers: CustomerNPC[];
  colliders: EmpireCollider[];
  brewPos: THREE.Vector3;
  packPos: THREE.Vector3;
  mandiPos: THREE.Vector3;
  helperGroup: THREE.Group;
  neonSignGroup: THREE.Group;
  kettleLiquid: THREE.Mesh;
  beacon: THREE.Group;
  setWeather(weather: 'sunny' | 'barish'): void;
  update(elapsed: number, dt: number): void;
}

function loadEmpTex(loader: THREE.TextureLoader, file: string, srgb: boolean, aniso: number, rx = 1, ry = 1, clamp = false): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      `./textures/empire/${file}`,
      (t) => {
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        t.repeat.set(rx, ry);
        t.anisotropy = aniso;
        resolve(t);
      },
      undefined,
      (err) => reject(new Error(`Failed to load empire/${file}: ${String(err)}`))
    );
  });
}

export async function loadEmpireTextures(renderer: THREE.WebGLRenderer, neemFoliage: THREE.Texture): Promise<EmpireTextures> {
  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const [
    cobbleAlbedo, cobbleNormal, cobbleRough,
    plasterOchre, plasterTerracotta, plasterCream, plasterNormal,
    terracottaAlbedo, terracottaNormal,
    woodAlbedo, woodNormal,
    soilAlbedo, soilNormal,
    herbSprig, marigold,
    signChaiLab, signMandi, signMenu
  ] = await Promise.all([
    loadEmpTex(loader, 'cobble_albedo.png', true, aniso, 16, 16),
    loadEmpTex(loader, 'cobble_normal.png', false, aniso, 16, 16),
    loadEmpTex(loader, 'cobble_rough.png', false, aniso, 16, 16),
    loadEmpTex(loader, 'plaster_ochre.png', true, aniso, 1, 1),
    loadEmpTex(loader, 'plaster_terracotta.png', true, aniso, 1, 1),
    loadEmpTex(loader, 'plaster_cream.png', true, aniso, 1, 1),
    loadEmpTex(loader, 'plaster_normal.png', false, aniso, 1, 1),
    loadEmpTex(loader, 'terracotta_albedo.png', true, aniso, 4, 4),
    loadEmpTex(loader, 'terracotta_normal.png', false, aniso, 4, 4),
    loadEmpTex(loader, 'wood_albedo.png', true, aniso, 2, 1),
    loadEmpTex(loader, 'wood_normal.png', false, aniso, 2, 1),
    loadEmpTex(loader, 'soil_albedo.png', true, aniso, 1, 1),
    loadEmpTex(loader, 'soil_normal.png', false, aniso, 1, 1),
    loadEmpTex(loader, 'herb_sprig_rgba.png', true, aniso, 1, 1, true),
    loadEmpTex(loader, 'marigold_rgba.png', true, aniso, 1, 1, true),
    loadEmpTex(loader, 'sign_chailab.png', true, aniso, 1, 1, true),
    loadEmpTex(loader, 'sign_mandi.png', true, aniso, 1, 1, true),
    loadEmpTex(loader, 'sign_menu.png', true, aniso, 1, 1, true)
  ]);

  return {
    cobbleAlbedo, cobbleNormal, cobbleRough,
    plasterOchre, plasterTerracotta, plasterCream, plasterNormal,
    terracottaAlbedo, terracottaNormal,
    woodAlbedo, woodNormal,
    soilAlbedo, soilNormal,
    herbSprig, marigold,
    signChaiLab, signMandi, signMenu,
    neemFoliage
  };
}

function makeHumanNPC(shirtHex: string, pantsHex = '#1f2937'): THREE.Group {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: '#b57b52', roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.88 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1b1613', roughness: 0.9 });

  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(0.48, 16),
    new THREE.MeshBasicMaterial({ color: '#100c08', transparent: true, opacity: 0.42, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.025; g.add(sh);

  const lLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.56, 6, 10), pantsMat); lLeg.position.set(-0.12, 0.44, 0); lLeg.castShadow = true; g.add(lLeg);
  const rLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.56, 6, 10), pantsMat); rLeg.position.set(0.12, 0.44, 0); rLeg.castShadow = true; g.add(rLeg);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.46, 8, 12), shirtMat); torso.position.y = 1.2; torso.castShadow = true; g.add(torso);
  const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.42, 6, 8), shirtMat); lArm.position.set(-0.3, 1.15, 0); lArm.rotation.z = 0.14; g.add(lArm);
  const rArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.42, 6, 8), shirtMat); rArm.position.set(0.3, 1.15, 0); rArm.rotation.z = -0.14; g.add(rArm);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), skinMat); head.position.y = 1.74; head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.188, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat); hair.position.y = 1.76; g.add(hair);
  return g;
}

function makeHaveliBuilding(
  w: number, h: number, d: number,
  wallMat: THREE.MeshStandardMaterial,
  woodMat: THREE.MeshStandardMaterial,
  awningHex: string,
  hasBalcony: boolean
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5; body.castShadow = true; body.receiveShadow = true; g.add(body);

  // Carved sandstone cornice & roof parapet wall
  const corniceMat = new THREE.MeshStandardMaterial({ color: '#c4aa82', roughness: 0.85 });
  const par = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.75, d + 0.5), corniceMat);
  par.position.y = h + 0.36; g.add(par);

  // Black Sintex rooftop tank!
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.35, 12), new THREE.MeshStandardMaterial({ color: '#161a20', roughness: 0.45 }));
  tank.position.set(w * 0.25, h + 1.1, 0); g.add(tank);

  // Recessed arched teak windows & shutters on front face (+Z)
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#142030', roughness: 0.12, metalness: 0.78, clearcoat: 0.9 });
  const cols = Math.max(2, Math.floor(w / 4.2));
  for (let row = 0; row < 2; row++) {
    const wy = row === 0 ? 5.2 : 9.0;
    if (wy + 1.4 > h) continue;
    for (let c = 0; c < cols; c++) {
      const wx = -w * 0.5 + ((c + 0.5) * w) / cols;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.0, 0.24), woodMat);
      frame.position.set(wx, wy, d * 0.5 + 0.06); g.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.6, 0.28), glassMat);
      pane.position.set(wx, wy, d * 0.5 + 0.08); g.add(pane);
    }
  }

  // Real 3D protruding jharokha balcony with wrought iron railing!
  if (hasBalcony && h >= 7.5) {
    const bSlab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.26, 1.65), corniceMat);
    bSlab.position.set(0, 4.05, d * 0.5 + 0.8); bSlab.castShadow = true; g.add(bSlab);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.92, 0.08), new THREE.MeshStandardMaterial({ color: '#1e242c', metalness: 0.75, roughness: 0.42 }));
    rail.position.set(0, 4.62, d * 0.5 + 1.56); g.add(rail);
  }

  // Ground floor cloth shop awning + warm glow inside shopfront!
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.86, 0.12, 2.1),
    new THREE.MeshStandardMaterial({ color: awningHex, roughness: 0.78, side: THREE.DoubleSide })
  );
  awning.position.set(0, 3.05, d * 0.5 + 1.0); awning.rotation.x = 0.22; awning.castShadow = true; g.add(awning);

  const shutter = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 2.75, 0.16), new THREE.MeshStandardMaterial({ color: '#4f5762', metalness: 0.65, roughness: 0.48 }));
  shutter.position.set(0, 1.38, d * 0.5 + 0.06); g.add(shutter);

  return g;
}

function makeNeemTree(foliageMat: THREE.MeshStandardMaterial, trunkMat: THREE.MeshStandardMaterial, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 4.2, 8), trunkMat);
  trunk.position.y = 2.1; trunk.castShadow = true; g.add(trunk);
  const cardGeo = new THREE.PlaneGeometry(5.4, 4.8);
  for (let i = 0; i < 4; i++) {
    const card = new THREE.Mesh(cardGeo, foliageMat);
    card.position.set(0, 4.7 + (i % 2) * 0.3, 0);
    card.rotation.y = (i / 4) * Math.PI + 0.2;
    card.rotation.x = i % 2 === 0 ? 0.14 : -0.14;
    card.castShadow = i < 2;
    g.add(card);
  }
  const crown = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), foliageMat);
  crown.rotation.x = -Math.PI / 2; crown.position.y = 5.9; g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

function makeFairyLightStrand(x0: number, z0: number, x1: number, z1: number, y: number): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 1.88, 0.85) });
  const count = 9;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const px = THREE.MathUtils.lerp(x0, x1, t);
    const pz = THREE.MathUtils.lerp(z0, z1, t);
    const py = y - Math.sin(t * Math.PI) * 1.15;
    pts.push(new THREE.Vector3(px, py, pz));
    if (i > 0 && i < count - 1) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), bulbMat);
      b.position.set(px, py - 0.08, pz); g.add(b);
    }
  }
  const cord = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.02, 4, false),
    new THREE.MeshBasicMaterial({ color: '#1b1d20' })
  );
  g.add(cord);
  return g;
}

export function buildEmpireWorld(tex: EmpireTextures, sunDir: THREE.Vector3): EmpireWorld {
  const group = new THREE.Group();
  const colliders: EmpireCollider[] = [];

  // Shared PBR Materials
  const cobbleDry = createWetSurfaceMaterial({
    albedo: tex.cobbleAlbedo, normal: tex.cobbleNormal, sunDir, wetness: 0.24, isNight: false, normalScale: 1.05
  });
  const cobbleWet = createWetSurfaceMaterial({
    albedo: tex.cobbleAlbedo, normal: tex.cobbleNormal, sunDir, wetness: 0.92, isNight: true, normalScale: 1.15
  });
  const plasterMats = [tex.plasterOchre, tex.plasterTerracotta, tex.plasterCream].map(
    (map) => new THREE.MeshStandardMaterial({ map, normalMap: tex.plasterNormal, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.88 })
  );
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.woodAlbedo, normalMap: tex.woodNormal, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.68 });
  const tileMat = new THREE.MeshStandardMaterial({ map: tex.terracottaAlbedo, normalMap: tex.terracottaNormal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, envMapIntensity: 1.3 });
  const soilMat = new THREE.MeshStandardMaterial({ map: tex.soilAlbedo, normalMap: tex.soilNormal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.95 });
  const clayMat = new THREE.MeshStandardMaterial({ color: '#b55634', roughness: 0.72 });
  const brassMat = new THREE.MeshPhysicalMaterial({ color: '#d4a02e', metalness: 0.94, roughness: 0.18, clearcoat: 0.65, envMapIntensity: 2.0 });
  const herbMat = new THREE.MeshStandardMaterial({ map: tex.herbSprig, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.78 });
  const garlandMat = new THREE.MeshStandardMaterial({ map: tex.marigold, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.82 });
  const neemMat = new THREE.MeshStandardMaterial({ map: tex.neemFoliage, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.86 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3520', roughness: 0.94 });

  // Ground: Old Delhi cobblestone street courtyard!
  const streetGround = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), cobbleDry);
  streetGround.rotation.x = -Math.PI / 2; streetGround.receiveShadow = true;
  streetGround.position.set(0, 0, -14);
  group.add(streetGround);

  // =========================================================================
  // 1. WALK-IN CHAI LAB SHOP (x: -6.4..+6.4, z: 1.8..12.2, open front at z=1.8)
  // =========================================================================
  const shopFloor = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.14, 10.8), tileMat);
  shopFloor.position.set(0, 0.07, 7.0); shopFloor.receiveShadow = true; group.add(shopFloor);

  // Interior walls (open front doorway spanning x = -2.6..+2.6)
  const addWall = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(cx, cy, cz); m.castShadow = true; m.receiveShadow = true; group.add(m);
    colliders.push({ x0: cx - sx * 0.5 - 0.35, x1: cx + sx * 0.5 + 0.35, z0: cz - sz * 0.5 - 0.35, z1: cz + sz * 0.5 + 0.35 });
  };
  addWall(0, 2.4, 12.2, 13.0, 4.8, 0.45, plasterMats[2]);      // Back wall
  addWall(-6.4, 2.4, 7.0, 0.45, 4.8, 10.8, plasterMats[2]);     // Left wall
  addWall(6.4, 2.4, 7.0, 0.45, 4.8, 10.8, plasterMats[2]);      // Right wall
  addWall(-4.5, 2.4, 1.8, 3.8, 4.8, 0.45, plasterMats[0]);      // Front-left
  addWall(4.5, 2.4, 1.8, 3.8, 4.8, 0.45, plasterMats[0]);       // Front-right
  // Shop ceiling roof slab + front header lintel
  const roof = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.45, 11.4), plasterMats[0]);
  roof.position.set(0, 4.95, 7.0); roof.castShadow = true; roof.receiveShadow = true; group.add(roof);
  const header = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.25, 0.52), plasterMats[0]);
  header.position.set(0, 4.2, 1.8); header.castShadow = true; group.add(header);

  // Festive hanging marigold garland across doorway!
  const garland = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.25), garlandMat);
  garland.position.set(0, 3.35, 1.52); group.add(garland);

  // DILLI CHAI LAB painted signboard over entrance
  const mainSign = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 1.45, 0.24),
    new THREE.MeshStandardMaterial({ map: tex.signChaiLab, roughness: 0.38, emissive: '#331008', emissiveIntensity: 0.25 })
  );
  mainSign.position.set(0, 5.25, 1.38); group.add(mainSign);

  // Upgradeable Golden Neon Signboard glow accent
  const neonSignGroup = new THREE.Group();
  const neonTube = new THREE.Mesh(
    new THREE.BoxGeometry(6.7, 0.14, 0.12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.85, 0.3) })
  );
  neonTube.position.set(0, 6.08, 1.36); neonSignGroup.add(neonTube);
  const neonTube2 = neonTube.clone(); neonTube2.position.y = 4.44; neonSignGroup.add(neonTube2);
  neonSignGroup.visible = false;
  group.add(neonSignGroup);

  // Warm cozy hanging brass pendant lamps inside shop
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.0, 0.95) });
  [[-2.8, 6.8], [2.8, 6.8], [0, 9.8]].forEach(([lx, lz]) => {
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.35, 12, 1, true), brassMat);
    shade.position.set(lx, 3.85, lz); group.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bulbMat);
    bulb.position.set(lx, 3.68, lz); group.add(bulb);
  });
  const shopGlow = new THREE.PointLight('#ffbf66', 18, 22, 1.6);
  shopGlow.position.set(0, 3.6, 7.6);
  group.add(shopGlow);

  // Chalkboard Menu on Back Wall
  const menuBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.45, 0.12),
    new THREE.MeshStandardMaterial({ map: tex.signMenu, roughness: 0.72 })
  );
  menuBoard.position.set(0, 3.05, 11.9); group.add(menuBoard);

  // --- A. 5 Clay Herb Planter Pots (Schedule-I Growing Station!) ---
  const planters: PlanterPot[] = [];
  for (let i = 0; i < 5; i++) {
    const px = -4.65;
    const pz = 3.6 + i * 1.6;
    const pg = new THREE.Group();
    pg.position.set(px, 0.14, pz);

    // Teak raised wooden stand + terracotta pot
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 1.1), woodMat);
    stand.position.y = 0.21; stand.castShadow = true; pg.add(stand);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.52, 16), clayMat);
    pot.position.y = 0.68; pot.castShadow = true; pg.add(pot);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), soilMat);
    soil.rotation.x = -Math.PI / 2; soil.position.y = 0.93; pg.add(soil);

    // Multi-card alpha-cutout growing herb plant!
    const plantGroup = new THREE.Group();
    plantGroup.position.y = 0.92;
    for (let k = 0; k < 3; k++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.92), herbMat);
      card.position.y = 0.42;
      card.rotation.y = (k / 3) * Math.PI;
      plantGroup.add(card);
    }
    plantGroup.scale.setScalar(0.01);
    pg.add(plantGroup);

    const statusRing = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.68, 24),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    statusRing.rotation.x = -Math.PI / 2; statusRing.position.y = 0.04; pg.add(statusRing);
    group.add(pg);

    planters.push({
      index: i, x: px, z: pz, crop: i < 2 ? 'adrak' : i === 2 ? 'elaichi' : null,
      growth: i === 0 ? 1.0 : i === 1 ? 0.55 : 0.25,
      watered: i === 0 ? true : i === 1,
      growthRate: 0.065,
      plantGroup, soilMesh: soil, statusRing,
      unlocked: i < 3
    });
  }

  // --- B. Hammered Brass Brewing & Mixing Station (Back Wall) ---
  const brewPos = new THREE.Vector3(0, 0, 9.8);
  const brewCounter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.96, 1.45), woodMat);
  brewCounter.position.set(0, 0.62, 10.95); brewCounter.castShadow = true; brewCounter.receiveShadow = true; group.add(brewCounter);
  // Glowing blue LPG stove ring
  const burner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.5, 2.8) }));
  burner.rotation.x = Math.PI / 2; burner.position.set(0, 1.13, 10.9); group.add(burner);
  // Gleaming hammered brass patila kettle
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.58, 20), brassMat);
  kettle.position.set(0, 1.42, 10.9); kettle.castShadow = true; group.add(kettle);
  const kettleLiquid = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 16),
    new THREE.MeshBasicMaterial({ color: '#c27a34' })
  );
  kettleLiquid.rotation.x = -Math.PI / 2; kettleLiquid.position.set(0, 1.72, 10.9); group.add(kettleLiquid);
  // Colorful spice jars lined beside kettle
  ['#f5b01e', '#5ea864', '#e85f8c', '#d9482e', '#f8e6b8'].forEach((col, ji) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.18, clearcoat: 1.0 }));
    jar.position.set(-1.35 + ji * 0.26 + (ji >= 2 ? 2.2 : 0), 1.24, 10.85);
    group.add(jar);
  });

  // --- C. Kulhad Packaging Bench (Right Wall) ---
  const packPos = new THREE.Vector3(4.0, 0, 6.4);
  const packBench = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.96, 3.6), woodMat);
  packBench.position.set(5.2, 0.62, 6.4); packBench.castShadow = true; packBench.receiveShadow = true; group.add(packBench);
  // Real pyramid stack of terracotta kulhads!
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3 - r; c++) {
      const kup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.2, 10), clayMat);
      kup.position.set(5.1, 1.2 + r * 0.19, 5.5 + c * 0.26 + r * 0.13);
      group.add(kup);
    }
  }
  // Kraft delivery gift boxes
  const boxMat = new THREE.MeshStandardMaterial({ color: '#b88b52', roughness: 0.85 });
  const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.45, 0.68), boxMat);
  box1.position.set(5.15, 1.32, 7.25); box1.castShadow = true; group.add(box1);

  // Auto-helper NPC ("Chhotu", hidden until hired!)
  const helperGroup = makeHumanNPC('#16a34a', '#1e293b');
  helperGroup.position.set(-3.2, 0.14, 9.6);
  helperGroup.visible = false;
  group.add(helperGroup);

  // =========================================================================
  // 2. SEAMLESS OLD DELHI BAZAAR STREET (walk right out front!)
  // =========================================================================
  const haveliDefs: [number, number, number, number, number, number, string, boolean][] = [
    [-16, 7.5, 12, 12.5, 11, 1, '#c2410c', true],
    [16, 7.5, 12, 13.5, 11, 0, '#0e7490', true],
    [-26, -12, 12, 13, 14, 0, '#b91c1c', true],
    [-26, -28, 12, 15, 14, 2, '#15803d', true],
    [28, -10, 12, 14, 14, 1, '#d97706', true],
    [28, -26, 12, 12, 14, 0, '#9333ea', true],
    [-12, -46, 16, 14, 10, 1, '#0284c7', true],
    [12, -46, 18, 15, 10, 0, '#b91c1c', true],
    [0, -48, 12, 12, 8, 2, '#d97706', false]
  ];
  haveliDefs.forEach(([bx, bz, bw, bh, bd, mi, awn, bal]) => {
    const h = makeHaveliBuilding(bw, bh, bd, plasterMats[mi], woodMat, awn, bal);
    h.position.set(bx, 0, bz);
    if (bx < -20) h.rotation.y = Math.PI / 2;
    else if (bx > 20) h.rotation.y = -Math.PI / 2;
    group.add(h);
    colliders.push({ x0: bx - bw * 0.5 - 0.6, x1: bx + bw * 0.5 + 0.6, z0: bz - bd * 0.5 - 0.6, z1: bz + bd * 0.5 + 0.6 });
  });

  // Hanging festive fairy light strands crisscrossing the bazaar!
  [
    [-14, -4, 14, -4, 7.2],
    [-16, -18, 16, -18, 7.6],
    [-16, -32, 16, -32, 7.4]
  ].forEach(([x0, z0, x1, z1, y]) => group.add(makeFairyLightStrand(x0, z0, x1, z1, y)));

  // Lush Neem Trees & Warm Bazaar Lanterns
  [[-6, -18], [10, -22], [22, -26], [-18, -32], [8, -4]].forEach(([tx, tz], i) => {
    const tree = makeNeemTree(neemMat, trunkMat, 0.92 + (i % 2) * 0.14);
    tree.position.set(tx, 0, tz); group.add(tree);
  });

  // --- Wholesale Spice Market Stall: KHARI BAOLI MANDI ---
  const mandiPos = new THREE.Vector3(-15.5, 0, -21);
  const mandiGroup = new THREE.Group();
  mandiGroup.position.set(-18.2, 0, -21);
  mandiGroup.rotation.y = Math.PI / 2;
  const mCounter = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.05, 2.2), woodMat);
  mCounter.position.y = 0.52; mCounter.castShadow = true; mandiGroup.add(mCounter);
  const mRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 3.4), new THREE.MeshStandardMaterial({ color: '#0f6b4e', roughness: 0.72 }));
  mRoof.position.set(0, 3.1, 0.3); mRoof.rotation.x = 0.15; mandiGroup.add(mRoof);
  const mSign = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.35, 0.2), new THREE.MeshStandardMaterial({ map: tex.signMandi, roughness: 0.42 }));
  mSign.position.set(0, 3.9, 1.0); mandiGroup.add(mSign);
  // Colorful open burlap spice sacks (turmeric, chili, cardamom, saffron!)
  ['#f5b01e', '#c92a2a', '#2b8a3e', '#f76707'].forEach((sc, si) => {
    const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.72, 12), new THREE.MeshStandardMaterial({ color: '#8f724d', roughness: 0.92 }));
    sack.position.set(-2.0 + si * 1.35, 0.36, 1.5); mandiGroup.add(sack);
    const spice = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.32, 12), new THREE.MeshStandardMaterial({ color: sc, roughness: 0.85 }));
    spice.position.set(-2.0 + si * 1.35, 0.86, 1.5); mandiGroup.add(spice);
  });
  const mRing = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 2.7, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 2.4, 1.5), side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthWrite: false })
  );
  mRing.rotation.x = -Math.PI / 2; mRing.position.set(0, 0.06, 2.8); mandiGroup.add(mRing);
  group.add(mandiGroup);

  // Decorative parked vintage green-yellow auto-rickshaw down the lane!
  const parkedAuto = new THREE.Group();
  const aGreen = new THREE.MeshPhysicalMaterial({ color: '#0d7a36', roughness: 0.26, clearcoat: 0.9 });
  const aYellow = new THREE.MeshPhysicalMaterial({ color: '#f7c116', roughness: 0.28, clearcoat: 0.85 });
  const ab = new THREE.Mesh(new THREE.CapsuleGeometry(0.66, 1.25, 8, 12), aGreen);
  ab.rotation.x = Math.PI / 2; ab.scale.set(1, 1, 0.58); ab.position.y = 0.62; ab.castShadow = true; parkedAuto.add(ab);
  const ac = new THREE.Mesh(new THREE.CapsuleGeometry(0.64, 0.95, 8, 12), aYellow);
  ac.rotation.x = Math.PI / 2; ac.scale.set(1, 1, 0.6); ac.position.set(0, 1.15, 0.15); parkedAuto.add(ac);
  parkedAuto.position.set(12.2, 0, -6.5); parkedAuto.rotation.y = 0.42;
  group.add(parkedAuto);

  // --- 5 Quirky Delhi Customer NPCs standing in bazaar hangouts ---
  const customers: CustomerNPC[] = CUSTOMER_PROFILES.map((cp) => {
    const npcGroup = makeHumanNPC(cp.shirtHex);
    npcGroup.position.set(cp.x, 0, cp.z);
    npcGroup.rotation.y = cp.rotY;
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.0, 0.3) })
    );
    marker.position.y = 2.55;
    marker.visible = false;
    npcGroup.add(marker);
    group.add(npcGroup);
    return {
      ...cp, loyalty: 40, group: npcGroup, marker
    };
  });

  // Delicate glowing golden beacon + ground ring above active delivery customer
  const beacon = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.55, 11, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.05, 0.28), transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  beam.position.y = 5.5; beacon.add(beam);
  const bRing = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 0.96, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.35, 0.25), side: THREE.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false })
  );
  bRing.rotation.x = -Math.PI / 2; bRing.position.y = 0.06; beacon.add(bRing);
  beacon.visible = false;
  group.add(beacon);

  function setWeather(w: 'sunny' | 'barish'): void {
    streetGround.material = w === 'barish' ? cobbleWet : cobbleDry;
    shopGlow.intensity = w === 'barish' ? 28 : 18;
  }

  function update(elapsed: number, dt: number): void {
    // Update visual growth & status ring color of all 5 herb planters!
    for (const p of planters) {
      p.plantGroup.parent!.visible = p.unlocked;
      if (!p.unlocked) continue;
      if (p.crop) {
        if (p.watered && p.growth < 1) {
          p.growth = Math.min(1, p.growth + p.growthRate * dt);
        }
        const sc = 0.22 + p.growth * 0.88;
        p.plantGroup.scale.setScalar(sc);
        p.plantGroup.rotation.z = Math.sin(elapsed * 2.2 + p.index) * 0.04;
      } else {
        p.plantGroup.scale.setScalar(0.01);
      }
      const rMat = p.statusRing.material as THREE.MeshBasicMaterial;
      if (!p.crop) rMat.color.set('#e2e8f0');
      else if (p.growth >= 1) rMat.color.set('#ffd84d');
      else if (!p.watered) rMat.color.set('#38bdf8');
      else rMat.color.set('#22c55e');
      p.soilMesh.material = soilMat;
    }

    // Subtle idle breathing & bobbing diamond marker on customers
    for (const c of customers) {
      c.group.position.y = Math.sin(elapsed * 2.1 + c.x) * 0.025;
      c.marker.rotation.y = elapsed * 2.5;
      c.marker.position.y = 2.55 + Math.sin(elapsed * 3.8) * 0.1;
    }
    beacon.rotation.y = elapsed * 1.4;
    if (helperGroup.visible) {
      helperGroup.position.x = -3.2 + Math.sin(elapsed * 1.2) * 0.6;
      helperGroup.position.z = 5.4 + Math.cos(elapsed * 0.9) * 2.2;
    }
  }

  return {
    group, planters, customers, colliders,
    brewPos, packPos, mandiPos, helperGroup, neonSignGroup, kettleLiquid, beacon,
    setWeather, update
  };
}
