import * as THREE from 'three';

export interface WaterSystem {
  material: THREE.ShaderMaterial;
  update(time: number): void;
}

/**
 * Animated alpine glacial creek shader:
 * - Multi-octave flowing ripple normals
 * - Real Fresnel sky/sun reflection
 * - Deep cold teal interior + white foamy slush shoreline edges
 */
export function createWaterMaterial(
  sunDir: THREE.Vector3,
  mode: 'glacial' | 'emerald' = 'glacial'
): WaterSystem {
  const isEmerald = mode === 'emerald';
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir.clone().normalize() },
    uFogColor: { value: new THREE.Color(isEmerald ? '#72b8b4' : '#b6cfe6') },
    uFogDensity: { value: isEmerald ? 0.0028 : 0.0029 },
    uEmerald: { value: isEmerald ? 1.0 : 0.0 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      void main() {
        vUv = uv;
        vec3 p = position;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        wp.y += sin(wp.x * 0.9 + uTime * 3.2) * 0.02 + cos(wp.z * 1.1 + uTime * 2.5) * 0.015;
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uEmerald;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;

      float wave(vec2 p) {
        return sin(p.x * 1.4 + uTime * 2.6) * 0.5 +
               cos(p.y * 2.1 - uTime * 3.1) * 0.35 +
               sin((p.x + p.y) * 1.7 + uTime * 1.8) * 0.25;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float e = 0.14;
        float h0 = wave(p * 1.35);
        float hx = wave((p + vec2(e, 0.0)) * 1.35);
        float hz = wave((p + vec2(0.0, e)) * 1.35);
        vec3 n = normalize(vec3((h0 - hx) * 1.6, 1.0, (h0 - hz) * 1.6));

        vec3 v = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 4.0);
        fresnel = clamp(fresnel * 0.88 + 0.12, 0.0, 1.0);

        vec3 shallowColor = mix(vec3(0.18, 0.54, 0.68), vec3(0.12, 1.15, 0.64), uEmerald);
        vec3 deepColor = mix(vec3(0.05, 0.20, 0.32), vec3(0.03, 0.42, 0.28), uEmerald);
        vec3 skyReflect = mix(
          mix(vec3(0.68, 0.82, 0.94), vec3(0.18, 0.42, 0.72), clamp(reflect(-v, n).y, 0.0, 1.0)),
          mix(vec3(0.45, 0.96, 0.78), vec3(0.08, 0.58, 0.52), clamp(reflect(-v, n).y, 0.0, 1.0)),
          uEmerald
        );

        // Glowing underwater emerald caustics for Icy Canyon!
        float caustic = pow(max(0.0, sin(p.x * 0.9 + uTime * 1.4) * cos(p.y * 0.85 - uTime * 1.1) + 0.45), 3.0);

        float bankEdge = 1.0 - smoothstep(0.0, 0.11, min(vUv.x, 1.0 - vUv.x));
        float entryEdge = 1.0 - smoothstep(0.0, 0.09, min(vUv.y, 1.0 - vUv.y));
        float foam = clamp((bankEdge * 0.9 + entryEdge * 0.85) * (0.65 + 0.35 * sin(h0 * 4.5)), 0.0, 1.0);

        vec3 col = mix(deepColor, shallowColor, clamp(0.45 + h0 * 0.25, 0.0, 1.0));
        col += vec3(0.16, 1.05, 0.58) * caustic * 0.48 * uEmerald;
        col = mix(col, skyReflect, fresnel * 0.78);

        vec3 halfVec = normalize(uSunDir + v);
        float spec = pow(max(dot(n, halfVec), 0.0), 140.0);
        col += mix(vec3(2.2, 2.0, 1.65), vec3(1.5, 2.4, 2.1), uEmerald) * spec;

        vec3 foamCol = mix(vec3(0.86, 0.92, 0.97), vec3(0.76, 1.0, 0.88), uEmerald);
        col = mix(col, foamCol, foam * 0.82);

        float dist = length(cameraPosition - vWorldPos);
        float fogAmt = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogAmt, 0.0, 1.0));

        gl_FragColor = vec4(col, mix(0.84, 0.96, max(fresnel, foam)));
      }
    `
  });

  return {
    material,
    update(time: number) {
      uniforms.uTime.value = time;
    }
  };
}
