# Dilli to Himalaya: Heroes (v7) — Full Android APK Rework Design

**Date:** 2027-01-01
**Workspace:** `/home/antigravity/saucer-slide-studio` (branch `main`, live web preview at https://snow-bike-ultra.vercel.app)
**Scope Boundary:** Never touch `/home/antigravity/Ankityadav071/boc-awards`.

## 1. Intent & Why
The user asked to rework **Dilli to Himalaya** into a real **installable Android APK** game with a major jump across every pillar:
- **Graphics & Smoothness:** richer PBR materials/lighting, sharper road feel, adaptive 60fps mobile governor.
- **Garage (Vehicles + Original Superhero-Inspired Characters):** unlockable quirky & heroic vehicles (`Sport Bike`, `Desi Cycle`, `Muscle Car`, `Hover Disk`, `Steel Dustbin Racer`, `Turbo Plate Sled`) paired with original superhero-inspired characters (archetypes only — no copyrighted names, logos, or exact costumes).
- **Gameplay Mechanics:** deeper coin/currency loop, sharper 3-lane road & traffic obstacles, more levels (6 Story Acts + Endless Loop), stronger storyline, cleaner arcade HUD, and multi-hit combo fighting with a Super Finisher.
- **Deliverable:** A real signed, offline-ready **Android `.apk`** built right here with preinstalled SDK 35 tools (`aapt2`, `javac`, `d8`, `zipalign`, `apksigner`), plus keeping the Vercel web build working cleanly in parallel.

## 2. Approaches Considered
1. **Approach A (Selected — Recommended): Lean Native Android WebView APK Shell + Modular Three.js v7 Rework**
   - Pure native Android `Activity` + hardware-accelerated portrait `WebView` serving bundled `assets/www/` offline via `shouldInterceptRequest` with correct MIME types (so ES modules & textures work with zero CORS or internet).
   - Built with zero external Maven/Gradle downloads using preinstalled `aapt2` + `javac` + `d8` + `zipalign` + `apksigner` (`platforms/android-35/android.jar`, `build-tools/35.0.0/`).
   - Native bridge `window.AndroidBridge` for Android `Vibrator` haptics, toast/exit hooks, and hardware Back button routing (`window.__ON_ANDROID_BACK__`).
   - Preserves all 8 India biomes, zero-CDN shaders, Web Audio SFX, and Vercel web preview.
   - *Trade-off:* Uses Android WebView WebGL2 instead of native Vulkan/C++, which performs smoothly on modern Android devices (API 26+ / Android 8.0+) with our adaptive DPR governor and produces a tiny ~4–6 MB APK.
2. **Approach B: Capacitor Android Wrapper + Same Three.js Rework**
   - Rejected: requires heavy npm/Gradle plugin downloads (`~/.gradle/caches` is empty in this VM), larger APK, and no benefit without Play Billing/Play Games Services.
3. **Approach C: Full Rewrite in Flutter / Unity / Godot**
   - Rejected: discards 8 working biomes, PBR textures, shaders, audio, and Vercel preview for much higher risk and slower turnaround.

## 3. Non-Goals & Anti-Goals
- No copyrighted superhero names, symbols, or movie trademarks (all 5 heroes are original archetypes with Indian-flavored names).
- No runtime CDN dependencies, remote fonts, or online-only assets (APK must work 100% offline in Airplane Mode).
- No new heavy npm runtime packages (`three` stays the only runtime dependency).
- Preserve backward compatibility with existing `localStorage` cash/upgrades where present (migrating gracefully into the new wallet).

## 4. Architecture & Modular Systems

### 4.1 Native Android Shell (`android/` + `scripts/build_apk.sh`)
- **App Name:** `Dilli to Himalaya: Heroes`
- **Package:** `com.dillitohimalaya.heroes` (`minSdkVersion 26`, `targetSdkVersion 35`, `versionCode 7`, `versionName "7.0"`)
- **Orientation & Window:** Locked `portrait`, `FLAG_KEEP_SCREEN_ON`, sticky immersive fullscreen hiding system bars, `hardwareAccelerated="true"`, edge-to-edge cutout support.
- **Offline Asset Serving:** Custom `WebViewClient.shouldInterceptRequest` intercepts `https://appassets.local/...` and streams directly from `AssetManager` (`www/...`) with exact MIME types (`text/html`, `application/javascript`, `text/css`, `image/png`, `image/webp`, `application/json`, `image/svg+xml`). Zero `file://` CORS issues for ES modules!
- **JavaScript Bridge (`AndroidBridge`):**
  - `vibrate(durationMs)` & `vibratePattern(csv)` using `Vibrator` / `VibrationEffect`.
  - `exitApp()` for double-back exit from title screen.
  - `isNativeAndroid()` returns `true` so `HUD` can tailor hints/exit behavior cleanly.
- **Back Button:** `onBackPressed()` invokes `window.__ON_ANDROID_BACK__()` which closes open modals (Garage / Story / Pause) → opens Pause / returns to Title during gameplay → confirms double-back exit on Title.
- **Launcher Icons:** Generated offline via Python Pillow (`scripts/generate_android_icons.py`) in `mdpi`/`hdpi`/`xhdpi`/`xxhdpi`/`xxxhdpi` (`ic_launcher.png` + `ic_launcher_round.png`).
- **Build & Signing:** `scripts/build_apk.sh` runs `npm run build`, copies `dist/*` into `android/assets/www/`, compiles resources via `aapt2`, generates `R.java`, compiles `MainActivity.java` via `javac` targeting Java 11/Android 35, dexes via `d8`, zips + `zipalign`s, generates a persistent reusable debug keystore (`android/debug.keystore`, gitignored) via `keytool` if absent, signs via `apksigner`, verifies signature via `apksigner verify`, and outputs `/home/antigravity/saucer-slide-studio/dist-android/dilli-to-himalaya-heroes.apk` (gitignored; uploaded to a **GitHub Release `v7.0`** for easy one-tap phone download!).
- **WebGL2 / Fallback Safety:** If `HalfFloatType` bloom / `EffectComposer` fails on an older device GPU, `Renderer.ts` falls back gracefully to a **direct `renderer.render()` fast-path** (no composer/bloom). If WebGL2 cannot initialize at all, show a clean styled HTML fallback banner.

### 4.2 Vehicles & Original Superhero-Inspired Characters (`src/entities/Roster.ts` + `src/entities/Player.ts`)
Decouple visual rigs cleanly so **ANY hero can ride ANY vehicle** with shared attachment anchors (`seatY`, `seatZ`, `handleZ`, `leanFactor`, `groundY`)!
All 6 vehicles share **one uniform fair collision hitbox** (`halfW = 0.50`, uniform jump/slide clearance) so switching vehicles never causes unfair surprise hits. On `Slide ↓`, `Gully Muscle` tucks the hero cleanly inside the cockpit and squats suspension; `Steel Dustbin` tilts down behind its lid; `Hover Disk` dips low above the tarmac. `Hover Disk` also glides smoothly over wet puddles and speed breakers! Existing 3 liveries (`blue`/`saffron`/`emerald`) stay available on `Agni Bike`.

**6 Unlockable Vehicles:**
| ID | Name | Unlock | Style & Silhouette | Stats (Spd / Hand / Jump / Armor) |
|---|---|---|---|---|
| `sport_bike` | **Agni Bike** | Free | Sculpted sport-adventure bike (high-detail rig, upgraded trim & emissive rims, keeps 3 color liveries) | 7 / 7 / 7 / 6 |
| `cycle` | **Desi Cycle** | ₹250 | Classic chrome roadster bicycle with tubular diamond frame, front basket, spinning spoked wheels & bell horn | 5 / 10 / 8 / 4 |
| `dustbin` | **Steel Dustbin** | ₹600 | Hilarious turbo-charged stainless steel municipal dustbin drum on caster wheels with dual rocket thrusters & flying lid spoiler | 6 / 8 / 9 / 8 |
| `plate` | **Turbo Thali** | ₹1,100 | Gleaming brass/steel oversized serving-plate racer sled with swirling sparks underneath & glowing rim jets | 8 / 8 / 9 / 7 |
| `car` | **Gully Muscle** | ₹1,800 | Low-slung matte-crimson Indian muscle street car (scaled cleanly to lane width) with hood scoop, neon underglow & twin spoilers (hero pops out of roof/cockpit!) | 9 / 6 / 6 / 10 |
| `hover_disk` | **Chakra Disk** | ₹3,000 | Futuristic glowing cyan/gold levitating saucer disk hovering above road with pulsing repulsor rings, puddle/speed-breaker immunity & smooth banking | 10 / 9 / 10 / 9 |

**5 Unlockable Original Superhero-Inspired Characters:**
| ID | Name | Archetype Vibe (Original IP) | Unlock | Unique Perk & Visual |
|---|---|---|---|---|
| `rider` | **Kabir** | Street Hero Rider | Free | Balanced starter · crisp white/blue racing helmet & crimson scarf |
| `vajra` | **Vajra Core** | Armored Crimson-Gold Tech Flyer | ₹900 | **+25% Strike Power** · metallic crimson/gold helmet, glowing cyan chest reactor core & palm repulsor slash |
| `jaal` | **Jaal Acrobat** | Nimble Red-Blue Urban Acrobat | ₹1,500 | **+20% Jump & Air Control** · sleek crimson/navy mask with angular white lenses & electric web-arc slash |
| `kavach` | **Kavach Captain** | Blue-Silver Shield Defender | ₹2,200 | **Starts Every Run With Shield!** · star-crested navy helmet, metallic tri-ring shield strapped to back & shock-bash slash |
| `toofan` | **Toofan Lord** | Storm-Cape Thunder Warrior | ₹3,200 | **+25% Super Charge & Lightning Slash!** · winged silver helm, flowing crimson battle cape & electric blue lightning strike arc |

### 4.3 Live 3D Interactive Garage Showcase
- Opening `GARAGE` switches the camera smoothly into an orbital **3D Showroom Angle** around your active **Hero + Vehicle** right on the sunlit highway, auto-rotating gently with drag-to-orbit support!
- Clean 3-tab drawer pinned to the lower half so you always see the 3D hero & vehicle above:
  - **VEHICLES** (6 cards with visual stat bars, lock/price/EQUIP button + livery dots when `Agni Bike` is selected)
  - **HEROES** (5 cards showing archetype perk badge, lock/price/EQUIP button)
  - **UPGRADES & MISSIONS** (4-tier `ENGINE`, `MAGNET`, `NITRO`, `ARMOR/COMBO` + 4 rotating auto-paying missions: `Collect Coins`, `Defeat Enemies`, `Close Calls`, `Hit Ramps`).

*Builder call — `Armor` stat & `ARMOR/COMBO` upgrade:* Story Acts keep their snappy 1-hit crash → checkpoint respawn loop (preserving the `crashCount <= 1` 3-star rule). Higher **Armor** extends post-crash invulnerability & **Combo-rank decay grace (`1.2s → 2.4s`)**, boosts **Super retention**, and grants **+1 bonus Heart in Endless Mode (4 Hearts total)** at Armor `9+` or upgrade tier `3`.

### 4.4 Upgraded Currency & Coin Mechanics (`src/engine/Progression.ts` + `journey-world.ts`)
- **Unified `₹` Cash Wallet** (backward-compatible with existing `dilli_himalaya_cash_v1`), fed by **3-Tier Pickups**:
  - **Gold Coin (`🪙`, value `₹1` / `+25` pts):** Classic spinning beveled golden coin arranged in **dense curved weaves, diagonal lane-switches, and ramp arcs**!
  - **Green Glass Bottle (`🍾`, value `₹5` / `+60` pts):** Iconic Delhi bonus bottle placed on risky lanes / behind autos / under slide gates!
  - **Cyan Diamond (`💎`, value `₹25` / `+200` pts):** Rare high-value floating gem high over truck/tractor jump arcs & after Boss K.O.!
- **Persistent Coin Multiplier + Fever Mode:** Picking up 25 pickups without crashing activates **`2× COIN FEVER`** for 8s (golden coin shimmer, wider magnet pull radius, crisp harmonic chime ramp!).
- **Power-Ups:** Keep **Magnet (`🧲`)** and **Shield (`🛡️`)**, add **2× Coin Surge (`🌟`)** pickup!

### 4.5 Road, Traffic & Obstacle Mechanics
- **3-Lane Highway Guides (`-3.6`, `0`, `+3.6`) with Hybrid Steering:** Keep full `±6.2m` drivable asphalt with crisp dashed 3-lane markings; new traffic, coin weaves, and hazards align cleanly onto those 3 lanes. Default steering is smooth **continuous drag** with an explicit **Pause Menu toggle** for **3-Lane Swipe-Snap (`DRAG | LANE`)** — zero conflict with vertical Jump/Slide swipes!
- **Richer Road Hazards & Surface Feedback:**
  - **Speed Breakers (yellow-black humps):** small bump hop if crossed fast (`+nitro` micro-boost if timed with Jump; `Hover Disk` ignores!).
  - **Wet Puddles:** blue reflective patches triggering crisp water spray & slight speed dip (unless Nitro or `Hover Disk`).
  - **Construction Detours:** diagonal reflective cone tapers funneling players into exciting lane weaves.
- **Upgraded Traffic & Obstacles:**
  - Existing: **CNG Auto-Rickshaw**, **Indian Highway Truck (`HORN OK PLEASE`)**, **Street Scooter**, **Farm Tractor**, **Barricade**, **Hay/Pumpkin**, **Rock**, **Overhead `SLIDE ↓` Laser Gate**, **Boss Hazard Bomb**.
  - New: **Indian City Bus** (tall double-window coach — dodge or huge ramp jump!), **Hatchback / Sedan Car** (moving traffic with headlights & taillights + horn dodge!), **Express Lane-Switching Auto** (blinks amber before nudging 1 lane!).

### 4.6 Fighting Overhaul (3-Hit Combo + Enemy Variety + Super Finisher)
- **3-Hit Melee/Energy Combo (`STRIKE ⚔️`):**
  - Hit 1: **Quick Slash** (fast wide arc, `+15` dmg to Boss, `0.03s` hitstop).
  - Hit 2: **Cross Sweep** (wider dual crescent arc, `+18` dmg).
  - Hit 3: **Finisher Wave** (massive forward shockwave ring clearing 22m ahead, `+28` dmg, `0.06s` hitstop, camera punch, sparks!).
  - Combo chain stays active for `1.2s` (+ Armor grace) so rhythmic tapping feels snappy and rewarding.
- **Super Charge Ultimate (`SUPER 🔥`):**
  - Hits, close calls, slides, and coins fill the **Super Gauge (0–100%)**.
  - At `100%`, tapping the glowing **`SUPER`** button triggers a **2.2s Hero Ultimate Wave** tinted & styled to your character (Thunder Storm, Shield Shock, Repulsor Blast, Web Vortex), vaporizing enemies/obstacles ahead and dealing **`-35 HP`** to active Boss!
- **3 Distinct Enemy Types:**
  - **Street Zombie** (glowing green eyes, swaying road blocker — 1 hit K.O.).
  - **Riot Bruiser** (larger armored henchman with glowing red visor & club — 2 hits or 1 Finisher/Super!).
  - **Syndicate Drone** (hovering metallic quad-rotor sweeping slowly at chest height — Slide ↓ under OR Strike ⚔️ out of the air!).
- **Combo Rank Display:** Live **`D → C → B → A → S`** arcade badge pulsing beside score during active action!

### 4.7 Storyline & 6 Levels (+ Endless Loop)
All **6 Story Acts + Endless Loop (`lvl=7`)** are **freely selectable** from the compact scrollable Act strip on Title (showing earned `★` stars; new `v7` star/time keys cleanly isolated while keeping `cash` / `upgrades` migrated!):
1. **Act 1 — Delhi Breakout** (`delhi → farm`, 1,800m, Boss: **Bhoot Biker**) — Meera kidnapped from Delhi market; escape the first ambush!
2. **Act 2 — Thar Convoy** (`desert → farm`, 2,000m, Boss: **Rait Rakshak**) — Track the syndicate convoy across Jaisalmer dunes & forts!
3. **Act 3 — Goa Sunset Chase** (`coastal → desert`, 2,100m, Boss: **Chakra Don**) — High-speed coastal hijack chase beside the Arabian Sea!
4. **Act 4 — Temple Gauntlet** (`temple → mountain`, 2,200m, Boss: **Kaal Pandit**) — Fight Riot Bruisers & Drones under glowing marigold temple gates!
5. **Act 5 — Monsoon Storm** (`monsoon → mountain`, 2,300m, Boss: **Bijli Beast**) — Lightning, wet roads, buses & heavy boss ambush in Western Ghats!
6. **Act 6 — Don Bhairava's Citadel** (`mountain → snow`, 2,500m, Final Boss: **Don Bhairava**) — Final snow-pass showdown to destroy Bhairava's armored war-SUV and **rescue Meera**!
7. **∞ Loop — Endless Bharat Highway** (4,000m closed 8-biome circuit, 3 Hearts — 4 with Armor — escalating speed & lap bonuses).

Each Act has a **Comic-Strip Story Card** (clear Act title, villain mug badge, 3 short visual story beats, dialogue line, and `RIDE NOW!`) + mid-run radio banter lines!

### 4.8 Graphics, Smoothness & HUD Polish
- **Graphics Upgrades:**
  - Crisp **beveled metallic Gold Coins** & **faceted emissive Cyan Diamonds** with additive ground halos.
  - Upgraded **3-lane dashed highway markings**, yellow/red rumble curbs, sharper **contact shadows** under every vehicle/enemy/hero.
  - Dynamic **vehicle aura / tire glow** matching selected Hero & Vehicle (`Chakra Disk` cyan repulsor glow, `Toofan` crackling lightning sparks, `Steel Dustbin` orange rocket puff).
  - Cleaner sky/fog color harmony across all 8 biomes.
- **Smoothness & Adaptive FPS Governor (`src/engine/Renderer.ts` + `main.ts`):**
  - Track rolling 60-frame average `rawDt` — if FPS dips below `46` for >1.5s, smoothly step down internal DPR (`1.75 → 1.35 → 1.0`) and shadow map (`1024 → 512`), and fall back to direct `renderer.render()` (no bloom) if still slow. Users can toggle `AUTO` / `ULTRA` / `HIGH`.
  - Pre-allocated zero-GC math scratch vectors, pooled particles, pooled boss bombs, and distance-culled updates (`<165m`).
- **Upgraded Pro Arcade HUD:**
  - Compact top strip: **Coins (`🪙`)**, **Bottles (`🍾`)**, **Score + Rank Badge (`D–S`)**, **Progress Bar w/ biome icons**, **Pause (`⏸`) / Mute / Quality**.
  - **Pause Menu Modal** (Resume / Restart / Garage / Steering Mode toggle `DRAG | LANE` / Home — wired directly to Android Back button too!).
  - Clean ergonomic thumb cluster: Left (`📣 Horn`, `↓ Slide`, `↑ Jump`), Right (`🔥 Super` when full, `⚔️ Strike` with 1-2-3 combo pips, `⚡ Nitro`, compact speed readout).
  - Crisp **Toast & Story Dialogue stacking** strictly below Boss HP bar (zero overlap!).

## 5. Verification Plan
1. **TypeScript & Vite Build:** `npm run build` (`tsc --noEmit && vite build`) → `0` errors.
2. **Unit Checks (Node `--experimental-strip-types`):** Verify `Progression` (coins, bottles, diamonds, upgrades, vehicle/hero unlock persistence, mission auto-pay, legacy cash migration) & `Roster` (all 6 vehicles & 5 heroes have valid stat ranges and anchors).
3. **Browser Visual Verification (`430×800`, `0` console/WebGL errors):**
   - Story Briefing Card + Title Screen + live **3D Garage Showcase** swapping vehicles (`Steel Dustbin`, `Hover Disk`, `Muscle Car`, `Desi Cycle`) & heroes (`Vajra Core`, `Toofan Lord`, `Kavach Captain`).
   - Gameplay checking **Coins/Bottles/Diamonds**, **Buses/Cars**, **Riot Bruiser / Drone**, **3-hit Combo Strike + Super**, **Pause Menu & Steering toggle**, **6 Story Acts** instant switch (`LVL 1 → LVL 4 → LVL 6`), and **Boss battle HUD** with zero overlap.
4. **Native Android APK Build & Verification:**
   - Run `scripts/generate_android_icons.py` + `scripts/build_apk.sh`.
   - Verify generated `/home/antigravity/saucer-slide-studio/dist-android/dilli-to-himalaya-heroes.apk` exists, check `apksigner verify --verbose`, `aapt2 dump badging`, and confirm bundled `assets/www/index.html` + JS/CSS/textures are inside the APK zip!
5. **GitHub Push, GitHub Release & Vercel Production Deploy:** Commit & push `main` (with `android/debug.keystore` and `dist-android/*.apk` gitignored), verify Vercel `READY` at `https://snow-bike-ultra.vercel.app`, and publish the signed APK to a **GitHub Release (`v7.0`)** so the user can download & install it directly on Android!

## 6. What's Left to the Builder
- Exact procedural geometry dimensions & colors for the 5 new vehicles, 4 new hero rigs, bus/car/bruiser/drone meshes (keeping triangle count mobile-friendly).
- Exact coin/bottle/diamond wave spacing & unlock price balancing so Act 1 naturally unlocks `Desi Cycle` within 1–2 runs.
- Exact `apksigner` keystore generation params (standard self-signed debug keystore persisted locally at `android/debug.keystore`).
