# Dilli to Himalaya: Heroes (v7) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rework **Dilli to Himalaya** into **Dilli to Himalaya: Heroes (v7)** — an installable, offline-ready, signed **Android `.apk`** (keeping Vercel web preview alive) featuring 6 unlockable vehicles, 5 original superhero-inspired characters, a live 3D Garage showcase, 3-tier Coin/Bottle/Diamond economy, 3-lane road & traffic upgrades, 3-hit combo + Super fighting, 3 enemy types, 6 Story Acts + Endless Loop, adaptive 60fps smoothness, and a pro arcade HUD.

**Architecture:** Modular TypeScript + Three.js 0.172 web engine compiled with Vite into zero-CDN `dist/`, wrapped inside a lean native Android `Activity` + hardware-accelerated portrait `WebView` serving `assets/www/` offline via `shouldInterceptRequest`. APK is built with zero external Gradle/Maven downloads using preinstalled SDK 35 tools (`aapt2`, `javac`, `d8`, `zipalign`, `apksigner`).

**Tech Stack:** TypeScript 5.7, Vite 6, Three.js 0.172, Python Pillow (icons), Android SDK 35 (`build-tools/35.0.0`, `platforms/android-35/android.jar`), Java 11+, Node 22 (`--experimental-strip-types --test`).

**Spec:** `/home/antigravity/saucer-slide-studio/docs/superpowers/specs/2027-01-01-v7-android-heroes-design.md`

## Global Constraints
- Never touch `/home/antigravity/Ankityadav071/boc-awards`.
- Zero runtime CDN dependencies and zero new npm runtime packages (`three` remains the sole runtime dependency).
- Original superhero-inspired archetypes only — zero copyrighted names, logos, or exact costumes.
- `android/debug.keystore` and `dist-android/*.apk` must stay in `.gitignore`.
- `minSdkVersion 26`, `targetSdkVersion 35`, package `com.dillitohimalaya.heroes`, app label `Dilli to Himalaya: Heroes`, `versionCode 7`, `versionName "7.0"`.
- Maintain existing camera `far >= 820`, soft headlight pool, warm tuned dynamic headlight `PointLight` (`a * 11`), zero-GC `TrackSpline.getFrameInto` non-aliasing (`pf` copied to dedicated `scratchFrame`), and non-overlapping HUD stacking (`toast` below Boss HP bar, `story-banner` below `toast`).

## Review Focus
1. **Legacy `localStorage` migration & corrupt storage resilience** — existing `dilli_himalaya_cash_v1` / `upgrades` must migrate cleanly into `Progression` without `NaN` or losing cash, and malformed JSON must fall back to defaults.
2. **Unlocking & equipping race/double-spend** — buying an already-unlocked item or lacking sufficient `₹` must return `false` without mutating balance; equipping a locked item must be ignored.
3. **`Armor` / `Kavach Captain` / `Hover Disk` gameplay invariants** — `getEndlessHearts()` must return `4` at Armor `9+` or upgrade tier `3` (else `3`); `comboDecayGrace()` must scale `1.2s -> 2.4s`; `Hover Disk` must report puddle/speed-breaker immunity.
4. **Offline Android MIME types & Back button routing** — `shouldInterceptRequest` must map `.js`/`.mjs` to `application/javascript`, `.css` to `text/css`, `.png` to `image/png`, `.html` to `text/html` and return `null` on missing files; Back button must close modals before pausing/exiting.
5. **WebGL2 / HalfFloat composer failure on older devices** — `Renderer.ts` must safely catch composer/bloom errors and stay runnable via direct `renderer.render()`.

---

### Task 1: Roster Definitions & Upgraded Progression Economy

**Files:**
- Create: `src/entities/Roster.ts`
- Modify: `src/engine/Progression.ts`
- Create: `tests/v7_logic.test.ts`

**Interfaces:**
- Produces in `src/entities/Roster.ts`:
  - `export type VehicleId = 'sport_bike' | 'cycle' | 'dustbin' | 'plate' | 'car' | 'hover_disk';`
  - `export type HeroId = 'rider' | 'vajra' | 'jaal' | 'kavach' | 'toofan';`
  - `export interface VehicleDef { id: VehicleId; name: string; tag: string; price: number; stats: { speed: number; handling: number; jump: number; armor: number }; anchor: { seatY: number; seatZ: number; handleZ: number; leanFactor: number; groundY: number; slideHideRider?: boolean }; ignoresPuddles: boolean; hornStyle: 'brass' | 'bell' | 'rocket'; auraColor: string; }`
  - `export interface HeroDef { id: HeroId; name: string; archetype: string; perkLabel: string; price: number; strikeMult: number; jumpMult: number; superMult: number; startShield: boolean; slashColor: [number, number, number]; capeColor: string; superName: string; }`
  - `export const VEHICLE_DEFS: readonly VehicleDef[]`, `export const HERO_DEFS: readonly HeroDef[]`, `getVehicleDef(id: VehicleId): VehicleDef`, `getHeroDef(id: HeroId): HeroDef`.
