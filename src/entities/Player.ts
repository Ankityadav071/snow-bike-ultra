import * as THREE from 'three';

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
 * Sculpted High-Detail Sport-Adventure Bike & Organic Moto Rider.
 * Supports live livery swaps, soft road-hugging headlight pool, glowing rear taillight reflection,
 * twin animated nitro flames, and responsive wheelie/lean/tuck physics!
 */
export class PlayerRig {
  public readonly root = new THREE.Group();
  public readonly visual = new THREE.Group();
  public readonly bikeBody = new THREE.Group();
  public readonly frontFork = new THREE.Group();
  public readonly rearWheel = new THREE.Group();
  public readonly frontWheel = new THREE.Group();
  public readonly riderGroup = new THREE.Group();
  public readonly shadowBlob: THREE.Mesh;

  private wheelAngle = 0;
  private readonly rearRadius = 0.44;
  private readonly frontRadius = 0.42;
  private readonly flameCones: THREE.Mesh[] = [];
  private readonly headlightBeam: THREE.Mesh;
  private readonly headlightLight: THREE.PointLight;
  private readonly tailRoadGlow: THREE.Mesh;
  private readonly hornRing: THREE.Mesh;
  private readonly shieldGroup: THREE.Group;
  private readonly shieldShell: THREE.Mesh;
  private readonly shieldWire: THREE.Mesh;
  private readonly magnetRing: THREE.Mesh;
  private readonly magnetRingOuter: THREE.Mesh;
  private readonly scarfGeo: THREE.PlaneGeometry;
  private readonly scarfMesh: THREE.Mesh;
  private hornRingLife = 0;
  private readonly strikeSlash: THREE.Mesh;
  private strikeLife = 0;

  private readonly matBody: THREE.MeshPhysicalMaterial;
  private readonly matAccent: THREE.MeshPhysicalMaterial;
  private readonly matHelmet: THREE.MeshPhysicalMaterial;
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
    this.matHelmet = new THREE.MeshPhysicalMaterial({ color: def.helmet, roughness: 0.14, metalness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.8 });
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

