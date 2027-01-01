# Saucer Slide Ultra — Project Design Specification

## 1. Intent & Why
The single-file HTML prototype proved the core downhill sliding loop, but procedural low-poly shapes cannot deliver the real-world visual fidelity the user expects on **modern smartphones**. This rethink creates a **standalone, modular, zero-CDN 3D web game project** at `/home/antigravity/saucer-slide-studio/` (strictly outside `Ankityadav071/boc-awards`) engineered for modern mobile GPUs (WebGL2, high-DPI, custom GLSL shaders, pre-baked multi-channel PBR maps, HDR post-processing).

## 2. Target & Non-Goals
- **Target hardware:** Modern phones (iPhone 13+, Pixel 7+, Snapdragon 8 Gen 2+/flagship Android) and modern desktop browsers running WebGL2 at 60 FPS with `High` and `Ultra` presets.
- **Goals:**
  - Real-world atmospheric alpine winter visuals for **Level 1: Snowy Farm** using custom GLSL shaders, physical Rayleigh/Mie sky scattering, real tangent-space normal maps, alpha-cutout spruce needle branch cards, live snow trench carving, volumetric rooster-tail spray, and HDR post-processing.
  - Zero runtime CDN dependencies — all libraries (`three`, `postprocessing`, TypeScript bundle) and pre-baked PBR PNG textures ship locally inside the Vite build.
  - Clean modular `LevelDefinition` engine architecture so **Level 2 (London Rooftops: wet stone, rain, shattering windows)** and **Level 3 (Icy Mountain Canyon: cliffs, jungle foliage, glowing green water)** plug in directly next.
  - Responsive 9:16 portrait mobile touch controls (drag/swipe steering + optional haptic feedback via `navigator.vibrate`) plus desktop keyboard/mouse fallbacks.
- **Non-goals for this phase:** Low-end legacy device fallback tuning, online multiplayer, Levels 2 & 3 content (deferred until Level 1 Ultra is verified and approved).

## 3. Technical Approaches Considered
1. **Vite + TypeScript + Three.js (WebGL2 + Custom GLSL + HDR Post-Processing + Pre-baked PBR PNG Textures) — CHOSEN**
   - Full control over custom shaders (sparkling subsurface snow, dynamic carved snow trench normal/depression map, Fresnel creek water, Rayleigh/Mie atmospheric sky, cloth wind flags), zero WebGPU driver glitches on iOS/Android, compact fast-loading bundle, zero runtime CDN calls.
2. **Three.js WebGPU + TSL**
   - Cutting-edge API, but inconsistent mobile browser/WebView support and longer shader compile stalls compared to tuned WebGL2 GLSL.
3. **React Three Fiber + Drei + Postprocessing**
   - Convenient UI ecosystem, but heavier bundle and unnecessary React reconciliation overhead for a dedicated 60 FPS physics/camera loop.

## 4. Architecture & File Structure
```
/home/antigravity/saucer-slide-studio/
├── package.json                # vite, typescript, three, @types/three
├── vite.config.ts
├── tsconfig.json
├── index.html
├── scripts/
│   └── bake_textures.py        # Offline seamless PBR texture baker (PIL/Python): albedo, tangent-space normal, roughness, AO, alpha-cutout spruce branch card
├── public/textures/            # Pre-baked PNG textures bundled locally
│   ├── snow_*.png              # 1024px drifts albedo, normal, roughness
│   ├── barn_wood_*.png         # 512px weathered blue board-and-batten + frost
│   ├── timber_*.png            # 512px dark aged fence/rafter wood
│   ├── hay_*.png               # 512px woven straw + coiled end cap
│   ├── rock_*.png              # 512px stratified alpine granite
│   ├── pumpkin_*.png           # 512px ribbed burnt-orange organic skin
│   ├── roof_slate_*.png        # 512px overlapping dark crimson/slate shingles
│   ├── ramp_chevron_*.png      # 512px weathered industrial yellow/brown steel-wood deck + rivets
│   ├── spruce_branch_rgba.png  # 512px crisp alpha-cutout pine needle bough card (with snow frosting!)
│   ├── mountain_rock_*.png     # 512px alpine cliff strata
│   ├── finish_check_*.png      # 512px fabric weave checkered banner
│   └── particle_puff.png       # 128px soft volumetric smoke/snow sprite
└── src/
    ├── main.ts                 # App boot, resize, loop, quality preset wiring
    ├── engine/
    │   ├── Renderer.ts         # WebGL2 ACES Filmic, 2048px shadows, HDR EffectComposer (UnrealBloomPass, custom Vignette + ChromaticAberration + ColorGrade ShaderPass, FXAA)
    │   ├── SkyShader.ts        # Physical Rayleigh/Mie sky dome + sun disk + FBM cloud layer + baked PMREM IBL
    │   ├── SnowMaterial.ts     # Custom onBeforeCompile PBR snow: view-dependent micro-flake specular glints, cool blue subsurface shadow scatter, dynamic height/trail depression
    │   ├── WaterMaterial.ts    # Custom GLSL animated alpine creek: scrolling multi-octave normal ripples, Fresnel sky reflections, deep teal refraction tint, foam edge
    │   ├── ParticleSystem.ts   # Soft-sprite volumetric snow rooster-tail, boost sparks, creek droplets, airborne dust/snowfall, confetti
    │   ├── AudioEngine.ts      # Layered Web Audio: snow carve hiss scaled by lateral velocity, wind rush, barn acoustic echo dip, splash, boost turbine, impact crunch, finish fanfare
    │   └── InputManager.ts     # Smooth pointer/touch drag steering, keyboard fallback, haptics
    ├── track/
    │   ├── TrackSpline.ts      # Smooth Catmull-Rom spline with real curvature banking, elevation grades & uniform arc-length lookup
    │   └── TrackMesh.ts        # High-density sculpted downhill track, plowed side snow ridges, rolling alpine valley terrain, jagged snow-capped mountain ring
    ├── entities/
    │   ├── Player.ts           # Fiberglass metallic blue saucer (molded ribs, chrome rim, rubber grip pad) + dark knit/obsidian round character (glass-cornea sky-reflecting eyes, woven red scarf with vertex wind wave, fuzzy pom-pom), dynamic carve tilt & landing squash
    │   └── AssetsFactory.ts    # Multi-card alpha-cutout drooping spruce trees (instanced!), timber-framed pass-through blue barn with interior rafters & warm hanging tungsten lights, distant grain silos & farmstead barns, spinning slatted windmill, detailed red farm tractor (treaded lug tires, grille, glowing headlights, glass cab, hitch, exhaust), weathered fences, rocks, hay bales, pumpkins, boost ramps with edge beacons, cloth-waving checkpoint flags
    ├── levels/
    │   ├── types.ts            # Shared LevelDefinition interface (ready for Levels 2 & 3)
    │   └── level1-farm.ts      # 920m ultra-detailed Snowy Farm layout with checkpoints, barn tunnel, creek crossing, tractor ride-over jump, windmill banked curve, finish gantry
    └── ui/
        ├── HUD.ts              # Sleek alpine frosted-glass UI: timer, split delta badge, progress bar with checkpoint ticks, KM/H gauge, High/Ultra quality toggle, mute, haptics, restart, title & finish screens
        └── style.css
```

