import * as THREE from 'three';

export interface SkySystem {
  mesh: THREE.Mesh;
  sunDirection: THREE.Vector3;
  setProgress(progress01: number): void; // 0=Delhi Morning, 0.25=Farm Midday, 0.52=Temple Sunset, 0.76=Mountain Dusk, 0.92=Night Snow
  update(time: number, cameraPos: THREE.Vector3): void;
  bakeEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture;
}

const KEY_STOPS = [
  // t, zenith, mid, horizon, sunWarm, bounce, starAlpha
  { t: 0.00, z: [0.02, 0.20, 0.68], m: [0.12, 0.46, 0.88], h: [0.80, 0.78, 0.70], s: [1.18, 0.86, 0.50], b: [0.26, 0.28, 0.32], st: 0.0 }, // Delhi Golden Morning
  { t: 0.24, z: [0.03, 0.20, 0.62], m: [0.12, 0.46, 0.84], h: [0.68, 0.84, 0.94], s: [1.18, 0.98, 0.72], b: [0.36, 0.48, 0.30], st: 0.0 }, // Punjab Farm Bright Day
  { t: 0.52, z: [0.08, 0.08, 0.30], m: [0.48, 0.20, 0.30], h: [0.98, 0.48, 0.18], s: [1.45, 0.68, 0.28], b: [0.30, 0.22, 0.18], st: 0.14 }, // Sacred Temple Sunset
  { t: 0.70, z: [0.015, 0.03, 0.16], m: [0.05, 0.09, 0.30], h: [0.24, 0.18, 0.38], s: [0.88, 0.66, 0.92], b: [0.10, 0.12, 0.20], st: 0.72 }, // Himalayan Twilight
  { t: 0.83, z: [0.004, 0.010, 0.045], m: [0.012, 0.030, 0.10], h: [0.045, 0.09, 0.19], s: [0.76, 0.88, 1.24], b: [0.06, 0.10, 0.18], st: 1.0 },  // Starlit Snow Night
  { t: 1.00, z: [0.02, 0.08, 0.24], m: [0.10, 0.22, 0.44], h: [0.54, 0.60, 0.78], s: [1.16, 0.94, 0.80], b: [0.34, 0.42, 0.54], st: 0.36 }  // Summit Dawn
];

export function createPhysicalSky(): SkySystem {
  const sunDirection = new THREE.Vector3(0.66, 0.38, -0.64).normalize();

  const uniforms = {
    uSunDir: { value: sunDirection.clone() },
    uTime: { value: 0 },
    uZenith: { value: new THREE.Color(0.03, 0.17, 0.56) },
    uMidSky: { value: new THREE.Color(0.10, 0.38, 0.80) },
    uHorizon: { value: new THREE.Color(0.76, 0.72, 0.62) },
    uSunWarm: { value: new THREE.Color(1.30, 0.90, 0.52) },
    uBounce: { value: new THREE.Color(0.26, 0.28, 0.32) },
    uStars: { value: 0.0 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uSunWarm;
      uniform vec3 uBounce;
      uniform float uStars;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0; float a = 0.52; mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) { v += a * noise(p); p = rot * p * 2.05; a *= 0.48; }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = clamp(dir.y, -1.0, 1.0);
        float up = max(elev, 0.0);

        vec3 sky = mix(uHorizon, uMidSky, pow(up, 0.28));
        sky = mix(sky, uZenith, pow(up, 0.92));

        // Sun / Moon forward glow & crisp disc
        float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunWarm * pow(sunCos, 6.0) * 0.28 * (1.0 - up * 0.45);
        sky += uSunWarm * pow(sunCos, 96.0) * 0.85;
        sky += uSunWarm * 3.0 * smoothstep(0.9985, 0.9996, sunCos);

        // Twinkling night starfield fading in during twilight & snow night!
        if (uStars > 0.01 && elev > 0.05) {
          vec2 sUv = floor((dir.xz / (elev + 0.35)) * 125.0);
          float st = hash(sUv);
          float twinkle = 0.68 + 0.32 * sin(uTime * 3.0 + st * 90.0);
          float starDot = smoothstep(0.992, 0.9985, st) * twinkle * smoothstep(0.05, 0.22, elev);
          sky += vec3(0.94, 0.97, 1.0) * starDot * uStars * 2.15;
        }

        // Animated multi-layer sunlit clouds (bright rims mirror vividly on wet roads & puddles!)
        if (elev > 0.02) {
          vec2 cUv = dir.xz / (elev + 0.14);
          vec2 drift = vec2(uTime * 0.011, -uTime * 0.007);
          float c1 = fbm(cUv * 0.72 + drift);
          float c2 = fbm(cUv * 1.48 - drift * 0.6 + vec2(3.7, 1.9));
          float cloudShape = mix(c1, c2, 0.34);
          float nightFade = 1.0 - uStars * 0.66;
          float cloudDensity = smoothstep(0.45, 0.76, cloudShape) * smoothstep(0.02, 0.17, elev) * 0.78 * nightFade;
          vec3 cloudLit = mix(vec3(1.0, 0.99, 0.96), uSunWarm, 0.42) * (1.0 - uStars * 0.72);
          vec3 cloudShadow = mix(uMidSky, uZenith, 0.48) * 0.78;
          float silverRim = pow(sunCos, 10.0) * smoothstep(0.42, 0.62, cloudShape) * (1.0 - smoothstep(0.62, 0.85, cloudShape)) * 0.9;
          sky = mix(sky, mix(cloudShadow, cloudLit, smoothstep(0.32, 0.72, cloudShape)) + uSunWarm * silverRim * nightFade, cloudDensity);
        }

        if (elev < 0.0) {
          sky = mix(uHorizon * 0.92, uBounce, smoothstep(0.0, -0.35, elev));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 24), material);
  mesh.frustumCulled = false;

  const lerp3 = (out: THREE.Color, a: number[], b: number[], t: number) => {
    out.setRGB(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  };

  function setProgress(p: number): void {
    const clamped = Math.max(0, Math.min(1, p));
    let i = 0;
    while (i < KEY_STOPS.length - 2 && clamped > KEY_STOPS[i + 1].t) i++;
    const a = KEY_STOPS[i];
    const b = KEY_STOPS[i + 1];
    const k = (clamped - a.t) / Math.max(0.0001, b.t - a.t);
    lerp3(uniforms.uZenith.value, a.z, b.z, k);
    lerp3(uniforms.uMidSky.value, a.m, b.m, k);
    lerp3(uniforms.uHorizon.value, a.h, b.h, k);
    lerp3(uniforms.uSunWarm.value, a.s, b.s, k);
    lerp3(uniforms.uBounce.value, a.b, b.b, k);
    uniforms.uStars.value = a.st + (b.st - a.st) * k;
    // Gently sweep sun angle from morning high to sunset low to twilight moon!
    const elev = 0.42 - Math.sin(clamped * Math.PI * 1.15) * 0.22;
    sunDirection.set(0.68 - clamped * 0.42, Math.max(0.16, elev), -0.68).normalize();
    uniforms.uSunDir.value.copy(sunDirection);
  }

  return {
    mesh,
    sunDirection,
    setProgress,
    update(time: number, cameraPos: THREE.Vector3) {
      uniforms.uTime.value = time;
      mesh.position.copy(cameraPos);
    },
    bakeEnvironment(renderer: THREE.WebGLRenderer) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const envScene = new THREE.Scene();
      const envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), material);
      envScene.add(envSky);
      const rt = pmrem.fromScene(envScene, 0.025);
      envSky.geometry.dispose();
      pmrem.dispose();
      return rt.texture;
    }
  };
}
