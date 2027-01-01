import * as THREE from 'three';
import type { PBRTextureSet } from '../engine/Textures';
import { createSnowMaterial } from '../engine/SnowMaterial';

export interface AnimatedPropRefs {
  windmillBlades: THREE.Group | null;
  clothFlags: { mesh: THREE.Mesh; baseZ: Float32Array }[];
  rampTextures: THREE.Texture[];
}

export class AssetsFactory {
  private readonly tex: PBRTextureSet;
  private readonly matBarn: THREE.MeshStandardMaterial;
  private readonly matTrim: THREE.MeshStandardMaterial;
  private readonly matRoof: THREE.MeshStandardMaterial;
  private readonly matRoofSnow: THREE.MeshStandardMaterial;
  private readonly matTimber: THREE.MeshStandardMaterial;
  private readonly matTimberDark: THREE.MeshStandardMaterial;
  private readonly matHaySide: THREE.MeshStandardMaterial;
  private readonly matHayEnd: THREE.MeshStandardMaterial;
  private readonly matTwine: THREE.MeshStandardMaterial;
  private readonly matPumpkin: THREE.MeshStandardMaterial;
  private readonly matStem: THREE.MeshStandardMaterial;
  private readonly matRock: THREE.MeshStandardMaterial;
  private readonly matSilo: THREE.MeshStandardMaterial;
  private readonly matSpruceCard: THREE.MeshStandardMaterial;
  private readonly matRampTop: THREE.MeshStandardMaterial;
  private readonly matRampSide: THREE.MeshStandardMaterial;
  private readonly matBeacon: THREE.MeshBasicMaterial;
  private readonly matFinishBanner: THREE.MeshStandardMaterial;
  private readonly anim: AnimatedPropRefs;

