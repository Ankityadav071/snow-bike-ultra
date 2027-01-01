import * as THREE from 'three';

export interface SkySystem {
  mesh: THREE.Mesh;
  sunDirection: THREE.Vector3;
  update(time: number, cameraPos: THREE.Vector3): void;
  bakeEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture;
}

export function createPhysicalSky(): SkySystem {
  // Crisp low winter golden-hour sun direction (casts long dramatic blue shadows across snow)
  const sunDirection = new THREE.Vector3(0.58, 0.34, -0.74).normalize();

  const uniforms = {
    uSunDir: { value: sunDirection.clone() },
    uTime: { value: 0 }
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
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = rot * p * 2.05;
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = clamp(dir.y, -1.0, 1.0);
        float up = max(elev, 0.0);

        // Physical Rayleigh winter sky gradient (tuned for vivid portrait horizon framing)
        vec3 zenith = vec3(0.03, 0.16, 0.46);
        vec3 midSky = vec3(0.11, 0.34, 0.68);
        vec3 horizon = vec3(0.62, 0.77, 0.91);
        vec3 sky = mix(horizon, midSky, pow(up, 0.28));
        sky = mix(sky, zenith, pow(up, 0.95));

        // Mie forward sun scatter & warm golden alpine rim
        float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
        vec3 sunWarm = vec3(1.0, 0.87, 0.66);
        sky += sunWarm * pow(sunCos, 6.0) * 0.24 * (1.0 - up * 0.45);
        sky += vec3(1.0, 0.94, 0.80) * pow(sunCos, 96.0) * 0.9;
        float sunDisc = smoothstep(0.9986, 0.9996, sunCos);
        sky += vec3(4.2, 3.6, 2.7) * sunDisc;

        // Animated realistic wispy cirrus & winter cumulus cloud strata
        if (elev > 0.025) {
          vec2 cUv = dir.xz / (elev + 0.12);
          vec2 drift = vec2(uTime * 0.012, -uTime * 0.008);
          float c1 = fbm(cUv * 0.78 + drift);
          float c2 = fbm(cUv * 1.65 - drift * 0.5);
          float cloudDensity = smoothstep(0.45, 0.74, c1 * 0.72 + c2 * 0.28);
          float horizonFade = smoothstep(0.025, 0.18, elev);
          cloudDensity *= horizonFade * 0.88;

          // Silver lining toward sun direction
          float silver = pow(sunCos, 5.0) * 0.55;
          vec3 cloudShadow = vec3(0.50, 0.62, 0.78);
          vec3 cloudLit = vec3(1.0, 0.98, 0.95) + sunWarm * silver * 0.3;
          float litFactor = smoothstep(0.32, 0.70, fbm(cUv * 0.78 + drift + uSunDir.xz * 0.08));
          vec3 cloudColor = mix(cloudShadow, cloudLit, litFactor * 0.72 + 0.28);
          sky = mix(sky, cloudColor, cloudDensity);
        }

        // Cool snow-bounce ground hemisphere below horizon
        if (elev < 0.0) {
          vec3 bounce = vec3(0.58, 0.69, 0.82);
          sky = mix(horizon * 0.94, bounce, smoothstep(0.0, -0.35, elev));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 24), material);
  mesh.frustumCulled = false;

  return {
    mesh,
    sunDirection,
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
