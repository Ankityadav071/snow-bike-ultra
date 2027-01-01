import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { QualityPreset } from '../levels/types';

/**
 * Custom HDR cinematic pass:
 * - Speed-reactive subtle radial chromatic aberration
 * - Natural lens vignette
 * - Alpine crisp split-tone grade (warm golden highlights, cool slate-blue shadows)
 */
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

      // Subtle radial chromatic aberration on high speed / boost
      float ca = (0.0012 * uSpeed + 0.0055 * uBoost) * smoothstep(0.18, 0.8, dist);
      vec2 offset = centered * ca;
      float r = texture2D(tDiffuse, vUv + offset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - offset).b;
      vec3 col = vec3(r, g, b);

      // Crisp filmic contrast, rich vibrance & warm/cool golden-hour split toning
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, 1.18 + uBoost * 0.14);
      vec3 shadowTint = vec3(0.92, 0.96, 1.06);
      vec3 highlightTint = vec3(1.07, 1.01, 0.92);
      col *= mix(shadowTint, highlightTint, smoothstep(0.18, 0.80, luma));
      col = pow(max(col, 0.0), vec3(1.04));

      // Gentle boost warm energy rim & subtle high-speed edge framing
      float vig = smoothstep(0.48, 0.96, dist);
      col *= 1.0 - vig * (0.22 + uSpeed * 0.08);
      col += vec3(1.0, 0.68, 0.16) * vig * uBoost * 0.24;
      col = mix(col, vec3(0.92, 0.18, 0.18), vig * uCrash * 0.62);

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `
};

export interface RenderPipeline {
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  bloomPass: UnrealBloomPass;
  gradePass: ShaderPass;
  sunLight: THREE.DirectionalLight;
  setQuality(preset: QualityPreset): void;
  resize(width: number, height: number): void;
  render(boostAmount: number, speedNorm: number, crashFlash: number): void;
}

export function createRenderPipeline(
  canvas: HTMLCanvasElement,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  initialQuality: QualityPreset = 'ultra'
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

  // Atmospheric golden-hour alpine sun light
  const sunLight = new THREE.DirectionalLight('#ffefd2', 2.45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 210;
  const sd = 48;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.028;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Cool sky/snow hemisphere fill
  const hemi = new THREE.HemisphereLight('#8cb6e3', '#cfdce9', 0.78);
  scene.add(hemi);

  // Soft back bounce rim light to sculpt the dark sledder and saucer edge
  const rim = new THREE.DirectionalLight('#9ec7ee', 0.62);
  rim.position.set(-45, 28, 42);
  scene.add(rim);

  // Half-float HDR render target for crisp Bloom & smooth highlight rolloff
  const rt = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: 0
  });

  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.34, 0.52, 0.96);
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(CinematicGradeShader);
  composer.addPass(gradePass);

  composer.addPass(new OutputPass());

  let currentQuality: QualityPreset = initialQuality;

  function applyQuality(preset: QualityPreset) {
    currentQuality = preset;
    const baseDpr = window.devicePixelRatio || 1;
    const maxDpr = preset === 'ultra' ? 2.5 : 1.75;
    renderer.setPixelRatio(Math.min(baseDpr, maxDpr));
    composer.setPixelRatio(Math.min(baseDpr, maxDpr));

    const shadowSz = preset === 'ultra' ? 2048 : 1024;
    if (sunLight.shadow.mapSize.x !== shadowSz) {
      sunLight.shadow.mapSize.set(shadowSz, shadowSz);
      sunLight.shadow.map?.dispose();
      sunLight.shadow.map = null;
    }
    bloomPass.enabled = true;
    bloomPass.strength = preset === 'ultra' ? 0.34 : 0.22;
  }

  applyQuality(initialQuality);

  return {
    renderer,
    composer,
    bloomPass,
    gradePass,
    sunLight,
    setQuality: applyQuality,
    resize(width: number, height: number) {
      const w = Math.max(2, Math.round(width));
      const h = Math.max(2, Math.round(height));
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      applyQuality(currentQuality);
    },
    render(boostAmount: number, speedNorm: number, crashFlash: number) {
      gradePass.uniforms.uBoost.value = boostAmount;
      gradePass.uniforms.uSpeed.value = speedNorm;
      gradePass.uniforms.uCrash.value = crashFlash;
      composer.render();
    }
  };
}