- Produces in `src/engine/Progression.ts`:
  - `export type UpgradeId = 'engine' | 'magnet' | 'nitro' | 'armor';`
  - `export type MissionKind = 'coins' | 'enemies' | 'nearMiss' | 'ramps';`
  - `MAX_UPGRADE_TIER = 4`
  - Methods: `buyVehicle(id)`, `equipVehicle(id)`, `isVehicleUnlocked(id)`, `buyHero(id)`, `equipHero(id)`, `isHeroUnlocked(id)`, `getArmorRating(vehicleArmor)`, `getEndlessHearts(vehicleArmor)`, `getComboGrace(vehicleArmor)`, `getInvulnBonus(vehicleArmor)`, `getSpeedBonus(vehicleSpeed)`, `getJumpBonus(vehicleJump, heroJumpMult)`, `getHandlingBonus(vehicleHandling)`.

- [ ] **Step 1: Write unit test file `tests/v7_logic.test.ts`**
  Cover: all 6 vehicles & 5 heroes defined with valid ranges (`stats` 1..10, free starters `sport_bike` & `rider`), buying/equipping/double-spend/locked-equip guards, legacy `dilli_himalaya_cash_v1` migration + corrupt JSON fallback, 4-tier `armor` upgrade & `getEndlessHearts()` (`4` at Armor `9+` or tier `3+`), `getComboGrace()` (`1.2s -> 2.4s`), 4 mission auto-pay (`coins`, `enemies`, `nearMiss`, `ramps`).
- [ ] **Step 2: Run test to confirm it fails before implementation**
  Run: `node --experimental-strip-types --test tests/v7_logic.test.ts`
  Expected: FAIL (`Roster.ts` missing).
- [ ] **Step 3: Implement `src/entities/Roster.ts` and upgrade `src/engine/Progression.ts`**
- [ ] **Step 4: Re-run tests to verify all pass**
  Run: `node --experimental-strip-types --test tests/v7_logic.test.ts`
  Expected: PASS (`0` failures).

### Task 2: Modular 3D Vehicle & Superhero-Inspired Hero Rigs

**Files:**
- Create: `src/entities/VehicleBuilder.ts`
- Modify: `src/entities/Player.ts`

**Interfaces:**
- Produces in `src/entities/VehicleBuilder.ts`:
  - `export interface VehicleRigResult { group: THREE.Group; spinWheels: THREE.Object3D[]; flameCones: THREE.Mesh[]; hoverRing?: THREE.Mesh; }`
  - `export function buildVehicleRig(id: VehicleId, livery: BikeLiveryId): VehicleRigResult`
  - `export function buildHeroRig(id: HeroId, livery: BikeLiveryId): { group: THREE.Group; capeGeo: THREE.PlaneGeometry; capeMat: THREE.MeshStandardMaterial }`
- Produces in `src/entities/Player.ts`:
  - `PlayerRig.setLoadout(vehicleId: VehicleId, heroId: HeroId, livery?: BikeLiveryId): void`
  - `PlayerRig.triggerStrike(comboStep?: 1 | 2 | 3): void`
  - `PlayerRig.triggerSuper(color?: [number, number, number]): void`
  - Updated `updatePose(...)` supporting per-vehicle slide choreography (`Gully Muscle` tucks hero down inside cockpit, `Steel Dustbin` tilts back behind lid, `Hover Disk` dips low above road) and 3-hit slash arc sizes + Super shockwave ring!

- [ ] **Step 1: Create `src/entities/VehicleBuilder.ts`** with high-detail procedural geometry for all 6 vehicles (`sport_bike`, `cycle`, `dustbin`, `plate`, `car`, `hover_disk`) and 5 original hero characters (`rider`, `vajra`, `jaal`, `kavach`, `toofan`) using shared PBR materials and mobile-friendly triangle counts.
- [ ] **Step 2: Refactor `src/entities/Player.ts`** to mount interchangeable `VehicleRig` + `HeroRig`, apply hero slash colors, support `triggerStrike(1|2|3)` and `triggerSuper()`, preserve headlight pool + `PointLight(intensity = a * 11)`, shield bubble, magnet rings, and horn ring.
- [ ] **Step 3: Type-check**
  Run: `npm run typecheck`
  Expected: `0` errors.