  constructor(textures: PBRTextureSet, sunDir: THREE.Vector3) {
    this.tex = textures;
    this.anim = { windmillBlades: null, clothFlags: [], rampTextures: [textures.rampAlbedo, textures.rampNormal] };

    this.matBarn = new THREE.MeshStandardMaterial({
      map: textures.barnAlbedo,
      normalMap: textures.barnNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.84,
      metalness: 0.04
    });

    this.matTrim = new THREE.MeshStandardMaterial({ color: '#e5e9ee', roughness: 0.72, metalness: 0.05 });

    this.matRoof = new THREE.MeshStandardMaterial({
      map: textures.roofSlateAlbedo,
      normalMap: textures.roofSlateNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.72,
      metalness: 0.14
    });

    this.matRoofSnow = createSnowMaterial({
      albedo: textures.snowAlbedo,
      normal: textures.snowNormal,
      rough: textures.snowRough,
      sunDir,
      tint: '#eef4fa',
      normalScale: 0.45,
      sparkleStrength: 0.45
    });

    this.matTimber = new THREE.MeshStandardMaterial({
      map: textures.timberAlbedo,
      normalMap: textures.timberNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.9
    });

    this.matTimberDark = new THREE.MeshStandardMaterial({
      map: textures.timberAlbedo,
      color: '#73543a',
      normalMap: textures.timberNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.9
    });

    this.matHaySide = new THREE.MeshStandardMaterial({
      map: textures.hayAlbedo,
      normalMap: textures.hayNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.98
    });

    this.matHayEnd = new THREE.MeshStandardMaterial({
      map: textures.hayEndAlbedo,
      normalMap: textures.hayEndNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.98
    });

    this.matTwine = new THREE.MeshStandardMaterial({ color: '#4f3218', roughness: 0.92 });

    this.matPumpkin = new THREE.MeshStandardMaterial({
      map: textures.pumpkinAlbedo,
      normalMap: textures.pumpkinNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.56,
      metalness: 0.02
    });

    this.matStem = new THREE.MeshStandardMaterial({ color: '#395222', roughness: 0.9 });

    this.matRock = new THREE.MeshStandardMaterial({
      map: textures.rockAlbedo,
      normalMap: textures.rockNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughness: 0.9,
      metalness: 0.05
    });

    this.matSilo = new THREE.MeshStandardMaterial({
      map: textures.siloAlbedo,
      normalMap: textures.siloNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.36,
      metalness: 0.78,
      envMapIntensity: 1.4
    });

    // Alpha-cutout frosted spruce foliage card (real needle branches, zero smooth cones!)
    this.matSpruceCard = new THREE.MeshStandardMaterial({
      map: textures.spruceBranch,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0.02
    });

    this.matRampTop = new THREE.MeshStandardMaterial({
      map: textures.rampAlbedo,
      normalMap: textures.rampNormal,
      normalScale: new THREE.Vector2(0.8, 0.8),
      emissive: '#4d3000',
      emissiveIntensity: 0.14,
      roughness: 0.46,
      metalness: 0.18
    });

    this.matRampSide = new THREE.MeshStandardMaterial({
      color: '#8f691e',
      roughness: 0.58,
      metalness: 0.34
    });

    // HDR emissive amber beacon strip for UnrealBloom glow
    this.matBeacon = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.4, 1.65, 0.32)
    });

    this.matFinishBanner = new THREE.MeshStandardMaterial({
      map: textures.finishCheck,
      roughness: 0.78,
      side: THREE.DoubleSide
    });
  }

  public getAnimatedRefs(): AnimatedPropRefs {
    return this.anim;
  }

  /**
   * Volumetric frosted spruce tree constructed from bark trunk
   * + radiating layers of intersecting alpha-cutout branch cards.
   */
  public createSpruceTree(scale = 1, seed = 1): THREE.Group {
    const g = new THREE.Group();
    const height = 9.2;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.42, height, 8),
      this.matTimberDark
    );
    trunk.position.y = height * 0.5;
    trunk.castShadow = true;
    g.add(trunk);

    // 7 layered branch whorls using real alpha-tested spruce needle cards
    const cardGeo = new THREE.PlaneGeometry(2.8, 3.3, 1, 2);
    // Slight natural downward arch/droop along each bough card
    cardGeo.translate(0, -1.65, 0);
    const cp = cardGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      const y = cp.getY(i);
      const t = Math.abs(y) / 3.3;
      cp.setZ(i, -t * t * 0.65);
    }
    cardGeo.computeVertexNormals();

    const tiers = 7;
    for (let tIdx = 0; tIdx < tiers; tIdx++) {
      const t = tIdx / (tiers - 1);
      const y = 2.0 + t * 6.8;
      const cardsInRing = tIdx < 2 ? 6 : tIdx < 5 ? 5 : 4;
      const cardScale = 1.24 * (1 - t * 0.62);

      for (let k = 0; k < cardsInRing; k++) {
        const yaw = (k / cardsInRing) * Math.PI * 2 + tIdx * 0.68 + (seed % 7) * 0.31;
        const card = new THREE.Mesh(cardGeo, this.matSpruceCard);
        card.position.set(0, y, 0);
        card.rotation.order = 'YXZ';
        card.rotation.y = yaw;
        // Tilt outward downward like heavy snow-laden alpine spruce branches
        card.rotation.x = 1.05 - t * 0.24;
        card.scale.set(cardScale, cardScale * 1.06, cardScale);
        card.castShadow = tIdx < 4;
        card.receiveShadow = true;
        g.add(card);
      }
    }

    // Leader crown tip
    const topCard = new THREE.Mesh(cardGeo, this.matSpruceCard);
    topCard.position.set(0, 9.6, 0);
    topCard.rotation.x = 0.2;
    topCard.scale.set(0.36, 0.5, 0.36);
    g.add(topCard);

    g.scale.setScalar(scale);
    return g;
  }

  /**
   * Builds an entire frosted alpine spruce forest in only 2 GPU draw calls
   * (1 InstancedMesh for trunks + 1 InstancedMesh for all alpha-cutout branch cards).
   */
  public buildInstancedSpruceForest(
    placements: { matrix: THREE.Matrix4; seed: number }[]
  ): THREE.Group {
    const group = new THREE.Group();
    if (placements.length === 0) return group;

    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.42, 9.2, 7);
    trunkGeo.translate(0, 4.6, 0);
    const trunkInst = new THREE.InstancedMesh(trunkGeo, this.matTimberDark, placements.length);
    trunkInst.castShadow = true;
    trunkInst.receiveShadow = true;

    const cardGeo = new THREE.PlaneGeometry(2.9, 3.35, 1, 2);
    cardGeo.translate(0, -1.675, 0);
    const cp = cardGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      const y = cp.getY(i);
      const t = Math.abs(y) / 3.35;
      cp.setZ(i, -t * t * 0.65);
    }
    cardGeo.computeVertexNormals();

    const tierDefs = [
      { y: 2.2, count: 5, s: 1.28, rx: 1.08 },
      { y: 3.7, count: 5, s: 1.12, rx: 1.02 },
      { y: 5.2, count: 4, s: 0.94, rx: 0.96 },
      { y: 6.7, count: 4, s: 0.72, rx: 0.90 },
      { y: 8.1, count: 3, s: 0.50, rx: 0.80 }
    ];
    const cardsPerTree = tierDefs.reduce((a, b) => a + b.count, 0) + 1;
    const cardInst = new THREE.InstancedMesh(
      cardGeo,
      this.matSpruceCard,
      placements.length * cardsPerTree
    );
    cardInst.castShadow = true;
    cardInst.receiveShadow = true;

    const localMat = new THREE.Matrix4();
    const finalMat = new THREE.Matrix4();
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    const quat = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();

    let cardIdx = 0;
    placements.forEach((p, tIdx) => {
      trunkInst.setMatrixAt(tIdx, p.matrix);
      for (let ti = 0; ti < tierDefs.length; ti++) {
        const td = tierDefs[ti];
        for (let k = 0; k < td.count; k++) {
          const yaw = (k / td.count) * Math.PI * 2 + ti * 0.72 + (p.seed % 7) * 0.31;
          euler.set(td.rx, yaw, 0);
          quat.setFromEuler(euler);
          pos.set(0, td.y, 0);
          scl.set(td.s, td.s * 1.05, td.s);
          localMat.compose(pos, quat, scl);
          finalMat.multiplyMatrices(p.matrix, localMat);
          cardInst.setMatrixAt(cardIdx++, finalMat);
        }
      }
      euler.set(0.22, p.seed * 0.5, 0);
      quat.setFromEuler(euler);
      pos.set(0, 9.65, 0);
      scl.set(0.36, 0.52, 0.36);
      localMat.compose(pos, quat, scl);
      finalMat.multiplyMatrices(p.matrix, localMat);
      cardInst.setMatrixAt(cardIdx++, finalMat);
    });

    trunkInst.instanceMatrix.needsUpdate = true;
    cardInst.instanceMatrix.needsUpdate = true;
    group.add(trunkInst, cardInst);
    return group;
  }

  public createHayBale(scale = 1): THREE.Group {
    const g = new THREE.Group();
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 1.68, 22),
      [this.matHaySide, this.matHayEnd, this.matHayEnd]
    );
    cyl.rotation.z = Math.PI / 2;
    cyl.position.y = 0.92;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    g.add(cyl);

    [-0.48, 0.48].forEach((ox) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.04, 8, 22), this.matTwine);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(ox, 0.92, 0);
      g.add(strap);
    });

    const snowCap = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.88, 0.14, 14), this.matRoofSnow);
    snowCap.scale.set(1.06, 1, 0.84);
    snowCap.position.set(0, 1.84, 0);
    g.add(snowCap);

    g.scale.setScalar(scale);
    return g;
  }

  public createPumpkin(scale = 1): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.76, 24, 18), this.matPumpkin);
    body.scale.set(1.14, 0.76, 1.08);
    body.position.y = 0.55;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 0.42, 8), this.matStem);
    stem.position.set(0.04, 1.12, 0);
    stem.rotation.z = -0.28;
    stem.castShadow = true;
    g.add(stem);

    const snow = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), this.matRoofSnow);
    snow.scale.set(1.3, 0.24, 1.05);
    snow.position.set(-0.2, 1.04, 0.08);
    g.add(snow);

    g.scale.setScalar(scale);
    return g;
  }

  public createRock(scale = 1): THREE.Group {
    const g = new THREE.Group();
    const geo = new THREE.DodecahedronGeometry(0.96, 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 0.84 + (Math.sin(vx * 4.2 + vy * 3.1) * 0.5 + Math.cos(vz * 3.8 - vx * 2.5) * 0.5) * 0.22;
      pos.setXYZ(i, vx * n * 1.22, vy * n * 0.82, vz * n);
    }
    geo.computeVertexNormals();
    const rock = new THREE.Mesh(geo, this.matRock);
    rock.position.y = 0.54;
    rock.castShadow = true;
    rock.receiveShadow = true;
    g.add(rock);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 8), this.matRoofSnow);
    cap.scale.set(1.26, 0.22, 0.98);
    cap.position.set(0.06, 1.04, 0.04);
    g.add(cap);
    g.scale.setScalar(scale);
    return g;
  }

  public createWoodWall(width = 3.6): THREE.Group {
    const g = new THREE.Group();
    const postGeo = new THREE.BoxGeometry(0.24, 1.4, 0.24);
    const posts = Math.max(2, Math.round(width / 2.2) + 1);
    for (let i = 0; i < posts; i++) {
      const p = new THREE.Mesh(postGeo, this.matTimberDark);
      p.position.set(-width / 2 + (i / (posts - 1)) * width, 0.7, 0);
      p.castShadow = true;
      p.receiveShadow = true;
      g.add(p);
    }
    [0.48, 1.04].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, 0.18, 0.13), this.matTimber);
      rail.position.y = ry;
      rail.castShadow = true;
      rail.receiveShadow = true;
      g.add(rail);
    });
    const snowCap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.1, 0.19), this.matRoofSnow);
    snowCap.position.y = 1.18;
    g.add(snowCap);
    return g;
  }

  public createBoostRamp(width = 3.6, length = 8.4, height = 2.05): THREE.Group {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(length, 0);
    shape.lineTo(length, height);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-width / 2, 0, length / 2);
    const side = new THREE.Mesh(geo, this.matRampSide);
    side.castShadow = true;
    side.receiveShadow = true;
    g.add(side);

    const slopeLen = Math.hypot(length, height);
    const angle = Math.atan2(height, length);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.14, slopeLen + 0.06), this.matRampTop);
    deck.position.set(0, height * 0.5 + 0.035, 0);
    deck.rotation.x = -Math.PI / 2 + angle;
    deck.receiveShadow = true;
    g.add(deck);

    // Side steel guide rails + glowing amber HDR LED strips
    const railGeo = new THREE.BoxGeometry(0.18, 0.24, slopeLen);
    const beaconGeo = new THREE.BoxGeometry(0.08, 0.08, slopeLen - 0.4);
    [-width / 2 + 0.08, width / 2 - 0.08].forEach((rx) => {
      const rail = new THREE.Mesh(railGeo, this.matRampSide);
      rail.position.set(rx, height * 0.5 + 0.1, 0);
      rail.rotation.x = angle;
      g.add(rail);

      const beacon = new THREE.Mesh(beaconGeo, this.matBeacon);
      beacon.position.set(rx, height * 0.5 + 0.24, 0);
      beacon.rotation.x = angle;
      g.add(beacon);
    });

    return g;
  }

  public createSilo(scale = 1): THREE.Group {
    const g = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 14.5, 22), this.matSilo);
    cyl.position.y = 7.25;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    g.add(cyl);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.42, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      this.matSilo
    );
    dome.position.y = 14.5;
    dome.castShadow = true;
    g.add(dome);

    const snow = new THREE.Mesh(
      new THREE.SphereGeometry(2.46, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.36),
      this.matRoofSnow
    );
    snow.position.y = 14.62;
    g.add(snow);

    g.scale.setScalar(scale);
    return g;
  }

  public createBlueBarnDecorative(scale = 1): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(9.8, 6.4, 12.6), this.matBarn);
    body.position.y = 3.2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const slopeL = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 13.4), this.matRoof);
    slopeL.position.set(-2.65, 7.8, 0);
    slopeL.rotation.z = 0.5;
    slopeL.castShadow = true;
    g.add(slopeL);
    const slopeR = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 13.4), this.matRoof);
    slopeR.position.set(2.65, 7.8, 0);
    slopeR.rotation.z = -0.5;
    slopeR.castShadow = true;
    g.add(slopeR);

    const snowL = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.28, 13.2), this.matRoofSnow);
    snowL.position.set(-2.6, 8.1, 0);
    snowL.rotation.z = 0.5;
    g.add(snowL);
    const snowR = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.28, 13.2), this.matRoofSnow);
    snowR.position.set(2.6, 8.1, 0);
    snowR.rotation.z = -0.5;
    g.add(snowR);

    // Classic white X-braced door frame
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.8, 0.22), this.matBarn);
    door.position.set(0, 1.9, 6.32);
    g.add(door);
    const trimTop = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 0.28), this.matTrim);
    trimTop.position.set(0, 3.85, 6.35);
    g.add(trimTop);
    [0.78, -0.78].forEach((ang) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.9, 0.3), this.matTrim);
      bar.position.set(0, 1.9, 6.36);
      bar.rotation.z = ang;
      g.add(bar);
    });

    const cup = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 2.1), this.matBarn);
    cup.position.y = 10.1;
    g.add(cup);
    const cupRoof = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.3, 4), this.matRoof);
    cupRoof.rotation.y = Math.PI / 4;
    cupRoof.position.y = 11.55;
    g.add(cupRoof);

    g.scale.setScalar(scale);
    return g;
  }

  public createPassThroughBarn(): THREE.Group {
    const g = new THREE.Group();
    const length = 17.5;
    const wallThick = 1.65;
    const openHalf = 4.25;
    const wallHeight = 7.5;

    [-openHalf - wallThick / 2, openHalf + wallThick / 2].forEach((wx) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallHeight, length), this.matBarn);
      w.position.set(wx, wallHeight / 2, 0);
      w.castShadow = true;
      w.receiveShadow = true;
      g.add(w);
      [-length / 2, length / 2].forEach((wz) => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(wallThick + 0.16, wallHeight + 0.1, 0.38), this.matTrim);
        trim.position.set(wx, wallHeight / 2, wz);
        g.add(trim);
      });
    });

    // Exposed timber rafters & warm tungsten hanging lanterns inside tunnel
    const lanternMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.0, 1.0) });
    for (const rz of [-5.2, 0, 5.2]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(openHalf * 2 + 0.2, 0.44, 0.46), this.matTimberDark);
      beam.position.set(0, wallHeight - 0.35, rz);
      g.add(beam);

      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 6), this.matTimberDark);
      cord.position.set(0, wallHeight - 0.72, rz);
      g.add(cord);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), lanternMat);
      bulb.position.set(0, wallHeight - 1.12, rz);
      g.add(bulb);
    }

    const innerLight = new THREE.PointLight('#ffbd66', 22, 28, 1.5);
    innerLight.position.set(0, wallHeight - 1.4, 0);
    g.add(innerLight);

    const header = new THREE.Mesh(new THREE.BoxGeometry((openHalf + wallThick) * 2 + 0.2, 2.35, length + 0.4), this.matBarn);
    header.position.y = wallHeight + 1.05;
    header.castShadow = true;
    g.add(header);

    const roofL = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.55, length + 1.8), this.matRoof);
    roofL.position.set(-3.1, wallHeight + 3.25, 0);
    roofL.rotation.z = 0.44;
    roofL.castShadow = true;
    g.add(roofL);
    const roofR = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.55, length + 1.8), this.matRoof);
    roofR.position.set(3.1, wallHeight + 3.25, 0);
    roofR.rotation.z = -0.44;
    roofR.castShadow = true;
    g.add(roofR);

    const snowL = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.28, length + 1.6), this.matRoofSnow);
    snowL.position.set(-3.05, wallHeight + 3.6, 0);
    snowL.rotation.z = 0.44;
    g.add(snowL);
    const snowR = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.28, length + 1.6), this.matRoofSnow);
    snowR.position.set(3.05, wallHeight + 3.6, 0);
    snowR.rotation.z = -0.44;
    g.add(snowR);

    const loftGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.55, 0.65) });
    [-length / 2 - 0.22, length / 2 + 0.22].forEach((fz) => {
      const wf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.55, 0.18), this.matTrim);
      wf.position.set(0, wallHeight + 1.15, fz);
      g.add(wf);
      const wg = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.12, 0.22), loftGlowMat);
      wg.position.set(0, wallHeight + 1.15, fz);
      g.add(wg);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(openHalf * 2 + 0.6, 0.34, 0.28), this.matTrim);
      cross.position.set(0, wallHeight - 0.05, fz);
      g.add(cross);
    });

    const cupola = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 2.4), this.matBarn);
    cupola.position.y = wallHeight + 5.1;
    g.add(cupola);
    const cupRoof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.5, 4), this.matRoof);
    cupRoof.rotation.y = Math.PI / 4;
    cupRoof.position.y = wallHeight + 6.7;
    g.add(cupRoof);

    return g;
  }

  public createWindmill(): THREE.Group {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 4.0, 16.5, 14), this.matTrim);
    base.position.y = 8.25;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.86, 3.08, 1.4, 14), this.matBarn);
    band.position.y = 8.6;
    g.add(band);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.95, 3.5, 14), this.matRoof);
    cap.position.y = 18.0;
    cap.castShadow = true;
    g.add(cap);

    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.7, 14), this.matRoofSnow);
    snowCap.position.y = 19.0;
    g.add(snowCap);

    const hubGroup = new THREE.Group();
    hubGroup.position.set(0, 15.6, 2.6);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.1, 14), this.matTimberDark);
    hub.rotation.x = Math.PI / 2;
    hubGroup.add(hub);

    const sailMat = new THREE.MeshStandardMaterial({ color: '#ede4d2', roughness: 0.88, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 9.6, 0.24), this.matTimberDark);
      spar.position.y = 4.8;
      arm.add(spar);
      const sail = new THREE.Mesh(new THREE.BoxGeometry(1.9, 7.4, 0.08), sailMat);
      sail.position.set(0.96, 5.4, 0.1);
      sail.castShadow = true;
      arm.add(sail);
      hubGroup.add(arm);
    }
    g.add(hubGroup);
    this.anim.windmillBlades = hubGroup;
    return g;
  }

  public createTractor(): THREE.Group {
    const g = new THREE.Group();
    const matRed = new THREE.MeshPhysicalMaterial({
      color: '#ae1d1d',
      roughness: 0.28,
      metalness: 0.35,
      clearcoat: 0.85,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.5
    });
    const matTire = new THREE.MeshStandardMaterial({ color: '#17191d', roughness: 0.94, metalness: 0.04 });
    const matMetal = new THREE.MeshStandardMaterial({ color: '#7a828c', roughness: 0.35, metalness: 0.82, envMapIntensity: 1.4 });
    const matRim = new THREE.MeshStandardMaterial({ color: '#d9a41a', roughness: 0.35, metalness: 0.55 });
    const matGlass = new THREE.MeshPhysicalMaterial({
      color: '#9fd0e6',
      roughness: 0.08,
      metalness: 0.12,
      transparent: true,
      opacity: 0.68,
      clearcoat: 1.0,
      envMapIntensity: 1.8
    });

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.15, 2.95), matRed);
    hood.position.set(0, 1.15, -0.55);
    hood.castShadow = true;
    g.add(hood);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.85, 0.12), matMetal);
    grille.position.set(0, 1.12, -2.03);
    g.add(grille);

    const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.35, 1.6) });
    [-0.56, 0.56].forEach((lx) => {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 14), lampMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(lx, 1.38, -2.08);
      g.add(lamp);
    });

    // Rear amber tail lights (blooming softly as you approach!)
    const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.5, 0.25) });
    [-0.78, 0.78].forEach((tx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.1), tailMat);
      tl.position.set(tx, 1.85, 1.86);
      g.add(tl);
    });

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.98, 1.5, 1.88), matRed);
    cab.position.set(0, 2.12, 0.9);
    cab.castShadow = true;
    g.add(cab);
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.86, 1.44), matGlass);
    cabGlass.position.set(0, 2.18, 0.86);
    g.add(cabGlass);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 2.12), this.matRoofSnow);
    cabRoof.position.set(0, 2.94, 0.9);
    g.add(cabRoof);

    // Exhaust stack
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 1.38, 12), matMetal);
    pipe.position.set(0.56, 2.3, -1.26);
    g.add(pipe);

    // Large lugged rear tires
    const makeWheel = (outerR: number, width: number, rimR: number, lugCount: number) => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(outerR, outerR, width, 24), matTire);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wg.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, width + 0.04, 18), matRim);
      rim.rotation.z = Math.PI / 2;
      wg.add(rim);
      const lugGeo = new THREE.BoxGeometry(width + 0.03, 0.14, 0.16);
      for (let i = 0; i < lugCount; i++) {
        const a = (i / lugCount) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, matTire);
        lug.position.set(0, Math.sin(a) * (outerR + 0.02), Math.cos(a) * (outerR + 0.02));
        lug.rotation.x = -a;
        wg.add(lug);
      }
      return wg;
    };

    [-1.12, 1.12].forEach((wx) => {
      const w = makeWheel(0.95, 0.58, 0.46, 12);
      w.position.set(wx, 0.95, 0.85);
      g.add(w);
    });
    [-0.96, 0.96].forEach((wx) => {
      const w = makeWheel(0.55, 0.42, 0.26, 9);
      w.position.set(wx, 0.55, -1.45);
      g.add(w);
    });
    return g;
  }

  public createArch(
    useFinishBanner: boolean,
    colorHex: string,
    height = 6.4,
    width = 12.6,
    isCheckpoint = false
  ): { group: THREE.Group; bannerMat: THREE.MeshStandardMaterial; flagMat: THREE.MeshStandardMaterial } {
    const g = new THREE.Group();
    const postMat = isCheckpoint
      ? this.matTimberDark
      : new THREE.MeshStandardMaterial({ color: '#d5dce4', roughness: 0.35, metalness: 0.72, envMapIntensity: 1.4 });

    [-width / 2, width / 2].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.31, height, 14), postMat);
      post.position.set(px, height / 2, 0);
      post.castShadow = true;
      g.add(post);
    });

    const bannerMat = useFinishBanner
      ? this.matFinishBanner
      : new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.22,
          roughness: 0.55,
          side: THREE.DoubleSide
        });

    const banner = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 1.32, 0.2), bannerMat);
    banner.position.y = height - 0.65;
    banner.castShadow = true;
    g.add(banner);

    // Cloth-animated waving pennants
    const flagMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.14,
      roughness: 0.65,
      side: THREE.DoubleSide
    });
    [-width / 2, width / 2].forEach((px, idx) => {
      const fg = new THREE.PlaneGeometry(2.1, 1.0, 8, 2);
      const mesh = new THREE.Mesh(fg, flagMat);
      mesh.position.set(px + (idx === 0 ? 1.05 : -1.05), height + 0.45, 0);
      const pos = fg.attributes.position as THREE.BufferAttribute;
      const baseZ = new Float32Array(pos.count);
      for (let i = 0; i < pos.count; i++) baseZ[i] = pos.getZ(i);
      this.anim.clothFlags.push({ mesh, baseZ });
      g.add(mesh);
    });

    return { group: g, bannerMat, flagMat };
  }

  /**
   * Tall slender alpine road snow-marker pole with bright orange reflective collar
   * (gives unmistakable real-world speed & depth cues along curves!).
   */
  public createGuidePost(): THREE.Group {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 2.15, 8),
      new THREE.MeshStandardMaterial({ color: '#e6ecf2', roughness: 0.48, metalness: 0.15 })
    );
    pole.position.y = 1.075;
    pole.castShadow = true;
    g.add(pole);

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.062, 0.42, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.52, 0.08) })
    );
    band.position.y = 1.72;
    g.add(band);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 8, 6),
      new THREE.MeshStandardMaterial({ color: '#222830', roughness: 0.7 })
    );
    cap.position.y = 2.16;
    g.add(cap);
    return g;
  }

  public updateAnimations(time: number, dt: number): void {
    this.tex.rampAlbedo.offset.y -= dt * 1.1;
    this.tex.rampNormal.offset.y -= dt * 1.1;
    if (this.anim.windmillBlades) this.anim.windmillBlades.rotation.z -= dt * 0.85;

    for (let i = 0; i < this.anim.clothFlags.length; i++) {
      this.anim.clothFlags[i].mesh.rotation.y = Math.sin(time * 4.5 + i * 1.1) * 0.18;
    }
  }
}