    // Rear wheel & curved swingarm
    this.rearWheel.add(buildWheel(this.rearRadius, 0.3, true));
    this.rearWheel.position.set(0, this.rearRadius, 0.86);
    this.bikeBody.add(this.rearWheel);
    [-0.19, 0.19].forEach((sx) => {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.56, 0.06), new THREE.Vector3(sx * 1.05, 0.50, 0.48), new THREE.Vector3(sx, this.rearRadius, 0.86)
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.042, 8, false), matAlloy);
      arm.castShadow = true; this.bikeBody.add(arm);
    });

    // Crankcase & carbon belly pan
    const crank = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.28, 8, 14), matFrame);
    crank.rotation.x = Math.PI / 2; crank.position.set(0, 0.6, -0.02); crank.castShadow = true; this.bikeBody.add(crank);
    const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 6, 10), matCarbon);
    belly.rotation.x = Math.PI / 2; belly.position.set(0, 0.45, -0.06); this.bikeBody.add(belly);

    // Trellis frame rails (accent livery colored!)
    [-0.18, 0.18].forEach((fx) => {
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fx * 0.9, 1.08, -0.48), new THREE.Vector3(fx * 1.12, 0.88, -0.08),
        new THREE.Vector3(fx, 0.92, 0.48), new THREE.Vector3(fx * 0.72, 1.12, 0.92)
      ]);
      this.bikeBody.add(new THREE.Mesh(new THREE.TubeGeometry(fCurve, 16, 0.026, 8, false), this.matAccent));
    });

    // Sculpted aerodynamic tank fairing
    const tankShape = new THREE.Shape();
    tankShape.moveTo(-0.56, 0.92);
    tankShape.bezierCurveTo(-0.46, 1.24, -0.18, 1.32, 0.12, 1.22);
    tankShape.quadraticCurveTo(0.32, 1.14, 0.34, 0.98);
    tankShape.quadraticCurveTo(-0.1, 0.82, -0.56, 0.92);
    const tankGeo = new THREE.ExtrudeGeometry(tankShape, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.06, bevelSegments: 4 });
    tankGeo.rotateY(Math.PI / 2); tankGeo.translate(-0.18, 0, 0);
    const tank = new THREE.Mesh(tankGeo, this.matBody); tank.castShadow = true; this.bikeBody.add(tank);

    [-0.255, 0.255].forEach((sx) => {
      const fin = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.42, 6, 10), matWhite);
      fin.position.set(sx, 1.04, -0.22); fin.rotation.x = 1.25; fin.rotation.z = sx > 0 ? -0.18 : 0.18; this.bikeBody.add(fin);
    });

    // Sculpted leather saddle + swept tail cowl + glowing V-LED taillight
    const seatGeo = new THREE.CapsuleGeometry(0.145, 0.56, 8, 14);
    seatGeo.scale(1.05, 0.55, 1.0);
    const seat = new THREE.Mesh(seatGeo, matLeather); seat.rotation.x = Math.PI / 2 - 0.08; seat.position.set(0, 0.99, 0.36); this.bikeBody.add(seat);

    const tailShape = new THREE.Shape();
    tailShape.moveTo(0.34, 0.98); tailShape.quadraticCurveTo(0.76, 1.06, 1.18, 1.18);
    tailShape.quadraticCurveTo(1.26, 1.12, 1.1, 1.0); tailShape.quadraticCurveTo(0.72, 0.88, 0.34, 0.92); tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 3 });
    tailGeo.rotateY(Math.PI / 2); tailGeo.translate(-0.1, 0, 0);
    const tail = new THREE.Mesh(tailGeo, this.matBody); tail.castShadow = true; this.bikeBody.add(tail);

    const tailGlowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.16, 1.12, 1.12), new THREE.Vector3(0, 1.15, 1.24), new THREE.Vector3(0.16, 1.12, 1.12)
    ]);
    this.bikeBody.add(new THREE.Mesh(new THREE.TubeGeometry(tailGlowCurve, 10, 0.028, 8, false), matTaillight));

    // Twin curved carbon mufflers + animated nitro afterburner flames
    [-0.22, 0.22].forEach((ex) => {
      const pipeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ex * 0.7, 0.54, -0.26), new THREE.Vector3(ex * 1.05, 0.52, 0.22),
        new THREE.Vector3(ex * 1.12, 0.72, 0.66), new THREE.Vector3(ex * 1.08, 0.9, 1.02)
      ]);
      this.bikeBody.add(new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 14, 0.032, 8, false), matChrome));
      const muffler = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 6, 12), matCarbon);
      muffler.position.set(ex * 1.06, 0.92, 1.08); muffler.rotation.x = 1.18; this.bikeBody.add(muffler);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.92, 10), this.matFlame);
      flame.rotation.x = Math.PI / 2 - 0.32; flame.position.set(ex * 1.06, 1.08, 1.62); flame.visible = false;
      this.bikeBody.add(flame); this.flameCones.push(flame);
    });

    // Articulated Front USD Fork + Headlight
    this.frontFork.position.set(0, 1.14, -0.56);
    this.bikeBody.add(this.frontFork);
    [-0.14, 0.14].forEach((fx) => {
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.032, 0.48, 10), matGold);
      upper.position.set(fx, -0.14, -0.14); upper.rotation.x = -0.36; this.frontFork.add(upper);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.023, 0.42, 10), matChrome);
      lower.position.set(fx, -0.46, -0.26); lower.rotation.x = -0.36; this.frontFork.add(lower);
    });
    const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), this.matBody);
    cowl.scale.set(1.0, 0.85, 1.3); cowl.position.set(0, 0.06, -0.24); this.frontFork.add(cowl);
    [-0.07, 0.07].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), matHeadlight);
      hl.position.set(lx, 0.06, -0.42); this.frontFork.add(hl);
    });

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

    // Subtle glowing crimson rear taillight reflection on wet mountain/night snow roads!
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

    // Expanding visual horn pulse ring!
    this.hornRing = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.78, 28),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 0.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    this.hornRing.rotation.x = -Math.PI / 2;
    this.hornRing.position.set(0, 0.25, -0.4);
    this.hornRing.visible = false;
    this.root.add(this.hornRing);

    // Real dynamic headlight illumination for dusk/night/monsoon (bounces off nearby vehicles & road props!)
    this.headlightLight = new THREE.PointLight('#ffdca0', 0, 26, 1.85);
    this.headlightLight.position.set(0, 1.35, -2.0);
    this.root.add(this.headlightLight);

    // Translucent Shield Armor bubble (absorbs 1 crash)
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

    // Pulsing Bottle Magnet aura rings around bike base
    this.magnetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.16, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.55, 0.9), transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    this.magnetRing.rotation.x = -Math.PI / 2;
    this.magnetRing.position.set(0, 0.18, 0.0);
    this.magnetRing.visible = false;
    this.root.add(this.magnetRing);

    this.magnetRingOuter = new THREE.Mesh(
      new THREE.RingGeometry(1.42, 1.56, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 1.8, 2.4), transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    this.magnetRingOuter.rotation.x = -Math.PI / 2;
    this.magnetRingOuter.position.set(0, 0.2, 0.0);
    this.magnetRingOuter.visible = false;
    this.root.add(this.magnetRingOuter);

    // Sweeping glowing shockwave slash arc fired on active STRIKE!
    this.strikeSlash = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 2.25, 24, 1, -Math.PI * 0.42, Math.PI * 0.84),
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

    const screen = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.34, 12, 1, true, -0.85, 1.7), matVisor);
    screen.position.set(0, 0.25, -0.16); screen.rotation.x = -0.5; screen.rotation.y = Math.PI; this.frontFork.add(screen);
    const barCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.46, 0.22, 0.08), new THREE.Vector3(-0.22, 0.26, -0.02),
      new THREE.Vector3(0.22, 0.26, -0.02), new THREE.Vector3(0.46, 0.22, 0.08)
    ]);
    this.frontFork.add(new THREE.Mesh(new THREE.TubeGeometry(barCurve, 14, 0.018, 8, false), matChrome));
    [-0.42, 0.42].forEach((gx) => {
      const guard = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.14, 6, 8), matWhite);
      guard.rotation.z = Math.PI / 2; guard.position.set(gx, 0.23, -0.03); this.frontFork.add(guard);
    });
    this.frontWheel.add(buildWheel(this.frontRadius, 0.22, false));
    this.frontWheel.position.set(0, -0.7, -0.34);
    this.frontFork.add(this.frontWheel);

    // Organic sculpted moto rider
    this.riderGroup.position.set(0, 1.0, 0.26);
    this.bikeBody.add(this.riderGroup);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.34, 10, 14), matLeather);
    torso.scale.set(1.06, 1.0, 0.78); torso.position.set(0, 0.42, -0.08); torso.rotation.x = 0.56; torso.castShadow = true; this.riderGroup.add(torso);
    [-0.22, 0.22].forEach((sx) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), this.matAccent); sh.position.set(sx, 0.59, -0.18); this.riderGroup.add(sh);
    });
    const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.26, 8, 12), matCarbon);
    pack.scale.set(1.05, 1.0, 0.56); pack.position.set(0, 0.48, 0.12); pack.rotation.x = 0.56; this.riderGroup.add(pack);
    const packStrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.16, 4, 8), matWhite);
    packStrip.rotation.z = Math.PI / 2; packStrip.position.set(0, 0.46, 0.215); this.riderGroup.add(packStrip);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.195, 20, 16), this.matHelmet);
    helmet.scale.set(0.92, 0.98, 1.15); helmet.position.set(0, 0.84, -0.26); helmet.castShadow = true; this.riderGroup.add(helmet);
    const hStripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 6, 8), this.matBody);
    hStripe.rotation.x = Math.PI / 2 + 0.12; hStripe.position.set(0, 0.99, -0.25); this.riderGroup.add(hStripe);
    const spoiler = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.14, 6, 8), this.matAccent);
    spoiler.rotation.z = Math.PI / 2; spoiler.position.set(0, 0.88, -0.05); this.riderGroup.add(spoiler);

    // Speed-reactive fluttering rider scarf / bandana trailing behind helmet (heroic mass-cinema feel!)
    this.scarfGeo = new THREE.PlaneGeometry(0.18, 0.98, 1, 6);
    this.scarfGeo.translate(0, -0.49, 0);
    const scarfMat = new THREE.MeshStandardMaterial({ color: def.accent, roughness: 0.7, side: THREE.DoubleSide });
    this.scarfMesh = new THREE.Mesh(this.scarfGeo, scarfMat);
    this.scarfMesh.position.set(0.06, 0.76, 0.18);
    this.riderGroup.add(this.scarfMesh);

    [-1, 1].forEach((side) => {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.24, 0.57, -0.18), new THREE.Vector3(side * 0.36, 0.45, -0.44), new THREE.Vector3(side * 0.39, 0.36, -0.74)
      ]);
      this.riderGroup.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.058, 8, false), matLeather));
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.14, 0.14, 0.16), new THREE.Vector3(side * 0.25, 0.0, -0.16), new THREE.Vector3(side * 0.21, -0.32, 0.02)
      ]);
      this.riderGroup.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 10, 0.078, 8, false), matLeather));
    });

    this.shadowBlob = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 20),
      new THREE.MeshBasicMaterial({ color: '#0d1520', transparent: true, opacity: 0.42, depthWrite: false })
    );
    this.shadowBlob.scale.set(0.6, 1.48, 1);
  }

  public setLivery(id: BikeLiveryId): void {
    const l = BIKE_LIVERIES[id];
    this.matBody.color.set(l.body);
    this.matAccent.color.set(l.accent);
    this.matHelmet.color.set(l.helmet);
    this.matFlame.color.setRGB(l.flameA[0], l.flameA[1], l.flameA[2]);
    (this.scarfMesh.material as THREE.MeshStandardMaterial).color.set(l.accent);
  }

  public triggerHornPulse(): void {
    this.hornRingLife = 0.45;
    this.hornRing.visible = true;
    this.hornRing.scale.setScalar(0.6);
  }

  public triggerStrike(): void {
    this.strikeLife = 0.28;
    this.strikeSlash.visible = true;
    this.strikeSlash.position.set(0, 1.0, -1.25);
    this.strikeSlash.scale.setScalar(0.85);
    this.strikeSlash.rotation.z = Math.PI * 0.5 - 0.35;
    (this.strikeSlash.material as THREE.MeshBasicMaterial).opacity = 0.95;
  }

  public setHeadlightStrength(alpha01: number): void {
    const a = Math.max(0, Math.min(1, alpha01));
    (this.headlightBeam.material as THREE.MeshBasicMaterial).opacity = Math.min(0.42, a * 0.4);
    (this.tailRoadGlow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.08, Math.min(0.48, 0.1 + a * 0.36));
    // Real dynamic point light bouncing off nearby autos, rocks, cones & snow walls!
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
    this.wheelAngle += (speed / this.rearRadius) * dt;
    this.rearWheel.rotation.x = -this.wheelAngle;
    this.frontWheel.rotation.x = -this.wheelAngle * (this.rearRadius / this.frontRadius);

    const k = 1 - Math.exp(-14 * dt);
    const kSlide = 1 - Math.exp(-20 * dt);
    this.frontFork.rotation.y = THREE.MathUtils.lerp(this.frontFork.rotation.y, -steerTilt * 0.28, k);
    const s = Math.max(0, Math.min(0.28, squash));
    const slideSquat = isSliding ? 0.24 : 0;
    this.visual.scale.set(
      1 + s * 0.12 + slideSquat * 0.3,
      1 - s * 0.36 - slideSquat,
      1 + s * 0.06 + slideSquat * 0.2
    );
    this.visual.visible = invulnTimer > 0 ? Math.floor(invulnTimer * 16) % 2 === 0 : true;
    this.bikeBody.position.y = idle ? Math.sin(elapsed * 14) * 0.008 : (isSliding ? -0.1 : 0);

    // Heroic moto mid-air whip/tail-out style when soaring over trucks & autos!
    const airWhip = airHeight > 1.35 ? Math.min(1, (airHeight - 1.35) / 2.2) : 0;
    const whipYaw = airWhip * Math.sin(elapsed * 4.2 + steerTilt * 1.5) * 0.22;
    const whipRoll = airWhip * (steerTilt * 0.22 + 0.16 * Math.sin(elapsed * 4.2));

    this.visual.rotation.z = THREE.MathUtils.lerp(this.visual.rotation.z, -steerTilt * 0.44 + whipRoll + (isSliding ? steerTilt * -0.18 : 0), k);
    this.visual.rotation.y = THREE.MathUtils.lerp(this.visual.rotation.y, -steerTilt * 0.15 + whipYaw, k);
    const targetPitch = isSliding
      ? -0.06
      : Math.max(-0.26, Math.min(0.42, vy * 0.026 + (boosting ? 0.095 : 0) + airWhip * 0.12));
    this.visual.rotation.x = THREE.MathUtils.lerp(this.visual.rotation.x, targetPitch, 1 - Math.exp(-10 * dt));

    const targetTuck = isSliding ? 0.92 : (boosting || airWhip > 0.3 ? 0.32 : 0);
    const targetRiderY = isSliding ? 0.62 : (boosting || airWhip > 0.3 ? 0.92 : 1.0);
    this.riderGroup.rotation.x = THREE.MathUtils.lerp(this.riderGroup.rotation.x, targetTuck, isSliding ? kSlide : k);
    this.riderGroup.position.y = THREE.MathUtils.lerp(this.riderGroup.position.y, targetRiderY, isSliding ? kSlide : k);
    this.riderGroup.rotation.z = THREE.MathUtils.lerp(this.riderGroup.rotation.z, -steerTilt * 0.24 - whipRoll * 0.45, k);

    for (let i = 0; i < this.flameCones.length; i++) {
      const f = this.flameCones[i];
      f.visible = boosting;
      if (boosting) {
        const pulse = 0.8 + Math.sin(elapsed * 60 + i * 2.3) * 0.32;
        f.scale.set(1.0, pulse * 1.4, 1.0);
      }
    }

    // Speed-reactive fluttering rider scarf (gentle breeze at idle, heroic taut whip under Nitro!)
    const pos = this.scarfGeo.attributes.position as THREE.BufferAttribute;
    const spdN = Math.min(1, speed / 42);
    const freq = 6.5 + spdN * 18.0 + (boosting ? 8.0 : 0);
    const amp = 0.04 + spdN * 0.14 + (boosting ? 0.06 : 0);
    const len = 0.42 + spdN * 0.72 + (boosting ? 0.25 : 0);
    for (let i = 0; i < pos.count; i++) {
      const row = Math.floor(i / 2);
      const t = row / 6;
      const colSign = i % 2 === 0 ? -1 : 1;
      const halfW = 0.07 + t * 0.055;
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
      const p = 1 - Math.max(0, this.strikeLife / 0.28);
      this.strikeSlash.position.set(0, 1.0 + p * 0.12, -1.25 - p * 4.8);
      this.strikeSlash.scale.setScalar(0.85 + p * 1.45);
      this.strikeSlash.rotation.z = Math.PI * 0.5 - 0.35 + p * 0.75;
      (this.strikeSlash.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.95;
      if (this.strikeLife <= 0) this.strikeSlash.visible = false;
    }
  }
}
