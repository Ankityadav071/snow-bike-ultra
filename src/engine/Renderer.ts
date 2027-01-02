import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export type QualityMode = 'auto' | 'ultra' | 'high';

const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uBoost: { value: 0.0 },
    uSpeed: { value: 0.0 },
    uCrash: { value: 0.0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uBoost;
    uniform float uSpeed;
    uniform float uCrash;
    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);
      float ca = (0.0012 * uSpeed + 0.0052 * uBoost) * smoothstep(0.18, 0.8, dist);
      vec2 offset = centered * ca;
      float r = texture2D(tDiffuse, vUv + offset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - offset).b;
      vec3 col = vec3(r, g, b);

      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(0.95, 0.99, 1.05);
      vec3 highlightTint = vec3(1.04, 1.01, 0.95);
      col *= mix(shadowTint, highlightTint, smoothstep(0.22, 0.82, luma));

      float vig = smoothstep(0.45, 0.96, dist);
      col *= 1.0 - vig * 0.24;
      col += vec3(1.0, 0.72, 0.18) * vig * uBoost * 0.22;
      col = mix(col, vec3(0.92, 0.18, 0.18), vig * uCrash * 0.62);

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `
};

export interface RenderPipeline {
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer | null;
  bloomPass: UnrealBloomPass | null;
  gradePass: ShaderPass | null;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  setQuality(mode: QualityMode): void;
  getQuality(): QualityMode;
  getShadowMapSize(): number;
  stepAdaptiveDpr(rawDt: number): void;
  resize(width: number, height: number): void;
  render(boostAmount: number, speedNorm: number, crashFlash: number): void;
}

export function createRenderPipeline(
  canvas: HTMLCanvasElement,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  initialQuality: QualityMode = 'auto'
): RenderPipeline {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    stencil: false
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const sunLight = new THREE.DirectionalLight('#ffefd2', 2.45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 8;
  sunLight.shadow.camera.far = 165;
  const sd = 48;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.04;
  sunLight.shadow.radius = 3.2;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemi = new THREE.HemisphereLight('#8cb6e3', '#cfdce9', 0.78);
  scene.add(hemi);

  const rim = new THREE.DirectionalLight('#9ec7ee', 0.62);
  rim.position.set(-45, 28, 42);
  scene.add(rim);

  // Safe HalfFloat HDR composer setup with automatic direct-render fallback for older Android GPUs
  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let gradePass: ShaderPass | null = null;
  let useComposer = true;
  try {
    const rt = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: 0
    });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.45, 0.98);
    composer.addPass(bloomPass);
    gradePass = new ShaderPass(CinematicGradeShader);
    composer.addPass(gradePass);
    composer.addPass(new OutputPass());
  } catch {
    useComposer = false;
    composer = null;
    bloomPass = null;
    gradePass = null;
  }

  let currentMode: QualityMode = initialQuality;
  let adaptiveTier = 0; // 0 = full, 1 = balanced, 2 = fast direct-render
  let slowAccum = 0;
  let dtSum = 0;
  let dtCount = 0;
  let activeShadowSz = 1024;

  function applySettings(): void {
    const baseDpr = window.devicePixelRatio || 1;
    let maxDpr = 1.75;
    let shadowSz = 1024;
    let bloomOn = true;
    let composerOn = Boolean(composer);

    if (currentMode === 'high') {
      maxDpr = 1.25;
      shadowSz = 512;
      bloomOn = false;
    } else if (currentMode === 'auto') {
      if (adaptiveTier === 1) {
        maxDpr = 1.3;
        shadowSz = 512;
        bloomOn = false;
      } else if (adaptiveTier >= 2) {
        maxDpr = 1.0;
        shadowSz = 512;
        bloomOn = false;
        composerOn = false;
      }
    }

    const dpr = Math.min(baseDpr, maxDpr);
    renderer.setPixelRatio(dpr);
    composer?.setPixelRatio(dpr);

    if (sunLight.shadow.mapSize.x !== shadowSz) {
      sunLight.shadow.mapSize.set(shadowSz, shadowSz);
      sunLight.shadow.map?.dispose();
      sunLight.shadow.map = null;
    }
    activeShadowSz = shadowSz;
    if (bloomPass) {
      bloomPass.enabled = bloomOn;
      bloomPass.strength = bloomOn ? 0.3 : 0.0;
    }
    useComposer = composerOn && Boolean(composer);
  }

  applySettings();

  return {
    renderer,
    composer,
    bloomPass,
    gradePass,
    sunLight,
    hemiLight: hemi,
    setQuality(mode: QualityMode) {
      currentMode = mode;
      adaptiveTier = 0;
      slowAccum = 0;
      applySettings();
    },
    getQuality: () => currentMode,
    getShadowMapSize: () => activeShadowSz,
    stepAdaptiveDpr(rawDt: number) {
      if (currentMode !== 'auto' || adaptiveTier >= 2) return;
      dtSum += rawDt;
      dtCount += 1;
      if (dtCount >= 45) {
        const avgFps = dtCount / Math.max(0.001, dtSum);
        dtSum = 0;
        dtCount = 0;
        if (avgFps < 46) {
          slowAccum += 1;
          if (slowAccum >= 2) {
            adaptiveTier += 1;
            slowAccum = 0;
            applySettings();
          }
        } else {
          slowAccum = 0;
        }
      }
    },
    resize(width: number, height: number) {
      const w = Math.max(2, Math.round(width));
      const h = Math.max(2, Math.round(height));
      renderer.setSize(w, h, false);
      composer?.setSize(w, h);
      bloomPass?.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      applySettings();
    },
    render(boostAmount: number, speedNorm: number, crashFlash: number) {
      if (useComposer && composer && gradePass) {
        try {
          gradePass.uniforms.uBoost.value = boostAmount;
          gradePass.uniforms.uSpeed.value = speedNorm;
          gradePass.uniforms.uCrash.value = crashFlash;
          composer.render();
          return;
        } catch {
          useComposer = false;
        }
      }
      renderer.render(scene, camera);
    }
  };
}
