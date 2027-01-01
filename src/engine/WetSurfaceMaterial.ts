import * as THREE from 'three';

export interface WetSurfaceParams {
  albedo: THREE.Texture;
  normal: THREE.Texture;
  sunDir: THREE.Vector3;
  normalScale?: number;
  wetness?: number;     // 0.0 (damp afternoon) .. 1.0 (drenched monsoon night)
  isNight?: boolean;
  tint?: string;
}

/**
 * Custom GLSL PBR Wet Monsoon Asphalt / Ballast Material (sibling to SnowMaterial.ts!).
 * Adds procedural world-space puddles, darkened wet-aggregate absorption,
 * Fresnel grazing sky/neon reflections, and crisp micro-aggregate specular glints
 * so urban tracks feel just as tactile, alive & photorealistic as Snowy Farm!
 */
export function createWetSurfaceMaterial(params: WetSurfaceParams): THREE.MeshStandardMaterial {
  const wetness = params.wetness ?? 0.45;
  const isNight = params.isNight ?? false;
  const mat = new THREE.MeshStandardMaterial({
    map: params.albedo,
    normalMap: params.normal,
    normalScale: new THREE.Vector2(params.normalScale ?? 0.78, params.normalScale ?? 0.78),
    color: params.tint ?? (isNight ? '#b4c4dc' : '#ffffff'),
    roughness: isNight ? 0.34 : 0.48,
    metalness: isNight ? 0.28 : 0.14,
    envMapIntensity: isNight ? 2.1 : 1.55
  });

  const sunDir = params.sunDir.clone().normalize();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWetSunDir = { value: sunDir };
    shader.uniforms.uWetness = { value: wetness };
    shader.uniforms.uWetNight = { value: isNight ? 1.0 : 0.0 };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWetWorldPos;
         varying vec3 vWetWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 wetWp = modelMatrix * vec4(transformed, 1.0);
         vWetWorldPos = wetWp.xyz;
         vWetWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform vec3 uWetSunDir;
         uniform float uWetness;
         uniform float uWetNight;
         varying vec3 vWetWorldPos;
         varying vec3 vWetWorldNormal;

         float wetHash(vec2 p) {
           return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
         }
         float wetNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           vec2 u = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(wetHash(i), wetHash(i + vec2(1.0, 0.0)), u.x),
             mix(wetHash(i + vec2(0.0, 1.0)), wetHash(i + vec2(1.0, 1.0)), u.x),
             u.y
           );
         }`
      )
      .replace(
        '#include <dithering_fragment>',
        `
         vec3 wetV = normalize(cameraPosition - vWetWorldPos);
         vec3 wetN = normalize(vWetWorldNormal);
         // Smooth organic monsoon puddle patches in world space
         float p1 = wetNoise(vWetWorldPos.xz * 0.14);
         float p2 = wetNoise(vWetWorldPos.xz * 0.36 + vec2(4.2, 7.1));
         float puddle = smoothstep(0.60 - uWetness * 0.22, 0.78 - uWetness * 0.18, p1 * 0.68 + p2 * 0.32);

         // Darken soaked asphalt slightly inside puddles for authentic optical absorption
         gl_FragColor.rgb *= 1.0 - puddle * (0.26 + uWetNight * 0.14);

         float fres = pow(1.0 - max(dot(wetN, wetV), 0.0), 3.6);
         vec3 reflectTint = mix(
           mix(vec3(0.32, 0.50, 0.72), vec3(0.95, 0.80, 0.58), max(dot(reflect(-wetV, wetN), uWetSunDir), 0.0)),
           mix(vec3(0.10, 0.34, 0.62), vec3(0.62, 0.24, 0.44), smoothstep(-0.4, 0.7, sin(vWetWorldPos.z * 0.045))),
           uWetNight
         );
         gl_FragColor.rgb += reflectTint * fres * puddle * (0.34 + uWetNight * 0.28);

         // Crisp sun/lamp sparkle across wet asphalt aggregate (mirrors Snowy Farm micro-glints!)
         vec3 wetH = normalize(uWetSunDir + wetV);
         float wetSpec = pow(max(dot(wetN, wetH), 0.0), mix(40.0, 72.0, puddle));
         float spark = step(0.955, wetHash(floor(vWetWorldPos.xz * 9.0))) * (0.32 + puddle * 0.8);
         vec3 sparkCol = mix(vec3(1.25, 1.05, 0.82), vec3(0.50, 0.78, 1.15), uWetNight);
         gl_FragColor.rgb += sparkCol * (wetSpec * (0.18 + puddle * 0.42) + spark * 0.22 * uWetness);

         #include <dithering_fragment>`
      );
  };

  mat.customProgramCacheKey = () => `wet-surface-v1-${wetness.toFixed(2)}-${isNight ? 'n' : 'd'}`;
  return mat;
}
