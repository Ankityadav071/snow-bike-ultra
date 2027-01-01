import * as THREE from 'three';

/**
 * High-detail All-Terrain Road / Snow Adventure Bike + Winter Moto Rider.
 * Designed to look crisp on both paved roads and groomed alpine snow tracks:
 * - Fat knobby dual-sport front & rear wheels (real spinning + tread lugs)
 * - Articulated front USD gold fork assembly that physically steers into turns
 * - Metallic racing-blue clearcoat sculpted tank, trellis frame, engine block
 * - LED projector headlight + glowing crimson tail-light bar (HDR bloom)
 * - Twin upswept stainless exhaust mufflers
 * - Full-gear moto rider with backpack & full-face reflective-visor helmet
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

  constructor() {
    this.root.add(this.visual);
    this.visual.add(this.bikeBody);

    // PBR Materials
    const matPaintBlue = new THREE.MeshPhysicalMaterial({
      color: '#0e5ac4',
      roughness: 0.16,
      metalness: 0.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.85
    });
    const matPaintSilver = new THREE.MeshStandardMaterial({
      color: '#d4dde6',
      roughness: 0.26,
      metalness: 0.78,
      envMapIntensity: 1.5
    });
    const matFrame = new THREE.MeshStandardMaterial({
      color: '#252a32',
      roughness: 0.44,
      metalness: 0.72
    });
    const matEngine = new THREE.MeshStandardMaterial({
      color: '#464d57',
      roughness: 0.42,
      metalness: 0.8
    });
    const matGoldFork = new THREE.MeshStandardMaterial({
      color: '#d4a12c',
      roughness: 0.22,
      metalness: 0.9,
      envMapIntensity: 1.7
    });
    const matChrome = new THREE.MeshStandardMaterial({
      color: '#e6edf5',
      roughness: 0.14,
      metalness: 0.95,
      envMapIntensity: 1.9
    });
    const matRubber = new THREE.MeshStandardMaterial({
      color: '#16181c',
      roughness: 0.92,
      metalness: 0.04
    });
    const matSeat = new THREE.MeshStandardMaterial({
      color: '#1c1f26',
      roughness: 0.84,
      metalness: 0.04
    });
    const matCarbon = new THREE.MeshStandardMaterial({
      color: '#23262c',
      roughness: 0.36,
      metalness: 0.38
    });
    const matJacket = new THREE.MeshStandardMaterial({
      color: '#1b2029',
      roughness: 0.68,
      metalness: 0.08
    });
    const matAccentRed = new THREE.MeshStandardMaterial({
      color: '#b82528',
      roughness: 0.45,
      metalness: 0.18
    });
    const matHelmet = new THREE.MeshPhysicalMaterial({
      color: '#121720',
      roughness: 0.16,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.7
    });
    const matVisor = new THREE.MeshPhysicalMaterial({
      color: '#1f5a96',
      roughness: 0.05,
      metalness: 0.85,
      clearcoat: 1.0,
      envMapIntensity: 2.0
    });
    const matHeadlight = new THREE.MeshBasicMaterial({
      color: new THREE.Color(3.2, 2.95, 2.3)
    });
    const matTaillight = new THREE.MeshBasicMaterial({
      color: new THREE.Color(3.4, 0.35, 0.25)
    });
    const matDash = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.6, 1.5, 2.4)
    });

    // Helper: build detailed dual-sport knobby road/snow wheel
    const buildWheel = (outerR: number, width: number, lugCount: number, isRear: boolean): THREE.Group => {
      const wg = new THREE.Group();
      const torusR = outerR - width * 0.46;
      const tire = new THREE.Mesh(
        new THREE.TorusGeometry(torusR, width * 0.48, 12, 28),
        matRubber
      );
      tire.rotation.y = Math.PI / 2;
      tire.castShadow = true;
      wg.add(tire);

      // Tread knobs (grip both asphalt and packed snow!)
      const lugGeo = new THREE.BoxGeometry(width * 0.72, 0.055, 0.085);
      for (let i = 0; i < lugCount; i++) {
        const a = (i / lugCount) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, matRubber);
        lug.position.set(0, Math.sin(a) * (outerR - 0.015), Math.cos(a) * (outerR - 0.015));
        lug.rotation.x = -a;
        wg.add(lug);
      }

      // Metallic rim hoop + hub + spokes
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(torusR * 0.76, torusR * 0.76, width * 0.62, 20, 1, true),
        matFrame
      );
      rim.rotation.z = Math.PI / 2;
      wg.add(rim);

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, width * 0.92, 12),
        matEngine
      );
      hub.rotation.z = Math.PI / 2;
      wg.add(hub);

      // 8 crossed steel spokes
      const spokeGeo = new THREE.CylinderGeometry(0.01, 0.01, torusR * 1.48, 5);
      for (let s = 0; s < 4; s++) {
        const sp = new THREE.Mesh(spokeGeo, matChrome);
        sp.rotation.x = (s / 4) * Math.PI;
        sp.position.x = s % 2 === 0 ? -0.025 : 0.025;
        wg.add(sp);
      }

      // Brake disc rotor (steel) + caliper
      const rotor = new THREE.Mesh(
        new THREE.CylinderGeometry(outerR * 0.44, outerR * 0.44, 0.02, 16),
        matChrome
      );
      rotor.rotation.z = Math.PI / 2;
      rotor.position.x = isRear ? 0.13 : -0.11;
      wg.add(rotor);

      return wg;
    };

    // --- Wheels & Swingarm ---
    this.rearWheel.add(buildWheel(this.rearRadius, 0.28, 18, true));
    this.rearWheel.position.set(0, this.rearRadius, 0.84);
    this.bikeBody.add(this.rearWheel);

    // Rear aluminum swingarm forks
    [-0.18, 0.18].forEach((sx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08, 0.78), matPaintSilver);
      arm.position.set(sx, 0.47, 0.49);
      arm.rotation.x = 0.08;
      arm.castShadow = true;
      this.bikeBody.add(arm);
    });

    // Rear shock absorber (bright coil spring hint)
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10), matAccentRed);
    shock.position.set(0, 0.66, 0.44);
    shock.rotation.x = 0.42;
    this.bikeBody.add(shock);

    // Engine block & crankcase
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.56), matEngine);
    engine.position.set(0, 0.66, -0.04);
    engine.castShadow = true;
    this.bikeBody.add(engine);

    const skidPlate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.46), matPaintSilver);
    skidPlate.position.set(0, 0.41, -0.12);
    skidPlate.rotation.x = -0.22;
    this.bikeBody.add(skidPlate);

    // Twin-spar frame rails
    [-0.17, 0.17].forEach((fx) => {
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.92), matFrame);
      spar.position.set(fx, 0.9, -0.18);
      spar.rotation.x = -0.34;
      spar.castShadow = true;
      this.bikeBody.add(spar);

      const subRail = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.055, 0.78), matFrame);
      subRail.position.set(fx * 0.9, 0.92, 0.56);
      subRail.rotation.x = 0.18;
      this.bikeBody.add(subRail);
    });

    // Sculpted blue metallic fuel tank + silver side shroud panels
    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), matPaintBlue);
    tank.scale.set(0.95, 0.82, 1.55);
    tank.position.set(0, 1.07, -0.22);
    tank.castShadow = true;
    this.bikeBody.add(tank);

    [-0.22, 0.22].forEach((sx) => {
      const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.48), matPaintBlue);
      shroud.position.set(sx, 0.98, -0.36);
      shroud.rotation.y = sx > 0 ? -0.18 : 0.18;
      shroud.rotation.x = 0.22;
      shroud.castShadow = true;
      this.bikeBody.add(shroud);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.05, 0.36), matPaintSilver);
      stripe.position.set(sx, 1.02, -0.35);
      stripe.rotation.y = sx > 0 ? -0.18 : 0.18;
      stripe.rotation.x = 0.22;
      this.bikeBody.add(stripe);
    });

    // Contoured adventure saddle seat
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.74), matSeat);
    seat.position.set(0, 0.98, 0.38);
    seat.rotation.x = 0.06;
    seat.castShadow = true;
    this.bikeBody.add(seat);

    // Rear tail cowling + fender + glowing crimson LED taillight bar
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.56), matPaintBlue);
    tail.position.set(0, 1.04, 0.88);
    tail.rotation.x = 0.2;
    tail.castShadow = true;
    this.bikeBody.add(tail);

    const mudRear = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.38), matRubber);
    mudRear.position.set(0, 0.88, 1.15);
    mudRear.rotation.x = 0.65;
    this.bikeBody.add(mudRear);

    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.06), matTaillight);
    tailLight.position.set(0, 1.08, 1.17);
    this.bikeBody.add(tailLight);

    // Rear license plate holder detail
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.015), matPaintSilver);
    plate.position.set(0, 0.88, 1.24);
    plate.rotation.x = 0.55;
    this.bikeBody.add(plate);

    // Twin upswept stainless exhaust pipes + carbon mufflers
    [-0.22, 0.22].forEach((ex) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.95, 10), matChrome);
      pipe.position.set(ex, 0.68, 0.42);
      pipe.rotation.x = 1.25;
      this.bikeBody.add(pipe);

      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.48, 12), matCarbon);
      can.position.set(ex, 0.86, 0.92);
      can.rotation.x = 1.32;
      can.castShadow = true;
      this.bikeBody.add(can);
    });

    // --- Articulated Front Steering Fork Assembly ---
    this.frontFork.position.set(0, 1.12, -0.56);
    this.bikeBody.add(this.frontFork);

    // Dual gold USD suspension tubes
    [-0.145, 0.145].forEach((fx) => {
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.032, 0.48, 10), matGoldFork);
      upper.position.set(fx, -0.14, -0.14);
      upper.rotation.x = -0.36;
      upper.castShadow = true;
      this.frontFork.add(upper);

      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.024, 0.42, 10), matChrome);
      lower.position.set(fx, -0.46, -0.26);
      lower.rotation.x = -0.36;
      this.frontFork.add(lower);
    });

    // Triple clamp + high front mudguard fender
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.16), matFrame);
    clamp.position.set(0, 0.05, -0.06);
    this.frontFork.add(clamp);

    const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.56), matPaintBlue);
    frontFender.position.set(0, -0.16, -0.38);
    frontFender.rotation.x = 0.22;
    frontFender.castShadow = true;
    this.frontFork.add(frontFender);

    // Headlight cowl + glowing LED halo projector + digital cockpit screen
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.26), matPaintBlue);
    cowl.position.set(0, 0.06, -0.22);
    cowl.rotation.x = -0.2;
    cowl.castShadow = true;
    this.frontFork.add(cowl);

    const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 16), matHeadlight);
    headlight.rotation.x = Math.PI / 2;
    headlight.position.set(0, 0.05, -0.34);
    this.frontFork.add(headlight);

    const windscreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.03),
      matVisor
    );
    windscreen.position.set(0, 0.26, -0.18);
    windscreen.rotation.x = -0.48;
    this.frontFork.add(windscreen);

    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.03), matDash);
    dash.position.set(0, 0.18, -0.11);
    dash.rotation.x = -0.65;
    this.frontFork.add(dash);

    // Wide moto handlebars + grips + handguards
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 10), matChrome);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.24, 0.02);
    this.frontFork.add(bar);

    [-0.42, 0.42].forEach((gx) => {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.18, 10), matRubber);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(gx, 0.24, 0.03);
      this.frontFork.add(grip);

      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.07), matPaintBlue);
      guard.position.set(gx, 0.24, -0.05);
      this.frontFork.add(guard);
    });

    // Front wheel attached to articulated fork bottom
    this.frontWheel.add(buildWheel(this.frontRadius, 0.21, 16, false));
    this.frontWheel.position.set(0, -0.7, -0.34);
    this.frontFork.add(this.frontWheel);

    // Subtle soft volumetric headlight beam cone projected forward onto snow
    const beamGeo = new THREE.ConeGeometry(1.8, 7.5, 16, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, -4.0);
    const beam = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: '#fff4d4',
        transparent: true,
        opacity: 0.06,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    beam.position.set(0, 0.02, -0.3);
    beam.rotation.x = -0.14;
    this.frontFork.add(beam);

    // --- Winter Moto Rider (leans dynamically into turns!) ---
    this.riderGroup.position.set(0, 1.0, 0.26);
    this.bikeBody.add(this.riderGroup);

    // Torso (armored dark moto jacket leaning slightly forward)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.28), matJacket);
    torso.position.set(0, 0.42, -0.06);
    torso.rotation.x = 0.46;
    torso.castShadow = true;
    this.riderGroup.add(torso);

    // Shoulder pads
    [-0.24, 0.24].forEach((sx) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), matAccentRed);
      sh.position.set(sx, 0.62, -0.15);
      sh.castShadow = true;
      this.riderGroup.add(sh);
    });

    // Sleek riding backpack with reflective silver strip
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.14), matFrame);
    pack.position.set(0, 0.48, 0.14);
    pack.rotation.x = 0.46;
    pack.castShadow = true;
    this.riderGroup.add(pack);
    const packReflect = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.02), matChrome);
    packReflect.position.set(0, 0.42, 0.21);
    packReflect.rotation.x = 0.46;
    this.riderGroup.add(packReflect);

    // Full-face adventure helmet with reflective iridium visor & peak
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), matHelmet);
    helmet.scale.set(0.94, 1.02, 1.12);
    helmet.position.set(0, 0.85, -0.22);
    helmet.castShadow = true;
    this.riderGroup.add(helmet);

    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI, 0.25, 0.9), matVisor);
    visor.rotation.y = -Math.PI / 2;
    visor.position.set(0, 0.85, -0.25);
    this.riderGroup.add(visor);

    const helmetStripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.36), matPaintBlue);
    helmetStripe.position.set(0, 0.98, -0.22);
    this.riderGroup.add(helmetStripe);

    const peak = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.18), matHelmet);
    peak.position.set(0, 0.97, -0.44);
    peak.rotation.x = 0.18;
    this.riderGroup.add(peak);

    // Arms reaching cleanly toward handlebars
    [-0.27, 0.27].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.56, 10), matJacket);
      arm.position.set(ax * 1.2, 0.52, -0.42);
      arm.rotation.x = 1.25;
      arm.rotation.z = ax > 0 ? -0.3 : 0.3;
      arm.castShadow = true;
      this.riderGroup.add(arm);
    });

    // Legs & moto boots hugging tank / footpegs
    [-0.22, 0.22].forEach((lx) => {
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.18, 0.42), matJacket);
      thigh.position.set(lx, 0.02, -0.1);
      thigh.rotation.x = 0.22;
      thigh.castShadow = true;
      this.riderGroup.add(thigh);

      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.36, 0.18), matRubber);
      boot.position.set(lx * 1.05, -0.24, -0.02);
      boot.castShadow = true;
      this.riderGroup.add(boot);
    });

    // Grounded elongated contact shadow directly under both wheels
    this.shadowBlob = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 24),
      new THREE.MeshBasicMaterial({
        color: '#18304a',
        transparent: true,
        opacity: 0.4,
        depthWrite: false
      })
    );
    this.shadowBlob.scale.set(0.65, 1.45, 1);
  }

  public updatePose(
    dt: number,
    steerTilt: number,
    vy: number,
    speed: number,
    squash: number,
    invulnTimer: number,
    idle: boolean,
    elapsed: number
  ): void {
    // Smooth wheel spin proportional to ground speed
    this.wheelAngle += (speed / this.rearRadius) * dt;
    this.rearWheel.rotation.x = -this.wheelAngle;
    this.frontWheel.rotation.x = -this.wheelAngle * (this.rearRadius / this.frontRadius);

    // Physical handlebar / front fork steering
    this.frontFork.rotation.y = THREE.MathUtils.lerp(
      this.frontFork.rotation.y,
      -steerTilt * 0.28,
      1 - Math.exp(-14 * dt)
    );

    // Suspension squat on landing / gentle engine vibration idle
    const smoothSquash = Math.max(0, Math.min(0.28, squash));
    this.visual.scale.set(1 + smoothSquash * 0.14, 1 - smoothSquash * 0.42, 1 + smoothSquash * 0.08);
    this.visual.visible = invulnTimer > 0 ? Math.floor(invulnTimer * 16) % 2 === 0 : true;
    this.bikeBody.position.y = idle ? Math.sin(elapsed * 14) * 0.008 : 0;

    // Realistic motorcycle cornering lean + pitch (wheelie lift on big boost/jump!)
    const leanK = 1 - Math.exp(-12 * dt);
    this.visual.rotation.z = THREE.MathUtils.lerp(this.visual.rotation.z, -steerTilt * 0.42, leanK);
    this.visual.rotation.y = THREE.MathUtils.lerp(this.visual.rotation.y, -steerTilt * 0.16, leanK);
    const targetPitch = Math.max(-0.22, Math.min(0.32, vy * 0.024));
    this.visual.rotation.x = THREE.MathUtils.lerp(this.visual.rotation.x, targetPitch, 1 - Math.exp(-10 * dt));

    // Rider hangs slightly further into the corner
    this.riderGroup.rotation.z = THREE.MathUtils.lerp(
      this.riderGroup.rotation.z,
      -steerTilt * 0.22,
      leanK
    );
  }
}
