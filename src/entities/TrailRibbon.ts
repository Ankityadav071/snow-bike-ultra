import * as THREE from 'three';
import type { TrackFrame } from '../track/TrackSpline';

interface TireSample {
  left: THREE.Vector3;
  right: THREE.Vector3;
}

/**
 * Lightweight crisp carved tire rut ribbon matching the snow bike's knobby rear tire.
 * Updates a tight ring buffer to avoid frame stutter on mobile GPUs.
 */
export type WakeStyle = 'snow' | 'wet' | 'dry';

export class TrailRibbon {
  public readonly mesh: THREE.Mesh;
  private readonly mat: THREE.MeshBasicMaterial;
  private readonly maxPts = 140;
  private readonly history: (TireSample | null)[] = [];
  private readonly posArr: Float32Array;
  private readonly colArr: Float32Array;
  private readonly geo: THREE.BufferGeometry;
  private style: WakeStyle = 'snow';

  constructor() {
    const segs = this.maxPts - 1;
    this.posArr = new Float32Array(segs * 6 * 3);
    this.colArr = new Float32Array(segs * 6 * 3);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.posArr, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.colArr, 3));

    this.mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
  }

  public setStyle(style: WakeStyle): void {
    if (this.style === style) return;
    this.style = style;
    this.mat.opacity = style === 'wet' ? 0.68 : style === 'snow' ? 0.56 : 0.28;
  }

  public reset(): void {
    this.history.length = 0;
    this.posArr.fill(0);
    this.geo.attributes.position.needsUpdate = true;
  }

  public push(frame: TrackFrame, x: number, y: number, isGap = false): void {
    if (isGap || y > 0.25) {
      if (this.history.length === 0 || this.history[this.history.length - 1] !== null) {
        this.history.push(null);
      }
    } else {
      const halfW = this.style === 'wet' ? 0.34 : 0.25;
      this.history.push({
        left: frame.pos.clone().addScaledVector(frame.right, x - halfW).addScaledVector(frame.up, 0.048),
        right: frame.pos.clone().addScaledVector(frame.right, x + halfW).addScaledVector(frame.up, 0.048)
      });
    }
    if (this.history.length > this.maxPts) this.history.shift();

    let ptr = 0;
    const len = this.history.length;
    for (let i = 0; i < this.maxPts - 1; i++) {
      const a = this.history[i];
      const b = this.history[i + 1];
      if (!a || !b || i >= len - 1) {
        for (let k = 0; k < 18; k++) this.posArr[ptr + k] = 0;
        ptr += 18;
        continue;
      }
      const age = i / Math.max(1, len);
      let r = 0.72, g = 0.85, bl = 0.98;
      if (this.style === 'wet') {
        r = 0.48 + age * 0.48;
        g = 0.78 + age * 0.22;
        bl = 0.96 + age * 0.04;
      } else if (this.style === 'snow') {
        r = 0.34 + (1 - age) * 0.44;
        g = 0.50 + (1 - age) * 0.36;
        bl = 0.68 + (1 - age) * 0.22;
      } else {
        r = 0.14 + age * 0.08;
        g = 0.15 + age * 0.08;
        bl = 0.18 + age * 0.1;
      }
      this.posArr[ptr + 0] = a.left.x;  this.posArr[ptr + 1] = a.left.y;  this.posArr[ptr + 2] = a.left.z;
      this.posArr[ptr + 3] = a.right.x; this.posArr[ptr + 4] = a.right.y; this.posArr[ptr + 5] = a.right.z;
      this.posArr[ptr + 6] = b.left.x;  this.posArr[ptr + 7] = b.left.y;  this.posArr[ptr + 8] = b.left.z;
      this.posArr[ptr + 9] = a.right.x; this.posArr[ptr + 10] = a.right.y; this.posArr[ptr + 11] = a.right.z;
      this.posArr[ptr + 12] = b.right.x; this.posArr[ptr + 13] = b.right.y; this.posArr[ptr + 14] = b.right.z;
      this.posArr[ptr + 15] = b.left.x; this.posArr[ptr + 16] = b.left.y; this.posArr[ptr + 17] = b.left.z;
      for (let v = 0; v < 6; v++) {
        this.colArr[ptr + v * 3 + 0] = r;
        this.colArr[ptr + v * 3 + 1] = g;
        this.colArr[ptr + v * 3 + 2] = bl;
      }
      ptr += 18;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}
