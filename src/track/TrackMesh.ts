import * as THREE from 'three';
import type { LevelDefinition } from '../levels/types';
import type { TrackSpline } from './TrackSpline';
import type { PBRTextureSet } from '../engine/Textures';
import { createSnowMaterial } from '../engine/SnowMaterial';
import { createWaterMaterial, type WaterSystem } from '../engine/WaterMaterial';

export interface TrackWorld {
  group: THREE.Group;
  water: WaterSystem | null;
}

export function buildTrackWorld(
  level: LevelDefinition,
  spline: TrackSpline,
  textures: PBRTextureSet,
  sunDir: THREE.Vector3
): TrackWorld {
  const group = new THREE.Group();
  const totalLen = level.trackLength + level.runoutLength;
  const hw = level.trackHalfWidth;

  const trackSnowMat = createSnowMaterial({
    albedo: textures.snowAlbedo,
    normal: textures.snowNormal,
    rough: textures.snowRough,
    sunDir,
    tint: '#f3f7fc',
    normalScale: 0.72,
    sparkleStrength: 1.25
  });

  const bankAlbedo = textures.snowAlbedo.clone();
  bankAlbedo.needsUpdate = true;
  bankAlbedo.repeat.set(4, 58);
  const bankNormal = textures.snowNormal.clone();
  bankNormal.needsUpdate = true;
  bankNormal.repeat.set(4, 58);
  const bankRough = textures.snowRough.clone();
  bankRough.needsUpdate = true;
  bankRough.repeat.set(4, 58);

  const bankSnowMat = createSnowMaterial({
    albedo: bankAlbedo,
    normal: bankNormal,
    rough: bankRough,
    sunDir,
    tint: '#dae5f0',
    normalScale: 0.9,
    sparkleStrength: 0.65
  });

  const segs = 340;
  const trackCols = 5; // subtle sculpted bowl cross-section
  const trackPts: number[] = [];
  const trackUVs: number[] = [];
  const trackIdx: number[] = [];

  const apronProfile = [
    { x: -hw - 84, y: 24.0 },
    { x: -hw - 44, y: 10.5 },
    { x: -hw - 19, y: 4.2 },
    { x: -hw - 6.2, y: 2.35 },
    { x: -hw - 1.35, y: 1.15 },
    { x: -hw - 0.15, y: 0.12 },
    { x: hw + 0.15, y: 0.12 },
    { x: hw + 1.35, y: 1.15 },
    { x: hw + 6.2, y: 2.35 },
    { x: hw + 19, y: 4.2 },
    { x: hw + 44, y: 10.5 },
    { x: hw + 84, y: 24.0 }
  ];
  const apronPts: number[] = [];
  const apronUVs: number[] = [];
  const apronIdx: number[] = [];

  const stream = level.streamRange;

  for (let i = 0; i <= segs; i++) {
    const s = (i / segs) * totalLen;
    const f = spline.getFrame(s);
    const vCoord = i / segs;

    const streamDip =
      stream && s > stream.start && s < stream.end
        ? -Math.sin(((s - stream.start) / (stream.end - stream.start)) * Math.PI) * 0.32
        : 0;

    // Track snow surface with gentle concave sled-run camber
    for (let c = 0; c < trackCols; c++) {
      const u = c / (trackCols - 1);
      const lx = -hw + u * (hw * 2);
      const normX = lx / hw;
      const camber = normX * normX * 0.16;
      const rut = -Math.exp(-Math.pow((Math.abs(normX) - 0.28) / 0.22, 2)) * 0.04;
      const p = f.pos
        .clone()
        .addScaledVector(f.right, lx)
        .addScaledVector(f.up, streamDip + camber + rut);
      trackPts.push(p.x, p.y, p.z);
      trackUVs.push(u, vCoord);
    }
    if (i < segs) {
      for (let c = 0; c < trackCols - 1; c++) {
        const a = i * trackCols + c;
        const b = (i + 1) * trackCols + c;
        trackIdx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }

    // Surrounding snowbanks and rolling alpine pasture slopes
    const hwL = Math.sin(s * 0.025) * 6.2 + Math.cos(s * 0.061) * 1.9;
    const hwR = Math.cos(s * 0.022 + 1.3) * 6.2 + Math.sin(s * 0.056) * 1.9;
    for (let k = 0; k < apronProfile.length; k++) {
      const bp = apronProfile[k];
      const w = k === 0 || k === 11 ? 1.0 : k === 1 || k === 10 ? 0.6 : k === 2 || k === 9 ? 0.26 : 0;
      const extraH = (k < 6 ? hwL : hwR) * w;
      const p = f.pos
        .clone()
        .addScaledVector(f.right, bp.x)
        .addScaledVector(f.up, bp.y + extraH - (k === 5 || k === 6 ? 0.08 : 0));
      apronPts.push(p.x, p.y, p.z);
      apronUVs.push(k / (apronProfile.length - 1), vCoord);
    }
    if (i < segs) {
      const cols = apronProfile.length;
      for (let k = 0; k < cols - 1; k++) {
        if (k === 5) continue;
        const a = i * cols + k;
        const b = (i + 1) * cols + k;
        apronIdx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  const trackGeo = new THREE.BufferGeometry();
  trackGeo.setAttribute('position', new THREE.Float32BufferAttribute(trackPts, 3));
  trackGeo.setAttribute('uv', new THREE.Float32BufferAttribute(trackUVs, 2));
  trackGeo.setIndex(trackIdx);
  trackGeo.computeVertexNormals();
  const trackMesh = new THREE.Mesh(trackGeo, trackSnowMat);
  trackMesh.receiveShadow = true;
  group.add(trackMesh);

  const apronGeo = new THREE.BufferGeometry();
  apronGeo.setAttribute('position', new THREE.Float32BufferAttribute(apronPts, 3));
  apronGeo.setAttribute('uv', new THREE.Float32BufferAttribute(apronUVs, 2));
  apronGeo.setIndex(apronIdx);
  apronGeo.computeVertexNormals();
  const apronMesh = new THREE.Mesh(apronGeo, bankSnowMat);
  apronMesh.receiveShadow = true;
  group.add(apronMesh);

  // Alpine glacial creek crossing with Fresnel water shader
  let water: WaterSystem | null = null;
  if (stream) {
    water = createWaterMaterial(sunDir);
    const wSegs = 28;
    const wPts: number[] = [];
    const wUV: number[] = [];
    const wIdx: number[] = [];
    for (let i = 0; i <= wSegs; i++) {
      const t = i / wSegs;
      const s = stream.start + (stream.end - stream.start) * t;
      const f = spline.getFrame(s);
      const pL = f.pos.clone().addScaledVector(f.right, -hw - 1.9).addScaledVector(f.up, -0.02);
      const pR = f.pos.clone().addScaledVector(f.right, hw + 1.9).addScaledVector(f.up, -0.02);
      wPts.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
      wUV.push(0, t, 1, t);
      if (i < wSegs) {
        const b = i * 2;
        wIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPts, 3));
    wGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wUV, 2));
    wGeo.setIndex(wIdx);
    wGeo.computeVertexNormals();
    const waterMesh = new THREE.Mesh(wGeo, water.material);
    group.add(waterMesh);
  }

  // Dramatic distant snow-capped granite mountain range framing the valley
  const mRockMat = new THREE.MeshStandardMaterial({
    map: textures.rockAlbedo,
    normalMap: textures.rockNormal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    color: '#738294',
    roughness: 0.96,
    metalness: 0.02
  });
  const mSnowMat = createSnowMaterial({
    albedo: textures.snowAlbedo,
    normal: textures.snowNormal,
    rough: textures.snowRough,
    sunDir,
    tint: '#dfe9f5',
    sparkleStrength: 0.25
  });

  const peakCount = 26;
  for (let i = 0; i < peakCount; i++) {
    const ang = (i / peakCount) * Math.PI * 2;
    const hHash = Math.sin(i * 19.31) * 0.5 + 0.5;
    const rHash = Math.cos(i * 11.73) * 0.5 + 0.5;
    const dist = 230 + rHash * 120;
    const h = 88 + hHash * 110;
    const rad = 52 + (Math.sin(i * 7.1) * 0.5 + 0.5) * 48;

    const geo = new THREE.ConeGeometry(rad, h, 9, 4);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let vi = 0; vi < pos.count; vi++) {
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);
      const ridge = 1 + Math.sin(vx * 0.08 + i) * 0.16 + Math.cos(vz * 0.07 - i * 1.4) * 0.14;
      pos.setXYZ(vi, vx * ridge, vy, vz * ridge);
    }
    geo.computeVertexNormals();

    const mGroup = new THREE.Group();
    const body = new THREE.Mesh(geo, mRockMat);
    body.position.y = h * 0.5;
    mGroup.add(body);

    const snowCapGeo = geo.clone();
    snowCapGeo.scale(0.68, 0.58, 0.68);
    const cap = new THREE.Mesh(snowCapGeo, mSnowMat);
    cap.position.y = h * 0.72;
    mGroup.add(cap);

    mGroup.position.set(
      Math.cos(ang) * dist,
      -8 - Math.sin(ang) * 65 + hHash * 12,
      -460 + Math.sin(ang) * dist
    );
    mGroup.rotation.y = i * 0.7;
    group.add(mGroup);
  }

  return { group, water };
}