### Task 3: Audio, Hybrid Input & Adaptive Smoothness Renderer

**Files:**
- Modify: `src/engine/AudioEngine.ts`
- Modify: `src/engine/InputManager.ts`
- Modify: `src/engine/Renderer.ts`

**Interfaces:**
- `AudioEngine`: add `coin(combo)`, `diamond()`, `superBurst()`, `bruiserHit()`, `droneZap()`, `bellHorn()`, `feverStart()`.
- `InputManager`: add `steerMode: 'drag' | 'lane'`, `consumeLaneDelta(): number`, `consumeSuper(): boolean`, `queueSuper(): void`, `setSteerMode(mode)`, horizontal swipe detection without breaking vertical Jump/Slide swipes, and Android bridge hook (`window.AndroidBridge?.vibratePattern` fallback to `navigator.vibrate`).
- `Renderer`: add `QualityMode = 'auto' | 'ultra' | 'high'`, `setQuality(mode)`, `stepAdaptiveDpr(avgDt: number): void`, `directRenderFallback` on composer/HalfFloat error, and `isWebGL2Supported()` guard.

- [ ] **Step 1: Update `AudioEngine.ts`, `InputManager.ts`, and `Renderer.ts`** with the interfaces above.
- [ ] **Step 2: Type-check**
  Run: `npm run typecheck`
  Expected: `0` errors.

### Task 4: 6 Story Acts, 3-Tier Pickups, Road Hazards, New Traffic & 3 Enemy Types

**Files:**
- Create: `src/levels/levels-data.ts`
- Modify: `src/levels/journey-world.ts`

**Interfaces:**
- `src/levels/levels-data.ts`: `export type LevelId = 1 | 2 | 3 | 4 | 5 | 6 | 7;` (`7` = Endless Loop), `LEVEL_METAS` containing all 6 Story Acts (`Delhi Breakout`, `Thar Convoy`, `Goa Sunset Chase`, `Temple Gauntlet`, `Monsoon Storm`, `Don Bhairava's Citadel`) + `∞ Loop`, each with `actTag`, `bossName`, `storyBeats: [string, string, string]`, `introLine`, `bossLine`, `biomes`, `trackLength`.
- `src/levels/journey-world.ts`:
  - `JourneyPickup`: `kind: 'coin' | 'bottle' | 'diamond'` (value `1` / `5` / `25`, score `25` / `60` / `200`).
  - `JourneyPowerUp`: `type: 'magnet' | 'shield' | 'surge'` (`surge` = `2× Coin Fever`!).
  - `JourneyObstacle.type`: adds `'bus' | 'car' | 'bruiser' | 'drone' | 'speedbump' | 'puddle'`.
  - `JourneyObstacle`: adds `hp?: number; maxHp?: number; blinkerTimer?: number; laneSwitchDone?: boolean;`.
  - 3-lane highway dashed guide lines (`-3.6`, `0`, `+3.6`) baked onto road visuals/overlays.
  - Distance-culled `world.update()`, `dispose()`, pooled bomb barrels, denser Coin weaves/arcs, Diamonds high over truck/tractor jumps, Buses, Moving Cars, Lane-switching Express Autos (amber blinker!), Riot Bruisers (2 HP), Syndicate Drones (chest height: Slide ↓ or Strike ⚔️!).

- [ ] **Step 1: Create `src/levels/levels-data.ts`**.
- [ ] **Step 2: Upgrade `src/levels/journey-world.ts`** with 3-tier pickups, new power-up, 3-lane road markings, speed breakers, wet puddles, City Bus, Moving Car, blinking auto, Riot Bruiser, Syndicate Drone, and 6-Act boss routing.
- [ ] **Step 3: Type-check**
  Run: `npm run typecheck`
  Expected: `0` errors.

### Task 5: Pro Arcade HUD, Live 3D Garage Showcase, Pause Menu, 3-Hit Fighting & Super Ultimate

**Files:**
- Modify: `src/ui/HUD.ts`
- Modify: `src/ui/style.css`
- Modify: `src/main.ts`

