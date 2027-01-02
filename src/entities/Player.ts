import * as THREE from 'three';
import { getHeroDef, getVehicleDef, type HeroId, type VehicleId } from './Roster.ts';
import { buildHeroRig, buildVehicleRig, type HeroRigResult, type VehicleRigResult } from './VehicleBuilder.ts';

export type BikeLiveryId = 'blue' | 'saffron' | 'emerald';

export const BIKE_LIVERIES: Record<
  BikeLiveryId,
  { body: string; accent: string; helmet: string; frame: string; flameA: [number, number, number] }
> = {
  blue: { body: '#0e60cf', accent: '#d62e2a', helmet: '#f0f4f8', frame: '#d62e2a', flameA: [2.8, 1.65, 0.35] },
  saffron: { body: '#ea6c12', accent: '#f5c84b', helmet: '#1a1f28', frame: '#f2b81a', flameA: [1.0, 2.2, 3.0] },
  emerald: { body: '#0d8a55', accent: '#f2c138', helmet: '#f2f5f7', frame: '#e8aa1e', flameA: [0.8, 2.8, 1.6] }
};

/**
 * Modular Player Rig supporting 6 unlockable Vehicles x 5 original Superhero-inspired Characters,
 * live livery swaps on Agni Bike, soft road-hugging headlight pool, dynamic night PointLight,
 * 3-hit Combo Strike slash arcs, and Super Ultimate shockwave ring!
 */
export class PlayerRig {
  public readonly root = new THREE.Group();
  public readonly visual = new THREE.Group();
  public readonly bikeBody = new THREE.Group();
  public readonly frontFork = new THREE.Group();
  public readonly rearWheel = new THREE.Group();
  public readonly frontWheel = new THREE.Group();
  public readonly riderMount = new THREE.Group();
  public readonly shadowBlob: THREE.Mesh;

  private wheelAngle = 0;
  private readonly rearRadius = 0.44;
  private readonly frontRadius = 0.42;
  private readonly bikeFlameCones: THREE.Mesh[] = [];
  private activeVehicleId: VehicleId = 'sport_bike';
  private activeHeroId: HeroId = 'rider';
  private activeLivery: BikeLiveryId = 'blue';
  private customVehicleRig: VehicleRigResult | null = null;
  private activeHeroRig: HeroRigResult;

  private readonly headlightBeam: THREE.Mesh;
  private readonly headlightLight: THREE.PointLight;
  private readonly tailRoadGlow: THREE.Mesh;
  private readonly hornRing: THREE.Mesh;
  private readonly shieldGroup: THREE.Group;
  private readonly shieldShell: THREE.Mesh;
  private readonly shieldWire: THREE.Mesh;
  private readonly magnetRing: THREE.Mesh;
  private readonly magnetRingOuter: THREE.Mesh;
  private readonly strikeSlash: THREE.Mesh;
  private readonly superRing: THREE.Mesh;
  private hornRingLife = 0;
  private strikeLife = 0;
  private strikeDuration = 0.28;
  private strikeScaleBase = 0.85;
  private superLife = 0;

  private readonly matBody: THREE.MeshPhysicalMaterial;
  private readonly matAccent: THREE.MeshPhysicalMaterial;
  private readonly matFlame: THREE.MeshBasicMaterial;

