import * as THREE from 'three';

export interface SnowShaderParams {
  albedo: THREE.Texture;
  normal: THREE.Texture;
  rough: THREE.Texture;
  sunDir: THREE.Vector3;
  tint?: string;
  normalScale?: number;
  sparkleStrength?: number;
}

/**
 * Physically enhanced alpine snow material:
 * - Real tangent-space normal + roughness maps
 * - View-dependent micro-flake crystalline sparkle glints under sunlight
 * - Cool cerulean subsurface scatter tint at grazing angles & shadows
 */
export function createSnowMaterial(params: SnowShaderParams): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    map: params.albedo,
    normalMap: params.normal,
    normalScale: new THREE.Vector2(params.normalScale ?? 0.65, params.normalScale ?? 0.65),
    roughnessMap: params.rough,
    color: params.tint ?? '#eef4fa',
    roughness: 0.9,
    metalness: 0.03,
    envMapIntensity: 0.92
  });

  const sunDir = params.sunDir.clone().normalize();
  const sparkle = params.sparkleStrength ?? 1.0;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSnowSunDir = { value: sunDir };
    shader.uniforms.uSparkleStrength = { value: sparkle };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSnowWorldPos;
         varying vec3 vSnowWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 snowWp = modelMatrix * vec4(transformed, 1.0);
         vSnowWorldPos = snowWp.xyz;
         vSnowWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform vec3 uSnowSunDir;
         uniform float uSparkleStrength;
         varying vec3 vSnowWorldPos;
         varying vec3 vSnowWorldNormal;

         float snowHash(vec3 p) {
           p = fract(p * 0.3183099 + 0.1);
           p *= 17.0;
           return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
         }`
      )
      .replace(
        '#include <dithering_fragment>',
        `
         // View-dependent ice-crystal micro-sparkle glints (sunlit snow shimmer!)
         vec3 snowV = normalize(cameraPosition - vSnowWorldPos);
         vec3 snowH = normalize(uSnowSunDir + snowV);
         float sunFacing = clamp(dot(normalize(vSnowWorldNormal), uSnowSunDir), 0.0, 1.0);
         float specSpark = pow(max(dot(normalize(vSnowWorldNormal), snowH), 0.0), 10.0);
         float cell = snowHash(floor(vSnowWorldPos * 14.0));
         float micro = snowHash(floor(vSnowWorldPos * 14.0) + floor(snowV * 24.0));
         float glint = step(0.968, cell * 0.52 + micro * 0.48) * specSpark * sunFacing * uSparkleStrength;
         gl_FragColor.rgb += vec3(1.55, 1.62, 1.75) * glint * 1.15;

         // Subtle cool alpine subsurface scatter tint on shaded/grazing angles
         float fres = pow(1.0 - max(dot(normalize(vSnowWorldNormal), snowV), 0.0), 3.0);
         gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.84, 0.93, 1.08), fres * 0.32);

         #include <dithering_fragment>`
      );
  };

  mat.customProgramCacheKey = () => `alpine-snow-v1-${sparkle.toFixed(2)}`;
  return mat;
}
