import * as THREE from 'three';

export type SkyTheme = 'snow' | 'indian-subway';

export interface SkySystem {
  mesh: THREE.Mesh;
  sunDirection: THREE.Vector3;
  setTheme(theme: SkyTheme, renderer: THREE.WebGLRenderer): THREE.Texture;
  update(time: number, cameraPos: THREE.Vector3): void;
  bakeEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture;
}

export function createPhysicalSky(initialTheme: SkyTheme = 'snow'): SkySystem {
  const sunDirection = new THREE.Vector3(0.58, 0.34, -0.74).normalize();

  const uniforms = {
    uSunDir: { value: sunDirection.clone() },
    uTime: { value: 0 },
    uZenith: { value: new THREE.Color(0.03, 0.16, 0.46) },
    uMidSky: { value: new THREE.Color(0.11, 0.34, 0.68) },
    uHorizon: { value: new THREE.Color(0.62, 0.77, 0.91) },
    uSunWarm: { value: new THREE.Color(1.0, 0.87, 0.66) },
    uBounce: { value: new THREE.Color(0.58, 0.69, 0.82) }
  };

  function applyThemeColors(theme: SkyTheme): void {
    if (theme === 'indian-subway') {
      // Crisp bright sunlit Indian afternoon sky (high train/track visibility like Subway Surfers!)
      sunDirection.set(0.42, 0.56, -0.71).normalize();
      uniforms.uSunDir.value.copy(sunDirection);
      uniforms.uZenith.value.setRGB(0.06, 0.25, 0.62);
      uniforms.uMidSky.value.setRGB(0.24, 0.52, 0.85);
      uniforms.uHorizon.value.setRGB(0.84, 0.88, 0.92);
      uniforms.uSunWarm.value.setRGB(1.08, 0.92, 0.72);
      uniforms.uBounce.value.setRGB(0.32, 0.34, 0.38);
    } else {
      sunDirection.set(0.58, 0.34, -0.74).normalize();
      uniforms.uSunDir.value.copy(sunDirection);
      uniforms.uZenith.value.setRGB(0.03, 0.16, 0.46);
      uniforms.uMidSky.value.setRGB(0.11, 0.34, 0.68);
      uniforms.uHorizon.value.setRGB(0.62, 0.77, 0.91);
      uniforms.uSunWarm.value.setRGB(1.0, 0.87, 0.66);
      uniforms.uBounce.value.setRGB(0.58, 0.69, 0.82);
    }
  }

  applyThemeColors(initialTheme);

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

        vec3 sky = mix(uHorizon, uMidSky, pow(up, 0.3));
        sky = mix(sky, uZenith, pow(up, 0.95));

        float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunWarm * pow(sunCos, 5.5) * 0.32 * (1.0 - up * 0.4);
        sky += uSunWarm * pow(sunCos, 90.0) * 0.95;
        float sunDisc = smoothstep(0.9985, 0.9996, sunCos);
        sky += vec3(3.8, 2.9, 2.0) * sunDisc;

        if (elev > 0.025) {
          vec2 cUv = dir.xz / (elev + 0.13);
          vec2 drift = vec2(uTime * 0.012, -uTime * 0.008);
          float c1 = fbm(cUv * 0.78 + drift);
          float c2 = fbm(cUv * 1.65 - drift * 0.5);
          float cloudDensity = smoothstep(0.45, 0.74, c1 * 0.72 + c2 * 0.28);
          cloudDensity *= smoothstep(0.025, 0.18, elev) * 0.82;
          float silver = pow(sunCos, 5.0) * 0.55;
          vec3 cloudShadow = mix(uMidSky, uZenith, 0.35) * 0.95;
          vec3 cloudLit = mix(vec3(1.0, 0.97, 0.93), uSunWarm, 0.35) + uSunWarm * silver * 0.3;
          float litFactor = smoothstep(0.32, 0.70, fbm(cUv * 0.78 + drift + uSunDir.xz * 0.08));
          sky = mix(sky, mix(cloudShadow, cloudLit, litFactor * 0.7 + 0.3), cloudDensity);
        }

        if (elev < 0.0) {
          sky = mix(uHorizon * 0.88, uBounce, smoothstep(0.0, -0.35, elev));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 24), material);
  mesh.frustumCulled = false;

  const bakeEnv = (renderer: THREE.WebGLRenderer): THREE.Texture => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    const envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), material);
    envScene.add(envSky);
    const rt = pmrem.fromScene(envScene, 0.025);
    envSky.geometry.dispose();
    pmrem.dispose();
    return rt.texture;
  };

  return {
    mesh,
    sunDirection,
    update(time: number, cameraPos: THREE.Vector3) {
      uniforms.uTime.value = time;
      mesh.position.copy(cameraPos);
    },
    bakeEnvironment: bakeEnv,
    setTheme(theme: SkyTheme, renderer: THREE.WebGLRenderer) {
      applyThemeColors(theme);
      return bakeEnv(renderer);
    }
  };
}
