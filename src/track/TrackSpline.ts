import * as THREE from 'three';

export interface TrackFrame {
  pos: THREE.Vector3;
  fwd: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
  bank: number;
}

export class TrackSpline {
  public readonly totalLength: number;
  private readonly lutCount = 1200;
  private readonly lutPos: THREE.Vector3[] = [];
  private readonly lutFwd: THREE.Vector3[] = [];
  private readonly lutRight: THREE.Vector3[] = [];
  private readonly lutUp: THREE.Vector3[] = [];
  private readonly lutBank: number[] = [];

  constructor(controlPoints: THREE.Vector3[], totalLength: number) {
    this.totalLength = totalLength;
    const curve = new THREE.CatmullRomCurve3(controlPoints, false, 'catmullrom', 0.45);
    const worldUp = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= this.lutCount; i++) {
      const u = Math.min(1, Math.max(0, i / this.lutCount));
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u).normalize();
      const r = new THREE.Vector3().crossVectors(t, worldUp).normalize();
      const up = new THREE.Vector3().crossVectors(r, t).normalize();
      this.lutPos.push(p);
      this.lutFwd.push(t);
      this.lutRight.push(r);
      this.lutUp.push(up);
      this.lutBank.push(0);
    }

    // Compute smooth curvature banking angle along horizontal bends
    const rawBank: number[] = new Array(this.lutCount + 1).fill(0);
    for (let i = 2; i < this.lutCount - 2; i++) {
      const f0 = this.lutFwd[i - 2];
      const f1 = this.lutFwd[i + 2];
      const turn = f0.x * f1.z - f0.z * f1.x;
      rawBank[i] = Math.max(-0.14, Math.min(0.14, turn * 2.2));
    }
    for (let i = 0; i <= this.lutCount; i++) {
      let sum = 0;
      let count = 0;
      for (let k = -8; k <= 8; k++) {
        const j = Math.max(0, Math.min(this.lutCount, i + k));
        sum += rawBank[j];
        count++;
      }
      this.lutBank[i] = sum / count;
    }
  }

  public getFrame(s: number): TrackFrame {
    const clamped = Math.max(0, Math.min(this.totalLength, s));
    const f = (clamped / this.totalLength) * this.lutCount;
    const i0 = Math.floor(f);
    const i1 = Math.min(this.lutCount, i0 + 1);
    const a = f - i0;
    return {
      pos: new THREE.Vector3().lerpVectors(this.lutPos[i0], this.lutPos[i1], a),
      fwd: new THREE.Vector3().lerpVectors(this.lutFwd[i0], this.lutFwd[i1], a).normalize(),
      right: new THREE.Vector3().lerpVectors(this.lutRight[i0], this.lutRight[i1], a).normalize(),
      up: new THREE.Vector3().lerpVectors(this.lutUp[i0], this.lutUp[i1], a).normalize(),
      bank: THREE.MathUtils.lerp(this.lutBank[i0], this.lutBank[i1], a)
    };
  }

  public place(obj: THREE.Object3D, s: number, x = 0, y = 0): TrackFrame {
    const f = this.getFrame(s);
    obj.position.copy(f.pos).addScaledVector(f.right, x).addScaledVector(f.up, y);
    const m = new THREE.Matrix4().makeBasis(f.right, f.up, f.fwd.clone().negate());
    obj.quaternion.setFromRotationMatrix(m);
    return f;
  }
}