**Interfaces:**
- `HUD`:
  - Scrollable 7-pill Act selector (`ACT 1`..`ACT 6`, `∞ LOOP`) with `★` stars.
  - Comic-strip Story Briefing Card (`storyBeats` + Boss badge + `RIDE & RESCUE!`).
  - 3-tab bottom-drawer **3D Garage Modal** (`VEHICLES` | `HEROES` | `UPGRADES`) leaving top half transparent so the spinning 3D Hero + Vehicle shines above!
  - **Pause Menu** (`⏸` button + Android Back hook) with `RESUME`, `RESTART`, `GARAGE`, `DRAG | LANE` toggle, `HOME`.
  - Gameplay HUD: Coins (`🪙`), Bottles (`🍾`), Score + **Rank (`D/C/B/A/S`)**, `2× FEVER` chip, Boss HP bar w/ `STRIKE NOW!`, compact left (`📣`, `↓`, `↑`) & right (`🔥 SUPER`, `⚔️` w/ 3 combo pips, `⚡`, speed readout).
- `main.ts`:
  - Live **3D Garage Orbit Camera** (auto-rotates + pointer drag to spin while Garage is open!).
  - 3-hit Combo Strike (`strikeCombo = 1..3`, reset after `getComboGrace()`), Hitstop (`0.03s` / `0.04s` / `0.06s`), `22m` Finisher shockwave, **Super Gauge (`0..100%`)** + `SUPER` ultimate burst (`-35 HP` Boss + vaporizes ahead!).
  - `2× Coin Fever` (`25` pickups without crash OR `surge` pickup).
  - Adaptive 60fps rolling-average DPR governor.
  - `window.__ON_ANDROID_BACK__` handler & `window.__GAME__` extended state/actions (`setLoadout`, `openGarage`, `pause`, `triggerSuper`, `switchLevel`).

- [ ] **Step 1: Update `src/ui/HUD.ts` and `src/ui/style.css`**.
- [ ] **Step 2: Update `src/main.ts`**.
- [ ] **Step 3: Run unit tests + full production build**
  Run: `node --experimental-strip-types --test tests/v7_logic.test.ts && npm run build`
  Expected: All unit tests PASS, `tsc --noEmit && vite build` PASS with `0` errors.

### Task 6: Native Android APK Shell, Icons, Visual Verification, APK Signing & GitHub Release

**Files:**
- Modify: `.gitignore`
- Create: `scripts/generate_android_icons.py`
- Create: `scripts/build_apk.sh`
- Create: `android/AndroidManifest.xml`
- Create: `android/res/values/strings.xml`
- Create: `android/res/values/styles.xml`
- Create: `android/src/com/dillitohimalaya/heroes/MainActivity.java`

- [ ] **Step 1: Add `.gitignore` entries** for `android/debug.keystore`, `android/build/`, `android/assets/www/`, `dist-android/`.
- [ ] **Step 2: Create icon generator & run it** (`scripts/generate_android_icons.py` → `android/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher{,_round}.png`).
- [ ] **Step 3: Create Android manifest, resources, and `MainActivity.java`** with offline `shouldInterceptRequest` `assets/www/` asset server (proper MIME types!), `AndroidBridge` haptics/exit, sticky fullscreen portrait lock, `FLAG_KEEP_SCREEN_ON`, and hardware Back routing.
- [ ] **Step 4: Build & verify signed APK via `scripts/build_apk.sh`**
  Run: `bash scripts/build_apk.sh`
  Expected: `dist-android/dilli-to-himalaya-heroes.apk` created, `apksigner verify --verbose` passes, `aapt2 dump badging` confirms package `com.dillitohimalaya.heroes` & label `Dilli to Himalaya: Heroes`, and zip contains `assets/www/index.html`.
- [ ] **Step 5: Browser visual verification (`430×800`, `0` console/WebGL errors)** checking Title + Story Card, 3D Garage Showcase (swapping `Steel Dustbin`, `Chakra Disk`, `Gully Muscle`, `Desi Cycle` + `Vajra Core`, `Toofan Lord`, `Kavach Captain`), Coins/Bottles/Diamonds, Bus/Car/Bruiser/Drone, 3-hit Strike + Super, Pause Menu, Act switch (`LVL 1 → LVL 4 → LVL 6`), and Boss HUD stacking. Fix any visual defects caught.
- [ ] **Step 6: Commit, push `main`, verify Vercel `READY`, and publish GitHub Release `v7.0` with signed `.apk` asset** so user can download & install directly on Android!
