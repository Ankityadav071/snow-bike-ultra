import * as THREE from 'three';

export type SkyTheme = 'snow' | 'indian-subway' | 'icy-canyon' | 'night-express';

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
      // Dramatic golden-hour 3/4 cross-lit Indian sky (vibrant blue overhead + warm peach horizon!)
      sunDirection.set(0.76, 0.34, -0.55).normalize();
      uniforms.uSunDir.value.copy(sunDirection);
      uniforms.uZenith.value.setRGB(0.02, 0.14, 0.54);
      uniforms.uMidSky.value.setRGB(0.07, 0.34, 0.78);
      uniforms.uHorizon.value.setRGB(0.78, 0.68, 0.56);
      uniforms.uSunWarm.value.setRGB(1.35, 0.86, 0.42);
      uniforms.uBounce.value.setRGB(0.22, 0.24, 0.28);
    } else if (theme === 'icy-canyon') {
      // Arctic emerald-cyan sunlit glacier gorge sky
      sunDirection.set(0.64, 0.44, -0.62).normalize();
      uniforms.uSunDir.value.copy(sunDirection);
      uniforms.uZenith.value.setRGB(0.02, 0.22, 0.38);
      uniforms.uMidSky.value.setRGB(0.08, 0.48, 0.58);
      uniforms.uHorizon.value.setRGB(0.56, 0.84, 0.82);
      uniforms.uSunWarm.value.setRGB(0.95, 1.18, 1.08);
      uniforms.uBounce.value.setRGB(0.14, 0.44, 0.38);
    } else if (theme === 'night-express') {
      // Dramatic monsoon twilight / deep indigo-teal metro sky with warm city horizon glow!
      sunDirection.set(-0.55, 0.48, -0.68).normalize();
      uniforms.uSunDir.value.copy(sunDirection);
      uniforms.uZenith.value.setRGB(0.01, 0.03, 0.11);
      uniforms.uMidSky.value.setRGB(0.04, 0.09, 0.24);
      uniforms.uHorizon.value.setRGB(0.16, 0.22, 0.38);
      uniforms.uSunWarm.value.setRGB(0.75, 0.88, 1.25);
      uniforms.uBounce.value.setRGB(0.05, 0.08, 0.15);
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

        vec3 sky = mix(uHorizon, uMidSky, pow(up, 0.24));
        sky = mix(sky, uZenith, pow(up, 0.88));

        float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunWarm * pow(sunCos, 6.0) * 0.26 * (1.0 - up * 0.45);
        sky += uSunWarm * pow(sunCos, 96.0) * 0.95;
        float sunDisc = smoothstep(0.9985, 0.9996, sunCos);
        sky += vec3(3.6, 2.7, 1.8) * sunDisc;

        if (elev > 0.03) {
          vec2 cUv = dir.xz / (elev + 0.14);
          vec2 drift = vec2(uTime * 0.012, -uTime * 0.008);
          float c1 = fbm(cUv * 0.82 + drift);
          float c2 = fbm(cUv * 1.72 - drift * 0.5);
          float cloudDensity = smoothstep(0.50, 0.78, c1 * 0.72 + c2 * 0.28);
          cloudDensity *= smoothstep(0.03, 0.16, elev) * 0.74;
          float silver = pow(sunCos, 5.0) * 0.55;
          vec3 cloudShadow = mix(uMidSky, uZenith, 0.35) * 0.88;
          vec3 cloudLit = mix(vec3(1.0, 0.95, 0.88), uSunWarm, 0.42) + uSunWarm * silver * 0.32;
          float litFactor = smoothstep(0.30, 0.68, fbm(cUv * 0.82 + drift + uSunDir.xz * 0.08));
          sky = mix(sky, mix(cloudShadow, cloudLit, litFactor * 0.72 + 0.28), cloudDensity);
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