## 5. Key Rendering Features (Modern Phone Target)
- **True Physical Atmosphere:** Custom GLSL Rayleigh/Mie scattering sky shader + low winter sun disc + Mie glare halo + FBM cirrus/cumulus cloud strata, baked into `scene.environment` (`PMREMGenerator`) so metal, water, glass, and clearcoat surfaces reflect the real winter sky.
- **Custom Subsurface Sparkle Snow:** PBR `MeshStandardMaterial` enhanced via `onBeforeCompile` adding:
  - Camera-view-dependent **crystalline snow sparkle glints** in direct sunlight.
  - **Cool cerulean subsurface scattering** tint in shadowed grazing angles.
  - Live **dual-rail carved snow groove ribbon** using soft normal-shaded shadow trough + raised bright snow rim lips (breaks cleanly when airborne or respawning).
- **Alpha-Cutout Volumetric Spruce Trees:** Real layered clusters of intersecting alpha-tested textured pine branch cards frosted with snow, mounted onto furrowed bark trunks — replacing cone silhouettes completely.
- **HDR Post-Processing (`EffectComposer`):**
  - Half-float HDR render target.
  - Selective `UnrealBloomPass` (subtle sunlit snow glints, barn lantern glow, tractor headlights, boost ramp edge beacons).
  - Custom `ShaderPass`: subtle **radial chromatic aberration** + speed-reactive vignette during boosts, crisp filmic contrast & subtle warm/cool split-tone grading (warm sun highlights, crisp alpine blue shadows).
- **Dynamic Quality Toggle (`High` / `Ultra`):**
  - `High`: 1.5×–2× DPR, 1024px–2048px shadows, Bloom + Color Grade.
  - `Ultra` (default): up to 2.5× DPR, 2048px crisp soft shadows, full Bloom + Chromatic Aberration + dense snowfall & rooster-tail particles.

## 6. Gameplay & Level 1 Course (~920 m)
- Preserves and refines everything requested: auto-forward downhill slide, swipe/drag left/right steering, continuous banked spline turns, slopes & jumps, 6 weathered industrial yellow chevron boost ramps, pass-through blue barn tunnel (lit inside with warm hanging lanterns), icy creek crossing (Fresnel water + splash droplets), red farm tractor ride-over jump (`CLEARED TRACTOR!` bonus), obstacles (walls, frosted spruce trees, hay bales, pumpkins, granite rocks), carved snow trail, 2 checkpoints with cloth-waving banners (gold → emerald), checkered finish gantry, timer, best time in `localStorage`, restart & replay.

## 7. Builder Calls
- **Offline texture baking:** Python `PIL` script generates seamless PBR PNG textures (`albedo`, `normal`, `roughness`, `ao`, `alpha spruce branch`) directly into `public/textures/` so Vite builds a 100% self-contained app with zero CDN dependencies and instant startup.
- **Repo boundary:** Everything stays strictly inside `/home/antigravity/saucer-slide-studio/`; `/home/antigravity/Ankityadav071/boc-awards` remains untouched.
- **Verification:** `npm run build` (`tsc --noEmit` + Vite production bundle), serve `dist/` locally, inspect live rendering & interactive controls via browser subagent (both title screen & active downhill gameplay, plus mid-course landmark views such as barn/creek/tractor/windmill if helpful).

## 8. Left to the Builder
- Exact particle sizes, sparkle density, bloom threshold, camera lag curves, and audio filter frequencies tuned during visual verification.
