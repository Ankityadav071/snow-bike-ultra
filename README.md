# Snow Bike Ultra

A modern mobile-first portrait (9:16) 3D alpine downhill bike racing game built with **Vite + TypeScript + Three.js (WebGL2 + Custom GLSL + HDR Post-Processing)** and **pre-baked seamless PBR textures** (zero runtime CDN dependencies).

## Features
- **All-Terrain Road/Snow Adventure Bike & Moto Rider** — Spinning dual-sport knobby tires with tread lugs, spokes, brake rotors, articulated steering gold USD forks, metallic clearcoat blue tank/tail, glowing LED headlight & crimson taillight bar, twin upswept exhausts, and full-gear leaning rider.
- **Physical Atmosphere & Shaders** — Rayleigh/Mie winter sky dome with animated FBM clouds baked into `PMREM` IBL reflections, custom GLSL subsurface sparkle snow shader, and animated Fresnel alpine creek water.
- **HDR Post-Processing** — Half-float `EffectComposer`, half-resolution `UnrealBloomPass`, speed-reactive chromatic aberration, vignette, and alpine split-tone color grading.
- **Instanced Frosted Spruce Forest** — Alpha-cutout drooping pine branch cards batched into 2 `InstancedMesh` draw calls for smooth performance on modern phones.
- **Silky-Smooth Controls & Physics** — 120Hz fixed-timestep accumulator, critically-damped spring touch/drag steering, frame-rate-independent camera smoothing, texel-snapped sun shadows, GPU snowfall shader, and mobile haptics (`navigator.vibrate`).
- **Level 1: Snowy Farm** — Continuous banked spline pass, weathered blue barns, pass-through lantern-lit barn tunnel, corrugated grain silos, spinning windmill, glacial creek crossing, red farm tractor ride-over jump, chevron boost ramps, alpine road guideposts, checkpoints, checkered finish gantry, timer, best time (`localStorage`), and `ULTRA` / `HIGH` quality toggle.

## Development
```bash
npm install
npm run bake     # Optional: re-bake seamless PBR & foliage PNG textures via Python/Pillow
npm run dev
npm run build
```

## Controls
- **Mobile:** Swipe / drag left or right anywhere on screen.
- **Desktop:** Drag with mouse, or use `ArrowLeft` / `ArrowRight` / `A` / `D`, and `R` to restart.
