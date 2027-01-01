import * as THREE from 'three';

/**
 * Sculpted High-Detail Sport-Adventure Bike & Organic Moto Rider.
 * Built with smooth curves, ExtrudeGeometry fairings, TubeGeometry exhausts/rails,
 * arc mudguards, and CapsuleGeometry rider anatomy (zero boxy blocks!).
 */
export type BikeLivery = 'blue' | 'gold' | 'red';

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
  private readonly bodyMat: THREE.MeshPhysicalMaterial;
  private readonly accentMat: THREE.MeshPhysicalMaterial;
  private readonly frameAccentMat: THREE.MeshPhysicalMaterial;
  private readonly helmetMat: THREE.MeshPhysicalMaterial;
  private readonly flameCones: THREE.Mesh[] = [];
  private readonly shieldBubble: THREE.Mesh;

  constructor() {
    this.root.add(this.visual);
    this.visual.add(this.bikeBody);

    // Rich PBR automotive & moto materials (switchable liveries!)
    const matBlue = new THREE.MeshPhysicalMaterial({
      color: '#0e60cf',
      roughness: 0.14,
      metalness: 0.56,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.9
    });
    this.bodyMat = matBlue;
    const matWhite = new THREE.MeshPhysicalMaterial({
      color: '#e8eef5',
      roughness: 0.18,
      metalness: 0.25,
      clearcoat: 0.9,
      envMapIntensity: 1.6
    });
    this.accentMat = matWhite;
    const matAlloy = new THREE.MeshStandardMaterial({
      color: '#bac6d4',
      roughness: 0.26,
      metalness: 0.85,
      envMapIntensity: 1.6
    });
    const matFrame = new THREE.MeshStandardMaterial({
      color: '#20262f',
      roughness: 0.42,
      metalness: 0.72
    });
    const matGold = new THREE.MeshStandardMaterial({
      color: '#d8a62e',
      roughness: 0.2,
      metalness: 0.92,
      envMapIntensity: 1.8
    });
    const matChrome = new THREE.MeshStandardMaterial({
      color: '#eef4fa',
      roughness: 0.12,
      metalness: 0.96,
      envMapIntensity: 2.0
    });
    const matRubber = new THREE.MeshStandardMaterial({
      color: '#181a1f',
      roughness: 0.9,
      metalness: 0.04
    });
    const matLeather = new THREE.MeshStandardMaterial({
      color: '#1a1e26',
      roughness: 0.62,
      metalness: 0.08
    });
    const matCarbon = new THREE.MeshStandardMaterial({
      color: '#232830',
      roughness: 0.34,
      metalness: 0.42
    });
    const matRed = new THREE.MeshPhysicalMaterial({
      color: '#d62e2a',
      roughness: 0.28,
      metalness: 0.24,
      clearcoat: 0.8
    });
    this.frameAccentMat = matRed;
    const matHelmet = new THREE.MeshPhysicalMaterial({
      color: '#f0f4f8',
      roughness: 0.14,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.8
    });
    this.helmetMat = matHelmet;
    const matVisor = new THREE.MeshPhysicalMaterial({
      color: '#123e73',
      roughness: 0.05,
      metalness: 0.9,
      clearcoat: 1.0,
      envMapIntensity: 2.2
    });
    const matTaillight = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.8, 0.38, 0.28)
    });
    const matHeadlight = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.4, 2.2, 1.7)
    });
    const matDash = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.5, 1.4, 2.4)
    });

    // Helper: sculpted wheel with curved tread, alloy Y-spokes, perforated brake disc & axle
    const buildWheel = (outerR: number, width: number, isRear: boolean): THREE.Group => {
      const wg = new THREE.Group();
      const tubeR = width * 0.46;
      const majorR = outerR - tubeR;
      const tire = new THREE.Mesh(
        new THREE.TorusGeometry(majorR, tubeR, 18, 36),
        matRubber
      );
      tire.rotation.y = Math.PI / 2;
      tire.castShadow = true;
      wg.add(tire);

      // Subtle sculpted shoulder tread lugs around dual-sport tire
      const lugGeo = new THREE.CylinderGeometry(width * 0.32, width * 0.36, 0.045, 6);
      lugGeo.rotateZ(Math.PI / 2);
      const lugCount = isRear ? 18 : 16;
      for (let i = 0; i < lugCount; i++) {
        const a = (i / lugCount) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, matRubber);
        lug.position.set(0, Math.sin(a) * (outerR - 0.015), Math.cos(a) * (outerR - 0.015));
        lug.rotation.x = -a;
        wg.add(lug);
      }

      // Machined metallic rim hoop + silver pinstripe
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(majorR * 0.72, 0.042, 10, 30),
        matFrame
      );
      rim.rotation.y = Math.PI / 2;
      wg.add(rim);

      const rimStripe = new THREE.Mesh(
        new THREE.TorusGeometry(majorR * 0.76, 0.012, 6, 30),
        matBlue
      );
      rimStripe.rotation.y = Math.PI / 2;
      rimStripe.position.x = isRear ? 0.055 : -0.045;
      wg.add(rimStripe);
      const rimStripe2 = rimStripe.clone();
      rimStripe2.position.x = -rimStripe.position.x;
      wg.add(rimStripe2);

      // 5 twin sport-alloy spokes
      const spGeo = new THREE.CylinderGeometry(0.018, 0.014, majorR * 1.4, 6);
      for (let i = 0; i < 5; i++) {
        const sp = new THREE.Mesh(spGeo, matAlloy);
        sp.rotation.x = (i / 5) * Math.PI;
        wg.add(sp);
      }

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, width * 0.88, 16),
        matFrame
      );
      hub.rotation.z = Math.PI / 2;
      wg.add(hub);

      const rotor = new THREE.Mesh(
        new THREE.TorusGeometry(outerR * 0.38, 0.032, 6, 24),
        matChrome
      );
      rotor.rotation.y = Math.PI / 2;
      rotor.position.x = isRear ? 0.13 : -0.105;
      wg.add(rotor);

      return wg;
    };

    // Rear wheel + sculpted curved swingarm
    this.rearWheel.add(buildWheel(this.rearRadius, 0.3, true));
    this.rearWheel.position.set(0, this.rearRadius, 0.86);
    this.bikeBody.add(this.rearWheel);

    [-0.19, 0.19].forEach((sx) => {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.56, 0.06),
        new THREE.Vector3(sx * 1.05, 0.50, 0.48),
        new THREE.Vector3(sx, this.rearRadius, 0.86)
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.042, 8, false), matAlloy);
      arm.castShadow = true;
      this.bikeBody.add(arm);
    });

    // Rear monoshock coil
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.44, 12), matRed);
    shock.position.set(0, 0.68, 0.42);
    shock.rotation.x = 0.46;
    this.bikeBody.add(shock);

    // Sculpted rounded engine crankcase & cylinder heads
    const crank = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.28, 8, 16), matFrame);
    crank.rotation.x = Math.PI / 2;
    crank.position.set(0, 0.6, -0.02);
    crank.castShadow = true;
    this.bikeBody.add(crank);

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.34, 14), matAlloy);
    cyl.position.set(0, 0.78, -0.14);
    cyl.rotation.x = 0.35;
    this.bikeBody.add(cyl);

    // Aluminum belly pan / skid fairing curved underneath
    const bellyCurve = new THREE.Shape();
    bellyCurve.moveTo(-0.36, 0.42);
    bellyCurve.quadraticCurveTo(0.05, 0.34, 0.36, 0.48);
    bellyCurve.lineTo(0.28, 0.64);
    bellyCurve.quadraticCurveTo(-0.08, 0.54, -0.32, 0.62);
    bellyCurve.closePath();
    const bellyGeo = new THREE.ExtrudeGeometry(bellyCurve, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 });
    bellyGeo.rotateY(Math.PI / 2);
    bellyGeo.translate(-0.17, 0, 0);
    const belly = new THREE.Mesh(bellyGeo, matCarbon);
    belly.castShadow = true;
    this.bikeBody.add(belly);

    // Tubular trellis steel side frames
    [-0.18, 0.18].forEach((fx) => {
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fx * 0.9, 1.08, -0.48),
        new THREE.Vector3(fx * 1.12, 0.88, -0.08),
        new THREE.Vector3(fx, 0.92, 0.48),
        new THREE.Vector3(fx * 0.72, 1.12, 0.92)
      ]);
      const rail = new THREE.Mesh(new THREE.TubeGeometry(fCurve, 18, 0.026, 8, false), matRed);
      rail.castShadow = true;
      this.bikeBody.add(rail);
    });

    // Sculpted aerodynamic tank + side fairings (ExtrudeGeometry with smooth bevels!)
    const tankShape = new THREE.Shape();
    tankShape.moveTo(-0.56, 0.92);
    tankShape.bezierCurveTo(-0.46, 1.24, -0.18, 1.32, 0.12, 1.22);
    tankShape.quadraticCurveTo(0.32, 1.14, 0.34, 0.98);
    tankShape.quadraticCurveTo(-0.1, 0.82, -0.56, 0.92);
    const tankGeo = new THREE.ExtrudeGeometry(tankShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.06,
      bevelSegments: 5
    });
    tankGeo.rotateY(Math.PI / 2);
    tankGeo.translate(-0.18, 0, 0);
    const tank = new THREE.Mesh(tankGeo, matBlue);
    tank.castShadow = true;
    this.bikeBody.add(tank);

    // Sleek white racing side boomerang graphics
    [-0.255, 0.255].forEach((sx) => {
      const fin = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.42, 6, 10), matWhite);
      fin.position.set(sx, 1.04, -0.22);
      fin.rotation.x = 1.25;
      fin.rotation.z = sx > 0 ? -0.18 : 0.18;
      this.bikeBody.add(fin);
    });

    // Sculpted curved moto saddle seat
    const seatGeo = new THREE.CapsuleGeometry(0.145, 0.56, 8, 14);
    seatGeo.scale(1.05, 0.55, 1.0);
    const seat = new THREE.Mesh(seatGeo, matLeather);
    seat.rotation.x = Math.PI / 2 - 0.08;
    seat.position.set(0, 0.99, 0.36);
    seat.castShadow = true;
    this.bikeBody.add(seat);

    // Swept aerodynamic tail cowl + V-shaped glowing LED taillight bar
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0.34, 0.98);
    tailShape.quadraticCurveTo(0.76, 1.06, 1.18, 1.18);
    tailShape.quadraticCurveTo(1.26, 1.12, 1.1, 1.0);
    tailShape.quadraticCurveTo(0.72, 0.88, 0.34, 0.92);
    tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.04,
      bevelSegments: 4
    });
    tailGeo.rotateY(Math.PI / 2);
    tailGeo.translate(-0.1, 0, 0);
    const tail = new THREE.Mesh(tailGeo, matBlue);
    tail.castShadow = true;
    this.bikeBody.add(tail);

    // Sleek wrap-around glowing red LED tail blade
    const tailGlowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.16, 1.12, 1.12),
      new THREE.Vector3(0, 1.15, 1.24),
      new THREE.Vector3(0.16, 1.12, 1.12)
    ]);
    this.bikeBody.add(new THREE.Mesh(new THREE.TubeGeometry(tailGlowCurve, 12, 0.028, 8, false), matTaillight));

    // Curved rear mudguard hugging the knobby rear tire
    const rearGuard = new THREE.Mesh(
      new THREE.TorusGeometry(this.rearRadius + 0.08, 0.055, 8, 16, 1.2),
      matCarbon
    );
    rearGuard.rotation.y = Math.PI / 2;
    rearGuard.rotation.z = 0.72;
    rearGuard.scale.set(1, 1, 2.1);
    rearGuard.position.set(0, this.rearRadius, 0.86);
    this.bikeBody.add(rearGuard);

    // Curved twin titanium/carbon upswept exhaust pipes (CatmullRomCurve3 + TubeGeometry!)
    [-0.22, 0.22].forEach((ex) => {
      const pipeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ex * 0.7, 0.54, -0.26),
        new THREE.Vector3(ex * 1.05, 0.52, 0.22),
        new THREE.Vector3(ex * 1.12, 0.72, 0.66),
        new THREE.Vector3(ex * 1.08, 0.9, 1.02)
      ]);
      const header = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 16, 0.032, 8, false), matChrome);
      header.castShadow = true;
      this.bikeBody.add(header);

      const muffler = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 8, 14), matCarbon);
      muffler.position.set(ex * 1.06, 0.92, 1.08);
      muffler.rotation.x = 1.18;
      muffler.castShadow = true;
      this.bikeBody.add(muffler);

      const tip = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14), matChrome);
      tip.position.set(ex * 1.06, 0.99, 1.26);
      tip.rotation.x = -0.35;
      this.bikeBody.add(tip);
    });

    // --- Articulated Front USD Steering Fork ---
    this.frontFork.position.set(0, 1.14, -0.56);
    this.bikeBody.add(this.frontFork);

    [-0.14, 0.14].forEach((fx) => {
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.032, 0.48, 12), matGold);
      upper.position.set(fx, -0.14, -0.14);
      upper.rotation.x = -0.36;
      upper.castShadow = true;
      this.frontFork.add(upper);

      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.023, 0.42, 12), matChrome);
      lower.position.set(fx, -0.46, -0.26);
      lower.rotation.x = -0.36;
      this.frontFork.add(lower);
    });

    // Sculpted rounded front headlight cowl + twin LED eyes + curved tinted windscreen
    const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), matBlue);
    cowl.scale.set(1.0, 0.85, 1.3);
    cowl.position.set(0, 0.06, -0.24);
    cowl.castShadow = true;
    this.frontFork.add(cowl);

    [-0.07, 0.07].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), matHeadlight);
      hl.position.set(lx, 0.06, -0.42);
      this.frontFork.add(hl);
    });

    const screen = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.34, 14, 1, true, -0.85, 1.7),
      matVisor
    );
    screen.position.set(0, 0.25, -0.16);
    screen.rotation.x = -0.5;
    screen.rotation.y = Math.PI;
    this.frontFork.add(screen);

    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.02), matDash);
    dash.position.set(0, 0.2, -0.09);
    dash.rotation.x = -0.68;
    this.frontFork.add(dash);

    // Curved handlebars + rubber grips + rounded barkbuster handguards
    const barCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.46, 0.22, 0.08),
      new THREE.Vector3(-0.22, 0.26, -0.02),
      new THREE.Vector3(0.22, 0.26, -0.02),
      new THREE.Vector3(0.46, 0.22, 0.08)
    ]);
    this.frontFork.add(new THREE.Mesh(new THREE.TubeGeometry(barCurve, 16, 0.018, 8, false), matChrome));

    [-0.42, 0.42].forEach((gx) => {
      const guard = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.14, 6, 10), matWhite);
      guard.rotation.z = Math.PI / 2;
      guard.position.set(gx, 0.23, -0.03);
      this.frontFork.add(guard);
    });

    // Curved front fender + steerable front wheel
    const fGuard = new THREE.Mesh(
      new THREE.TorusGeometry(this.frontRadius + 0.06, 0.052, 8, 16, 1.35),
      matBlue
    );
    fGuard.rotation.y = Math.PI / 2;
    fGuard.rotation.z = 0.85;
    fGuard.scale.set(1, 1, 1.85);
    fGuard.position.set(0, -0.7, -0.34);
    this.frontFork.add(fGuard);

    this.frontWheel.add(buildWheel(this.frontRadius, 0.22, false));
    this.frontWheel.position.set(0, -0.7, -0.34);
    this.frontFork.add(this.frontWheel);

    // --- Organic Sculpted Winter Moto Rider (smooth capsules, ZERO boxes!) ---
    this.riderGroup.position.set(0, 1.0, 0.26);
    this.bikeBody.add(this.riderGroup);

    // Sculpted athletic jacket torso
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.34, 10, 18), matLeather);
    torso.scale.set(1.06, 1.0, 0.78);
    torso.position.set(0, 0.42, -0.08);
    torso.rotation.x = 0.56;
    torso.castShadow = true;
    this.riderGroup.add(torso);

    // Red shoulder racing stripes / armor pads
    [-0.22, 0.22].forEach((sx) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), matRed);
      sh.position.set(sx, 0.59, -0.18);
      sh.castShadow = true;
      this.riderGroup.add(sh);
    });

    // Sleek hardshell moto aero backpack (curved capsule, white accent + reflective stripe!)
    const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.26, 10, 16), matCarbon);
    pack.scale.set(1.05, 1.0, 0.56);
    pack.position.set(0, 0.48, 0.12);
    pack.rotation.x = 0.56;
    pack.castShadow = true;
    this.riderGroup.add(pack);

    const packStrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.16, 6, 8), matWhite);
    packStrip.rotation.z = Math.PI / 2;
    packStrip.position.set(0, 0.46, 0.215);
    this.riderGroup.add(packStrip);

    // Aerodynamic full-face racing helmet (gloss white shell, blue racing stripe, dark iridium visor, rear spoiler!)
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.195, 24, 18), matHelmet);
    helmet.scale.set(0.92, 0.98, 1.15);
    helmet.position.set(0, 0.84, -0.26);
    helmet.castShadow = true;
    this.riderGroup.add(helmet);

    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.186, 18, 12, 0, Math.PI, 0.35, 0.85),
      matVisor
    );
    visor.rotation.y = -Math.PI / 2;
    visor.position.set(0, 0.84, -0.29);
    this.riderGroup.add(visor);

    const hStripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 6, 10), matBlue);
    hStripe.rotation.x = Math.PI / 2 + 0.12;
    hStripe.position.set(0, 0.99, -0.25);
    this.riderGroup.add(hStripe);

    const spoiler = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.14, 6, 10), matRed);
    spoiler.rotation.z = Math.PI / 2;
    spoiler.position.set(0, 0.88, -0.05);
    this.riderGroup.add(spoiler);

    // Smooth curved arms reaching from shoulders to handlebars
    [-1, 1].forEach((side) => {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.24, 0.57, -0.18),
        new THREE.Vector3(side * 0.36, 0.45, -0.44),
        new THREE.Vector3(side * 0.39, 0.36, -0.74)
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.058, 10, false), matLeather);
      arm.castShadow = true;
      this.riderGroup.add(arm);

      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), matRed);
      glove.position.set(side * 0.39, 0.36, -0.76);
      this.riderGroup.add(glove);
    });

    // Organic bent legs & riding boots hugging fuel tank
    [-1, 1].forEach((side) => {
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.14, 0.14, 0.16),
        new THREE.Vector3(side * 0.25, 0.0, -0.16),
        new THREE.Vector3(side * 0.21, -0.32, 0.02)
      ]);
      const leg = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 12, 0.078, 10, false), matLeather);
      leg.castShadow = true;
      this.riderGroup.add(leg);

      const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.16, 6, 10), matRubber);
      boot.rotation.x = Math.PI / 2;
      boot.position.set(side * 0.21, -0.38, -0.02);
      this.riderGroup.add(boot);
    });

    // Translucent emerald/cyan Energy Shield bubble (visible when shield pickup active!)
    this.shieldBubble = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.38, 2),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.25, 1.6, 1.35),
        transparent: true,
        opacity: 0.22,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.shieldBubble.scale.set(0.75, 0.92, 1.15);
    this.shieldBubble.position.set(0, 1.05, 0.05);
    this.shieldBubble.visible = false;
    this.visual.add(this.shieldBubble);

    // Grounded contact shadow directly under bike wheels
    this.shadowBlob = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 24),
      new THREE.MeshBasicMaterial({
        color: '#121d2a',
        transparent: true,
        opacity: 0.42,
        depthWrite: false
      })
    );
    this.shadowBlob.scale.set(0.6, 1.48, 1);
  }

  public setLivery(livery: BikeLivery): void {
    if (livery === 'gold') {
      this.bodyMat.color.set('#1c2028');
      this.bodyMat.metalness = 0.72;
      this.bodyMat.roughness = 0.24;
      this.accentMat.color.set('#f5be2e');
      this.frameAccentMat.color.set('#f5be2e');
      this.helmetMat.color.set('#181c22');
    } else if (livery === 'red') {
      this.bodyMat.color.set('#d91f26');
      this.bodyMat.metalness = 0.48;
      this.bodyMat.roughness = 0.14;
      this.accentMat.color.set('#f5f7fa');
      this.frameAccentMat.color.set('#f5f7fa');
      this.helmetMat.color.set('#d91f26');
    } else {
      this.bodyMat.color.set('#0e60cf');
      this.bodyMat.metalness = 0.56;
      this.bodyMat.roughness = 0.14;
      this.accentMat.color.set('#e8eef5');
      this.frameAccentMat.color.set('#d62e2a');
      this.helmetMat.color.set('#f0f4f8');
    }
  }

  public updatePose(
    dt: number,
    steerTilt: number,
    vy: number,
    speed: number,
    squash: number,
    invulnTimer: number,
    ducking: boolean,
    idle: boolean,
    elapsed: number,
    boosting = false,
    shieldActive = false
  ): void {
    this.wheelAngle += (speed / this.rearRadius) * dt;
    this.rearWheel.rotation.x = -this.wheelAngle;
    this.frontWheel.rotation.x = -this.wheelAngle * (this.rearRadius / this.frontRadius);

    const k = 1 - Math.exp(-14 * dt);
    this.frontFork.rotation.y = THREE.MathUtils.lerp(this.frontFork.rotation.y, -steerTilt * 0.28, k);

    const s = Math.max(0, Math.min(0.28, squash));
    this.visual.scale.set(1 + s * 0.12, 1 - s * 0.36, 1 + s * 0.06);
    this.visual.visible = invulnTimer > 0 ? Math.floor(invulnTimer * 16) % 2 === 0 : true;
    this.bikeBody.position.y = idle ? Math.sin(elapsed * 14) * 0.008 : 0;

    // Sporty cornering lean + boost/jump pitch
    this.visual.rotation.z = THREE.MathUtils.lerp(this.visual.rotation.z, -steerTilt * 0.44, k);
    this.visual.rotation.y = THREE.MathUtils.lerp(this.visual.rotation.y, -steerTilt * 0.15, k);
    const targetPitch = Math.max(-0.22, Math.min(0.32, vy * 0.024 + (boosting ? 0.045 : 0)));
    this.visual.rotation.x = THREE.MathUtils.lerp(this.visual.rotation.x, targetPitch, 1 - Math.exp(-10 * dt));

    // Rider tucks low aerodynamically on Swipe Down / Duck AND hangs into turns!
    const targetTuck = ducking ? 0.56 : boosting ? 0.28 : 0;
    const targetRiderY = ducking ? 0.78 : boosting ? 0.94 : 1.0;
    this.riderGroup.rotation.x = THREE.MathUtils.lerp(this.riderGroup.rotation.x, targetTuck, k);
    this.riderGroup.position.y = THREE.MathUtils.lerp(this.riderGroup.position.y, targetRiderY, k);
    this.riderGroup.rotation.z = THREE.MathUtils.lerp(this.riderGroup.rotation.z, -steerTilt * 0.24, k);

    // Animate nitro exhaust flames
    for (let i = 0; i < this.flameCones.length; i++) {
      const f = this.flameCones[i];
      f.visible = boosting;
      if (boosting) {
        const pulse = 0.78 + Math.sin(elapsed * 55 + i * 2.3) * 0.28;
        f.scale.set(0.95, pulse * 1.25, 0.95);
      }
    }

    // Animate energy shield bubble
    this.shieldBubble.visible = shieldActive;
    if (shieldActive) {
      this.shieldBubble.rotation.y = elapsed * 1.6;
      this.shieldBubble.rotation.x = Math.sin(elapsed * 2.1) * 0.18;
      const mat = this.shieldBubble.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.18 + Math.sin(elapsed * 6.5) * 0.06;
    }
  }
}
