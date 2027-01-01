import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  g: number;
  b: number;
}

export class ParticleSystem {
  private readonly max: number;
  private readonly slots: ParticleSlot[];
  private cursor = 0;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly colAttr: THREE.BufferAttribute;
  public readonly points: THREE.Points;

  private readonly snowUniforms: { uTime: { value: number } };
  public readonly snowfall: THREE.Points;
  private readonly rainUniforms: { uTime: { value: number } };
  public readonly rainfall: THREE.LineSegments;

  constructor(puffTex: THREE.Texture, maxParticles = 320, snowCount = 380) {
    this.max = maxParticles;
    this.slots = Array.from({ length: maxParticles }, () => ({
      active: false, life: 0, maxLife: 1, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1
    }));

    const geo = new THREE.BufferGeometry();
    const initPos = new Float32Array(maxParticles * 3);
    for (let i = 0; i < maxParticles; i++) initPos[i * 3 + 1] = -999;
    this.posAttr = new THREE.BufferAttribute(initPos, 3);
    this.colAttr = new THREE.BufferAttribute(new Float32Array(maxParticles * 3), 3);
    geo.setAttribute('position', this.posAttr);
    geo.setAttribute('color', this.colAttr);

    const mat = new THREE.PointsMaterial({
      map: puffTex,
      size: 0.46,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      sizeAttenuation: true
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;

    // 100% GPU-animated snowfall (zero CPU vertex loop / zero frame jitter!)
    const snowPos = new Float32Array(snowCount * 3);
    const snowSeed = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 48;
      snowPos[i * 3 + 1] = Math.random() * 26;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 56;
      snowSeed[i] = Math.random() * 100;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    snowGeo.setAttribute('aSeed', new THREE.BufferAttribute(snowSeed, 1));

    this.snowUniforms = { uTime: { value: 0 } };
    const snowMat = new THREE.ShaderMaterial({
      uniforms: this.snowUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float fallSpeed = 2.1 + mod(aSeed, 1.8);
          p.y = mod(p.y - uTime * fallSpeed + 26.0, 26.0) - 4.0;
          p.x += sin(uTime * 0.8 + aSeed) * 1.1;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(95.0 / max(2.0, -mv.z), 1.5, 5.5);
          vAlpha = smoothstep(46.0, 6.0, -mv.z) * 0.72;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          vec2 d = gl_PointCoord - 0.5;
          float r = dot(d, d);
          if (r > 0.25) discard;
          float soft = pow(1.0 - r * 4.0, 1.5);
          gl_FragColor = vec4(0.95, 0.97, 1.0, soft * vAlpha);
        }
      `
    });
    this.snowfall = new THREE.Points(snowGeo, snowMat);
    this.snowfall.frustumCulled = false;

    // 100% GPU-animated heavy Monsoon Rain streaks for Western Ghats!
    const rainCount = 340;
    const rainPos = new Float32Array(rainCount * 2 * 3);
    const rainSeed = new Float32Array(rainCount * 2);
    const rainTip = new Float32Array(rainCount * 2);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 34;
      const ry = Math.random() * 22;
      const rz = (Math.random() - 0.5) * 44;
      const sd = Math.random() * 100;
      rainPos[i * 6] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz;
      rainPos[i * 6 + 3] = rx; rainPos[i * 6 + 4] = ry; rainPos[i * 6 + 5] = rz;
      rainSeed[i * 2] = sd; rainSeed[i * 2 + 1] = sd;
      rainTip[i * 2] = 0; rainTip[i * 2 + 1] = 1;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    rainGeo.setAttribute('aSeed', new THREE.BufferAttribute(rainSeed, 1));
    rainGeo.setAttribute('aTip', new THREE.BufferAttribute(rainTip, 1));
    this.rainUniforms = { uTime: { value: 0 } };
    const rainMat = new THREE.ShaderMaterial({
      uniforms: this.rainUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        attribute float aTip;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float spd = 28.0 + mod(aSeed, 9.0);
          p.y = mod(p.y - uTime * spd + 22.0, 22.0) - 2.0;
          p.y += aTip * 1.45;
          p.x -= aTip * 0.14;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vAlpha = smoothstep(40.0, 4.0, -mv.z) * (0.28 + aTip * 0.24);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          gl_FragColor = vec4(0.76, 0.88, 1.0, vAlpha);
        }
      `
    });
    this.rainfall = new THREE.LineSegments(rainGeo, rainMat);
    this.rainfall.frustumCulled = false;
    this.rainfall.visible = false;
  }

  public spawn(pos: THREE.Vector3, vel: { x: number; y: number; z: number }, colorHex: string, life = 0.55): void {
    const p = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % this.max;
    p.active = true;
    p.life = p.maxLife = life;
    p.x = pos.x; p.y = pos.y; p.z = pos.z;
    p.vx = vel.x; p.vy = vel.y; p.vz = vel.z;
    const c = new THREE.Color(colorHex);
    p.r = c.r; p.g = c.g; p.b = c.b;
  }

  public burst(origin: THREE.Vector3, count: number, colorHex: string, speed = 8, upBias = 4, life = 0.55): void {
    for (let i = 0; i < count; i++) {
      this.spawn(
        origin,
        {
          x: (Math.random() - 0.5) * speed * 2,
          y: Math.random() * speed + upBias,
          z: (Math.random() - 0.5) * speed * 2
        },
        colorHex,
        life * (0.65 + Math.random() * 0.5)
      );
    }
  }

  public update(dt: number, elapsed: number, centerPos: THREE.Vector3, forwardDir: THREE.Vector3): void {
    const pos = this.posAttr.array as Float32Array;
    const col = this.colAttr.array as Float32Array;
    let dirty = false;
    for (let i = 0; i < this.max; i++) {
      const p = this.slots[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        pos[i * 3 + 1] = -999;
        continue;
      }
      p.vy -= 17.5 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const damp = Math.exp(-1.4 * dt);
      p.vx *= damp; p.vz *= damp;

      const fade = p.life / p.maxLife;
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      col[i * 3] = p.r * fade + (1 - fade) * 0.88;
      col[i * 3 + 1] = p.g * fade + (1 - fade) * 0.93;
      col[i * 3 + 2] = p.b * fade + (1 - fade) * 0.98;
    }
    if (dirty) {
      this.posAttr.needsUpdate = true;
      this.colAttr.needsUpdate = true;
    }

    // GPU-only snowfall & monsoon rain updates
    this.snowfall.position.copy(centerPos).addScaledVector(forwardDir, 12);
    this.snowUniforms.uTime.value = elapsed;
    if (this.rainfall.visible) {
      this.rainfall.position.copy(centerPos).addScaledVector(forwardDir, 10);
      this.rainUniforms.uTime.value = elapsed;
    }
  }
}
