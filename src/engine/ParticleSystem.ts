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

  private readonly snowUniforms: {
    uTime: { value: number };
    uSpeed: { value: number };
    uColor: { value: THREE.Color };
    uSize: { value: number };
  };
  public readonly snowfall: THREE.Points;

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
      size: 0.48,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      sizeAttenuation: true
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;

    // 100% GPU-animated atmosphere (snowfall / monsoon rain / glowing canyon mist!)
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

    this.snowUniforms = {
      uTime: { value: 0 },
      uSpeed: { value: 1.0 },
      uColor: { value: new THREE.Color('#f2f7ff') },
      uSize: { value: 1.0 }
    };
    const snowMat = new THREE.ShaderMaterial({
      uniforms: this.snowUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uSpeed;
        uniform float uSize;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float fallSpeed = (2.1 + mod(aSeed, 1.8)) * uSpeed;
          p.y = mod(p.y - uTime * fallSpeed + 26.0, 26.0) - 4.0;
          p.x += sin(uTime * 0.8 + aSeed) * (uSpeed > 2.5 ? 0.25 : 1.1);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp((95.0 * uSize) / max(2.0, -mv.z), 1.5, 8.5);
          vAlpha = smoothstep(46.0, 6.0, -mv.z) * 0.78;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uSpeed;
        varying float vAlpha;
        void main() {
          vec2 d = gl_PointCoord - 0.5;
          if (uSpeed > 2.5) {
            // Crisp vertical monsoon rain streak!
            float streak = smoothstep(0.14, 0.02, abs(d.x)) * smoothstep(0.5, 0.15, abs(d.y));
            if (streak < 0.02) discard;
            gl_FragColor = vec4(uColor, streak * vAlpha * 0.75);
          } else {
            float r = dot(d, d);
            if (r > 0.25) discard;
            float soft = pow(1.0 - r * 4.0, 1.5);
            gl_FragColor = vec4(uColor, soft * vAlpha);
          }
        }
      `
    });
    this.snowfall = new THREE.Points(snowGeo, snowMat);
    this.snowfall.frustumCulled = false;
  }

  public setAtmosphereMode(mode: 'none' | 'snow' | 'rain' | 'spores'): void {
    this.snowfall.visible = mode !== 'none';
    if (mode === 'rain') {
      this.snowUniforms.uSpeed.value = 6.8;
      this.snowUniforms.uColor.value.set('#9ec6f2');
      this.snowUniforms.uSize.value = 1.9;
    } else if (mode === 'spores') {
      this.snowUniforms.uSpeed.value = 0.45;
      this.snowUniforms.uColor.value.set('#66ffb2');
      this.snowUniforms.uSize.value = 1.55;
    } else {
      this.snowUniforms.uSpeed.value = 1.0;
      this.snowUniforms.uColor.value.set('#f2f7ff');
      this.snowUniforms.uSize.value = 1.0;
    }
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

    // GPU-only snowfall update
    this.snowfall.position.copy(centerPos).addScaledVector(forwardDir, 12);
    this.snowUniforms.uTime.value = elapsed;
  }
}