  constructor() {
    this.root.add(this.visual);
    this.visual.add(this.bikeBody);

    const def = BIKE_LIVERIES.blue;
    this.matBody = new THREE.MeshPhysicalMaterial({ color: def.body, roughness: 0.14, metalness: 0.56, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.9 });
    const matWhite = new THREE.MeshPhysicalMaterial({ color: '#eef3f9', roughness: 0.18, metalness: 0.25, clearcoat: 0.9, envMapIntensity: 1.6 });
    const matAlloy = new THREE.MeshStandardMaterial({ color: '#bac6d4', roughness: 0.26, metalness: 0.85, envMapIntensity: 1.6 });
    const matFrame = new THREE.MeshStandardMaterial({ color: '#20262f', roughness: 0.42, metalness: 0.72 });
    const matGold = new THREE.MeshStandardMaterial({ color: '#d8a62e', roughness: 0.2, metalness: 0.92, envMapIntensity: 1.8 });
    const matChrome = new THREE.MeshStandardMaterial({ color: '#eef4fa', roughness: 0.12, metalness: 0.96, envMapIntensity: 2.0 });
    const matRubber = new THREE.MeshStandardMaterial({ color: '#181a1f', roughness: 0.9, metalness: 0.04 });
    const matLeather = new THREE.MeshStandardMaterial({ color: '#1a1e26', roughness: 0.62, metalness: 0.08 });
    const matCarbon = new THREE.MeshStandardMaterial({ color: '#232830', roughness: 0.34, metalness: 0.42 });
    this.matAccent = new THREE.MeshPhysicalMaterial({ color: def.accent, roughness: 0.28, metalness: 0.24, clearcoat: 0.8 });
    const matVisor = new THREE.MeshPhysicalMaterial({ color: '#123e73', roughness: 0.05, metalness: 0.9, clearcoat: 1.0, envMapIntensity: 2.2 });
    const matTaillight = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.05, 0.3, 0.22) });
    const matHeadlight = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.5, 1.9) });
    this.matFlame = new THREE.MeshBasicMaterial({ color: new THREE.Color(...def.flameA), transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });

    const buildWheel = (outerR: number, width: number, isRear: boolean): THREE.Group => {
      const wg = new THREE.Group();
      const tubeR = width * 0.46;
      const majorR = outerR - tubeR;
      const tire = new THREE.Mesh(new THREE.TorusGeometry(majorR, tubeR, 16, 32), matRubber);
      tire.rotation.y = Math.PI / 2; tire.castShadow = true; wg.add(tire);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(majorR * 0.72, 0.042, 10, 28), matFrame);
      rim.rotation.y = Math.PI / 2; wg.add(rim);
      const rimStripe = new THREE.Mesh(new THREE.TorusGeometry(majorR * 0.76, 0.012, 6, 28), this.matBody);
      rimStripe.rotation.y = Math.PI / 2; rimStripe.position.x = isRear ? 0.055 : -0.045; wg.add(rimStripe);
      const rimStripe2 = rimStripe.clone(); rimStripe2.position.x = -rimStripe.position.x; wg.add(rimStripe2);
      const spGeo = new THREE.CylinderGeometry(0.018, 0.014, majorR * 1.4, 6);
      for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(spGeo, matAlloy); sp.rotation.x = (i / 5) * Math.PI; wg.add(sp); }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, width * 0.88, 14), matFrame);
      hub.rotation.z = Math.PI / 2; wg.add(hub);
      const rotor = new THREE.Mesh(new THREE.TorusGeometry(outerR * 0.38, 0.032, 6, 20), matChrome);
      rotor.rotation.y = Math.PI / 2; rotor.position.x = isRear ? 0.13 : -0.105; wg.add(rotor);
      return wg;
    };

    // === v8 High-Detail MotoGP Streetfighter "Agni R1" Superbike ===
    const matCaliper = new THREE.MeshPhysicalMaterial({ color: '#e02424', roughness: 0.24, metalness: 0.55, clearcoat: 0.9 });
    const matDrl = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.9, 3.2) });

    this.rearWheel.add(buildWheel(this.rearRadius, 0.32, true));
    const rCal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.12), matCaliper);
    rCal.position.set(0.14, 0.18, 0.08); this.rearWheel.add(rCal);
    this.rearWheel.position.set(0, this.rearRadius, 0.88);
    this.bikeBody.add(this.rearWheel);

    // Sculpted aluminum truss swingarm + rear hugger + glowing red mono-shock coil
    [-0.2, 0.2].forEach((sx) => {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.56, 0.06), new THREE.Vector3(sx * 1.04, 0.52, 0.5), new THREE.Vector3(sx, this.rearRadius, 0.88)
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.044, 8, false), matAlloy);
      arm.castShadow = true; this.bikeBody.add(arm);
    });
    const hugger = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.3, 14, 1, true, Math.PI * 0.5 - 0.82, 1.5), matCarbon);
    hugger.rotation.z = Math.PI / 2; hugger.position.set(0, this.rearRadius, 0.88); this.bikeBody.add(hugger);
    const monoShock = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.38, 10), matCaliper);
    monoShock.position.set(0, 0.7, 0.36); monoShock.rotation.x = 0.52; this.bikeBody.add(monoShock);

    // Ribbed twin-cylinder engine block + radiator core + belly pan
    const crank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.56), matFrame);
    crank.position.set(0, 0.62, -0.02); crank.castShadow = true; this.bikeBody.add(crank);
    const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.08), matAlloy);
    radiator.position.set(0, 0.68, -0.34); radiator.rotation.x = 0.28; this.bikeBody.add(radiator);
    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.78), matCarbon);
    belly.position.set(0, 0.4, -0.08); belly.rotation.x = 0.06; this.bikeBody.add(belly);

    // Exposed angular trellis frame tubes
    [-0.2, 0.2].forEach((fx) => {
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fx * 0.9, 1.08, -0.48), new THREE.Vector3(fx * 1.15, 0.9, -0.06),
        new THREE.Vector3(fx, 0.94, 0.48), new THREE.Vector3(fx * 0.72, 1.12, 0.92)
      ]);
      this.bikeBody.add(new THREE.Mesh(new THREE.TubeGeometry(fCurve, 16, 0.028, 8, false), this.matAccent));
    });

    // Crisp angular sculpted superbike fuel tank + aero side fairing winglets!
    const tankShape = new THREE.Shape();
    tankShape.moveTo(-0.56, 0.9);
    tankShape.lineTo(-0.46, 1.2);
    tankShape.quadraticCurveTo(-0.18, 1.32, 0.14, 1.2);
    tankShape.lineTo(0.36, 0.98);
    tankShape.lineTo(-0.12, 0.84);
    tankShape.closePath();
    const tankGeo = new THREE.ExtrudeGeometry(tankShape, { depth: 0.38, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.05, bevelSegments: 3 });
    tankGeo.rotateY(-Math.PI / 2); tankGeo.translate(0.19, 0, 0);
    const tank = new THREE.Mesh(tankGeo, this.matBody); tank.castShadow = true; this.bikeBody.add(tank);

    // Side fairing cowls & MotoGP aero winglets
    [-0.285, 0.285].forEach((sx) => {
      const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.64), this.matBody);
      shroud.position.set(sx, 0.86, -0.24); shroud.rotation.x = 0.22; shroud.rotation.z = sx > 0 ? -0.14 : 0.14;
      shroud.castShadow = true; this.bikeBody.add(shroud);
      const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 0.18), matCarbon);
      winglet.position.set(sx * 1.28, 0.88, -0.44); winglet.rotation.z = sx > 0 ? -0.22 : 0.22;
      this.bikeBody.add(winglet);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.56), matWhite);
      stripe.position.set(sx * 1.03, 0.98, -0.16); stripe.rotation.x = 0.16; this.bikeBody.add(stripe);
    });

    // Stepped Alcantara race seat + sharp swept tail cowl + boomerang LED brake light
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.58), matLeather);
    seat.position.set(0, 0.99, 0.34); seat.rotation.x = -0.06; this.bikeBody.add(seat);
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0.36, 0.96);
    tailShape.lineTo(0.74, 1.1);
    tailShape.lineTo(1.22, 1.22);
    tailShape.lineTo(1.16, 1.04);
    tailShape.lineTo(0.68, 0.9);
    tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 });
    tailGeo.rotateY(-Math.PI / 2); tailGeo.translate(0.11, 0, 0);
    const tail = new THREE.Mesh(tailGeo, this.matBody); tail.castShadow = true; this.bikeBody.add(tail);
    const tailGlowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 1.14, 1.18), new THREE.Vector3(0, 1.2, 1.28), new THREE.Vector3(0.18, 1.14, 1.18)
    ]);
    this.bikeBody.add(new THREE.Mesh(new THREE.TubeGeometry(tailGlowCurve, 10, 0.032, 8, false), matTaillight));
    const plateBracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.04), matCarbon);
    plateBracket.position.set(0, 0.96, 1.22); plateBracket.rotation.x = -0.5; this.bikeBody.add(plateBracket);

    // Twin upswept titanium-carbon exhausts + nitro flame cones
    [-0.23, 0.23].forEach((ex) => {
      const pipeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ex * 0.72, 0.54, -0.26), new THREE.Vector3(ex * 1.08, 0.5, 0.22),
        new THREE.Vector3(ex * 1.14, 0.72, 0.68), new THREE.Vector3(ex * 1.1, 0.92, 1.06)
      ]);
      this.bikeBody.add(new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 14, 0.032, 8, false), matChrome));
      const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.42, 12), matCarbon);
      muffler.position.set(ex * 1.1, 0.94, 1.12); muffler.rotation.x = 1.16; this.bikeBody.add(muffler);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.08, 12), matAlloy);
      tip.position.set(ex * 1.1, 1.02, 1.32); tip.rotation.x = 1.16; this.bikeBody.add(tip);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.075, 1.02, 10), this.matFlame);
      flame.rotation.x = Math.PI / 2 - 0.34; flame.position.set(ex * 1.1, 1.12, 1.72); flame.visible = false;
      this.bikeBody.add(flame); this.bikeFlameCones.push(flame);
    });

    // Aggressive angular Streetfighter Front Fork, Twin-Eye LED Cowl, DRLs, Bubble Screen & Mirrors
    this.frontFork.position.set(0, 1.14, -0.56);
    this.bikeBody.add(this.frontFork);
    [-0.15, 0.15].forEach((fx) => {
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.48, 10), matGold);
      upper.position.set(fx, -0.14, -0.14); upper.rotation.x = -0.36; this.frontFork.add(upper);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.024, 0.42, 10), matChrome);
      lower.position.set(fx, -0.46, -0.26); lower.rotation.x = -0.36; this.frontFork.add(lower);
    });
    // Triple-clamp upper & lower fork bridges
    [-0.02, -0.22].forEach((cy) => {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.042, 0.12), matCarbon);
      clamp.position.set(0, cy, cy < -0.1 ? -0.18 : -0.1); this.frontFork.add(clamp);
    });
    // Sleek sculpted MotoGP extruded nose cowl fairing (zero boxy block!)
    const cowlShape = new THREE.Shape();
    cowlShape.moveTo(0.02, 0.02);
    cowlShape.lineTo(-0.34, 0.16);
    cowlShape.quadraticCurveTo(-0.56, 0.08, -0.58, -0.06);
    cowlShape.lineTo(-0.36, -0.15);
    cowlShape.lineTo(-0.04, -0.08);
    cowlShape.closePath();
    const cowlGeo = new THREE.ExtrudeGeometry(cowlShape, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 3 });
    cowlGeo.rotateY(-Math.PI / 2); cowlGeo.translate(0.15, 0.04, 0);
    const noseCowl = new THREE.Mesh(cowlGeo, this.matBody);
    noseCowl.castShadow = true; this.frontFork.add(noseCowl);

    // Dual recessed projector LED headlights & angled DRL brows
    [-0.095, 0.095].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 8), matHeadlight);
      hl.scale.set(1.3, 0.72, 0.55);
      hl.position.set(lx, 0.03, -0.56); this.frontFork.add(hl);
      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.03), matDrl);
      drl.position.set(lx, 0.095, -0.54); drl.rotation.z = lx > 0 ? 0.28 : -0.28; this.frontFork.add(drl);
    });

    // Curved smoked racing bubble windscreen
    const screenGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.32, 16, 1, true, Math.PI * 0.72, Math.PI * 0.56);
    const screen = new THREE.Mesh(screenGeo, matVisor);
    screen.rotation.x = -0.68;
    screen.position.set(0, 0.25, -0.14);
    this.frontFork.add(screen);

    // Sleek carbon front wheel mudguard hugging the TOP arc of the front tire
    const fFender = new THREE.Mesh(new THREE.CylinderGeometry(0.465, 0.465, 0.22, 16, 1, true, Math.PI * 0.5 - 0.78, 1.56), matCarbon);
    fFender.rotation.z = Math.PI / 2;
    fFender.position.set(0, -0.7, -0.34); this.frontFork.add(fFender);

    const barCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.46, 0.22, 0.08), new THREE.Vector3(-0.22, 0.26, -0.02),
      new THREE.Vector3(0.22, 0.26, -0.02), new THREE.Vector3(0.46, 0.22, 0.08)
    ]);
    this.frontFork.add(new THREE.Mesh(new THREE.TubeGeometry(barCurve, 14, 0.019, 8, false), matChrome));
    // Hand guards, brake levers & sport side mirrors
    [-0.42, 0.42].forEach((gx) => {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.07), matCarbon);
      guard.position.set(gx, 0.23, -0.03); this.frontFork.add(guard);
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 6), matCarbon);
      stalk.position.set(gx * 0.78, 0.34, -0.12); stalk.rotation.z = gx > 0 ? -0.48 : 0.48; this.frontFork.add(stalk);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.03), matCarbon);
      mirror.position.set(gx * 0.94, 0.42, -0.14); this.frontFork.add(mirror);
    });
    this.frontWheel.add(buildWheel(this.frontRadius, 0.23, false));
    const fCal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.11), matCaliper);
    fCal.position.set(-0.11, 0.16, 0.09); this.frontWheel.add(fCal);
    this.frontWheel.position.set(0, -0.7, -0.34);
    this.frontFork.add(this.frontWheel);

    // Interchangeable Superhero Rider Mount
    this.riderMount.position.set(0, 1.0, 0.26);
    this.visual.add(this.riderMount);
    this.activeHeroRig = buildHeroRig('rider', this.activeLivery);
    this.riderMount.add(this.activeHeroRig.group);

    // Soft road-hugging feathered headlight pool
    const bCanvas = document.createElement('canvas'); bCanvas.width = 128; bCanvas.height = 256;
    const bCtx = bCanvas.getContext('2d')!;
    const rad = bCtx.createRadialGradient(64, 210, 6, 64, 150, 118);
    rad.addColorStop(0.0, 'rgba(255,248,220,0.9)');
    rad.addColorStop(0.35, 'rgba(255,242,196,0.42)');
    rad.addColorStop(0.75, 'rgba(255,236,184,0.12)');
    rad.addColorStop(1.0, 'rgba(255,236,184,0.0)');
    bCtx.fillStyle = rad; bCtx.fillRect(0, 0, 128, 256);
    this.headlightBeam = new THREE.Mesh(
      new THREE.PlaneGeometry(6.0, 15.6),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bCanvas), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.headlightBeam.rotation.x = -Math.PI / 2;
    this.headlightBeam.position.set(0, 0.09, -8.5);
    this.root.add(this.headlightBeam);

    const tCanvas = document.createElement('canvas'); tCanvas.width = 64; tCanvas.height = 64;
    const tCtx = tCanvas.getContext('2d')!;
    const tr = tCtx.createRadialGradient(32, 32, 3, 32, 32, 30);
    tr.addColorStop(0.0, 'rgba(255,62,48,0.68)');
    tr.addColorStop(0.5, 'rgba(255,48,36,0.22)');
    tr.addColorStop(1.0, 'rgba(0,0,0,0)');
    tCtx.fillStyle = tr; tCtx.fillRect(0, 0, 64, 64);
    this.tailRoadGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 3.2),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tCanvas), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.tailRoadGlow.rotation.x = -Math.PI / 2;
    this.tailRoadGlow.position.set(0, 0.08, 1.85);
    this.root.add(this.tailRoadGlow);

    this.hornRing = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.78, 28),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 0.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    this.hornRing.rotation.x = -Math.PI / 2;
    this.hornRing.position.set(0, 0.25, -0.4);
    this.hornRing.visible = false;
    this.root.add(this.hornRing);

    // Dynamic headlight illumination for dusk/night/monsoon (warm tuned PointLight = a * 11!)
    this.headlightLight = new THREE.PointLight('#ffdca0', 0, 26, 1.85);
    this.headlightLight.position.set(0, 1.35, -2.0);
    this.root.add(this.headlightLight);

    this.shieldGroup = new THREE.Group();
    this.shieldGroup.position.set(0, 1.05, 0.05);
    this.shieldGroup.visible = false;
    this.shieldShell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.42, 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.45, 2.2), transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    this.shieldWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.46, 1),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.65, 2.1, 2.6), wireframe: true, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.shieldGroup.add(this.shieldShell, this.shieldWire);
    this.root.add(this.shieldGroup);

    this.magnetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.16, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.55, 0.9), transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    this.magnetRing.rotation.x = -Math.PI / 2; this.magnetRing.position.set(0, 0.18, 0.0); this.magnetRing.visible = false;
    this.root.add(this.magnetRing);

    this.magnetRingOuter = new THREE.Mesh(
      new THREE.RingGeometry(1.42, 1.56, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 1.8, 2.4), transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    this.magnetRingOuter.rotation.x = -Math.PI / 2; this.magnetRingOuter.position.set(0, 0.2, 0.0); this.magnetRingOuter.visible = false;
    this.root.add(this.magnetRingOuter);

    this.strikeSlash = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 2.35, 24, 1, -Math.PI * 0.44, Math.PI * 0.88),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(3.2, 2.1, 0.55),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    this.strikeSlash.rotation.x = -Math.PI / 2;
    this.strikeSlash.rotation.z = Math.PI * 0.5;
    this.strikeSlash.position.set(0, 1.0, -1.35);
    this.strikeSlash.visible = false;
    this.root.add(this.strikeSlash);

    // Hero Ultimate SUPER shockwave ring!
    this.superRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 2.6, 32),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.8, 2.6, 3.8),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    this.superRing.rotation.x = -Math.PI / 2;
    this.superRing.position.set(0, 0.9, -1.2);
    this.superRing.visible = false;
    this.root.add(this.superRing);

    this.shadowBlob = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 20),
      new THREE.MeshBasicMaterial({ color: '#0d1520', transparent: true, opacity: 0.42, depthWrite: false })
    );
    this.shadowBlob.scale.set(0.6, 1.48, 1);
  }

  public setLivery(id: BikeLiveryId): void {
    this.activeLivery = id;
    const l = BIKE_LIVERIES[id];
    this.matBody.color.set(l.body);
    this.matAccent.color.set(l.accent);
    this.matFlame.color.setRGB(l.flameA[0], l.flameA[1], l.flameA[2]);
    if (this.activeHeroId === 'rider') {
      this.activeHeroRig.capeMat.color.set(l.accent);
    }
  }

  public setLoadout(vehicleId: VehicleId, heroId: HeroId, livery?: BikeLiveryId): void {
    if (livery) this.activeLivery = livery;
    const vehChanged = vehicleId !== this.activeVehicleId;
    const heroChanged = heroId !== this.activeHeroId;
    this.activeVehicleId = vehicleId;
    this.activeHeroId = heroId;

    if (vehChanged || (vehicleId !== 'sport_bike' && !this.customVehicleRig)) {
      if (this.customVehicleRig) {
        this.visual.remove(this.customVehicleRig.group);
        this.customVehicleRig = null;
      }
      this.bikeBody.visible = vehicleId === 'sport_bike';
      if (vehicleId !== 'sport_bike') {
        this.customVehicleRig = buildVehicleRig(vehicleId);
        this.visual.add(this.customVehicleRig.group);
      }
    }

    if (heroChanged) {
      this.riderMount.remove(this.activeHeroRig.group);
      this.activeHeroRig = buildHeroRig(heroId, this.activeLivery);
      this.riderMount.add(this.activeHeroRig.group);
    }

    const vDef = getVehicleDef(vehicleId);
    const hDef = getHeroDef(heroId);
    this.riderMount.position.set(0, vDef.anchor.seatY, vDef.anchor.seatZ);
    (this.strikeSlash.material as THREE.MeshBasicMaterial).color.setRGB(...hDef.slashColor);
    this.setLivery(this.activeLivery);
  }

  public triggerHornPulse(): void {
    this.hornRingLife = 0.45;
    this.hornRing.visible = true;
    this.hornRing.scale.setScalar(0.6);
  }

  public triggerStrike(comboStep: 1 | 2 | 3 = 1): void {
    const hDef = getHeroDef(this.activeHeroId);
    (this.strikeSlash.material as THREE.MeshBasicMaterial).color.setRGB(...hDef.slashColor);
    this.strikeDuration = comboStep === 3 ? 0.36 : 0.25;
    this.strikeLife = this.strikeDuration;
    this.strikeScaleBase = comboStep === 3 ? 1.55 : comboStep === 2 ? 1.15 : 0.85;
    this.strikeSlash.visible = true;
    this.strikeSlash.position.set(0, 1.0, -1.25);
    this.strikeSlash.scale.setScalar(this.strikeScaleBase);
    this.strikeSlash.rotation.z = comboStep === 2 ? Math.PI * 0.5 + 0.5 : Math.PI * 0.5 - 0.35;
    (this.strikeSlash.material as THREE.MeshBasicMaterial).opacity = comboStep === 3 ? 1.0 : 0.92;
  }

  public triggerSuper(color?: [number, number, number]): void {
    const hDef = getHeroDef(this.activeHeroId);
    const c = color ?? hDef.slashColor;
    (this.superRing.material as THREE.MeshBasicMaterial).color.setRGB(c[0], c[1], c[2]);
    this.superLife = 0.72;
    this.superRing.visible = true;
    this.superRing.scale.setScalar(0.9);
    (this.superRing.material as THREE.MeshBasicMaterial).opacity = 1.0;
  }

  public setHeadlightStrength(alpha01: number): void {
    const a = Math.max(0, Math.min(1, alpha01));
    (this.headlightBeam.material as THREE.MeshBasicMaterial).opacity = Math.min(0.42, a * 0.4);
    (this.tailRoadGlow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.08, Math.min(0.48, 0.1 + a * 0.36));
    this.headlightLight.intensity = a < 0.05 ? 0 : a * 11;
  }

  public setShieldVisible(active: boolean, elapsed: number): void {
    this.shieldGroup.visible = active;
    if (active) {
      this.shieldWire.rotation.y = elapsed * 1.1;
      this.shieldWire.rotation.x = Math.sin(elapsed * 1.4) * 0.25;
      const pulse = 1.0 + Math.sin(elapsed * 5.2) * 0.035;
      this.shieldGroup.scale.setScalar(pulse);
      (this.shieldShell.material as THREE.MeshBasicMaterial).opacity = 0.11 + Math.sin(elapsed * 4.0) * 0.04;
    }
  }

  public setMagnetVisible(active: boolean, elapsed: number): void {
    this.magnetRing.visible = active;
    this.magnetRingOuter.visible = active;
    if (active) {
      const p1 = (elapsed * 1.8) % 1;
      const p2 = (elapsed * 1.8 + 0.5) % 1;
      this.magnetRing.scale.setScalar(0.8 + p1 * 1.35);
      (this.magnetRing.material as THREE.MeshBasicMaterial).opacity = (1 - p1) * 0.65;
      this.magnetRingOuter.scale.setScalar(0.8 + p2 * 1.65);
      (this.magnetRingOuter.material as THREE.MeshBasicMaterial).opacity = (1 - p2) * 0.52;
    }
  }

  public updatePose(
    dt: number, steerTilt: number, vy: number, speed: number, squash: number,
    invulnTimer: number, idle: boolean, elapsed: number, boosting = false, airHeight = 0, isSliding = false
  ): void {
    const vDef = getVehicleDef(this.activeVehicleId);
    this.wheelAngle += (speed / this.rearRadius) * dt;
    this.rearWheel.rotation.x = -this.wheelAngle;
    this.frontWheel.rotation.x = -this.wheelAngle * (this.rearRadius / this.frontRadius);

    if (this.customVehicleRig) {
      for (const w of this.customVehicleRig.spinWheels) {
        w.rotation.x = -this.wheelAngle;
      }
      if (this.customVehicleRig.hoverRing) {
        const hp = 0.92 + Math.sin(elapsed * 9) * 0.08;
        this.customVehicleRig.hoverRing.scale.setScalar(hp);
      }
      for (let i = 0; i < this.customVehicleRig.flameCones.length; i++) {
        const f = this.customVehicleRig.flameCones[i];
        f.visible = boosting;
        if (boosting) {
          const pulse = 0.8 + Math.sin(elapsed * 60 + i * 2.1) * 0.35;
          f.scale.set(1.0, pulse * 1.35, 1.0);
        }
      }
    }

    const k = 1 - Math.exp(-14 * dt);
    const kSlide = 1 - Math.exp(-20 * dt);
    this.frontFork.rotation.y = THREE.MathUtils.lerp(this.frontFork.rotation.y, -steerTilt * 0.28, k);
    const s = Math.max(0, Math.min(0.28, squash));
    const slideSquat = isSliding ? 0.26 : 0;
    this.visual.scale.set(
      1 + s * 0.12 + slideSquat * 0.24,
      1 - s * 0.36 - slideSquat,
      1 + s * 0.06 + slideSquat * 0.18
    );
    this.visual.visible = invulnTimer > 0 ? Math.floor(invulnTimer * 16) % 2 === 0 : true;
    const hoverBob = vDef.anchor.groundY > 0 ? Math.sin(elapsed * 5.2) * 0.07 + vDef.anchor.groundY * (isSliding ? 0.2 : 1.0) : 0;
    this.visual.position.y = idle ? Math.sin(elapsed * 5) * 0.015 + hoverBob : hoverBob;

    const airWhip = airHeight > 1.35 ? Math.min(1, (airHeight - 1.35) / 2.2) : 0;
    const whipYaw = airWhip * Math.sin(elapsed * 4.2 + steerTilt * 1.5) * 0.22;
    const whipRoll = airWhip * (steerTilt * 0.22 + 0.16 * Math.sin(elapsed * 4.2));
    const lean = vDef.anchor.leanFactor;

    this.visual.rotation.z = THREE.MathUtils.lerp(this.visual.rotation.z, (-steerTilt * 0.44 + whipRoll) * lean, k);
    this.visual.rotation.y = THREE.MathUtils.lerp(this.visual.rotation.y, -steerTilt * 0.15 + whipYaw, k);
    const targetPitch = isSliding
      ? (this.activeVehicleId === 'dustbin' ? -0.22 : -0.06)
      : Math.max(-0.26, Math.min(0.42, vy * 0.026 + (boosting ? 0.095 : 0) + airWhip * 0.12));
    this.visual.rotation.x = THREE.MathUtils.lerp(this.visual.rotation.x, targetPitch, 1 - Math.exp(-10 * dt));

    const targetTuck = isSliding ? 0.96 : (boosting || airWhip > 0.3 ? 0.32 : 0);
    const slideDrop = isSliding ? (vDef.anchor.slideHideRider ? 0.56 : 0.38) : 0;
    const targetRiderY = vDef.anchor.seatY - slideDrop + (boosting && !isSliding ? -0.06 : 0);
    this.riderMount.rotation.x = THREE.MathUtils.lerp(this.riderMount.rotation.x, targetTuck, isSliding ? kSlide : k);
    this.riderMount.position.y = THREE.MathUtils.lerp(this.riderMount.position.y, targetRiderY, isSliding ? kSlide : k);
    this.riderMount.rotation.z = THREE.MathUtils.lerp(this.riderMount.rotation.z, -steerTilt * 0.24 - whipRoll * 0.45, k);

    for (let i = 0; i < this.bikeFlameCones.length; i++) {
      const f = this.bikeFlameCones[i];
      f.visible = boosting && this.activeVehicleId === 'sport_bike';
      if (f.visible) {
        const pulse = 0.8 + Math.sin(elapsed * 60 + i * 2.3) * 0.32;
        f.scale.set(1.0, pulse * 1.4, 1.0);
      }
    }

    // Speed-reactive fluttering cape/scarf physics
    const pos = this.activeHeroRig.capeGeo.attributes.position as THREE.BufferAttribute;
    const spdN = Math.min(1, speed / 42);
    const freq = 6.5 + spdN * 18.0 + (boosting ? 8.0 : 0);
    const amp = 0.04 + spdN * 0.14 + (boosting ? 0.06 : 0);
    const len = 0.42 + spdN * (this.activeHeroRig.capeLenBase * 0.72) + (boosting ? 0.25 : 0);
    const baseHalfW = this.activeHeroRig.capeWidth * 0.45;
    for (let i = 0; i < pos.count; i++) {
      const row = Math.floor(i / 2);
      const t = row / 6;
      const colSign = i % 2 === 0 ? -1 : 1;
      const halfW = baseHalfW + t * baseHalfW * 0.55;
      const wave = Math.sin(elapsed * freq - t * 5.2) * amp * t;
      const sway = Math.cos(elapsed * (freq * 0.65) - t * 3.8) * amp * 0.75 * t + steerTilt * 0.28 * t;
      pos.setXYZ(i, colSign * halfW + sway, -t * (0.28 - spdN * 0.24) + wave * 0.55, t * len);
    }
    pos.needsUpdate = true;

    if (this.hornRingLife > 0) {
      this.hornRingLife -= dt;
      const p = 1 - Math.max(0, this.hornRingLife / 0.45);
      this.hornRing.scale.setScalar(0.6 + p * 8.5);
      (this.hornRing.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
      if (this.hornRingLife <= 0) this.hornRing.visible = false;
    }

    if (this.strikeLife > 0) {
      this.strikeLife -= dt;
      const p = 1 - Math.max(0, this.strikeLife / this.strikeDuration);
      this.strikeSlash.position.set(0, 1.0 + p * 0.16, -1.25 - p * (this.strikeScaleBase > 1.3 ? 11.5 : 5.2));
      this.strikeSlash.scale.setScalar(this.strikeScaleBase + p * 1.9);
      this.strikeSlash.rotation.z += dt * 7.5;
      (this.strikeSlash.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.96;
      if (this.strikeLife <= 0) this.strikeSlash.visible = false;
    }

    if (this.superLife > 0) {
      this.superLife -= dt;
      const p = 1 - Math.max(0, this.superLife / 0.72);
      this.superRing.position.set(0, 0.9 + p * 0.5, -1.2 - p * 18.0);
      this.superRing.scale.setScalar(0.9 + p * 5.2);
      (this.superRing.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.95;
      if (this.superLife <= 0) this.superRing.visible = false;
    }
  }
}
