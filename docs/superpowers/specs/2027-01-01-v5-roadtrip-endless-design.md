# Dilli to Himalaya — v5 Design Doc: Road Trip Feel, Garage & Endless Loop

**Date:** 2027-01-01
**Repo:** `/home/antigravity/saucer-slide-studio` (branch `main`, live at https://snow-bike-ultra.vercel.app)
**Scope Boundary:** Never modify `/home/antigravity/Ankityadav071/boc-awards`. Zero runtime CDN dependencies.

## 1. Intent & Why

The user wants v5 to make **Dilli to Himalaya** genuinely **addictive** by upgrading **both** core pillars at the same time:
1. **Bike riding feel & real-world Indian atmosphere** — so every second on the road feels alive, tactile, and unmistakably Indian.
2. **Progression & replayability** — so every run feeds into meaningful upgrades, missions, and an **Endless Loop Mode** that keeps players chasing personal bests.

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Add visceral riding feel details: speed-reactive fluttering rider scarf (`Player.ts`), Monsoon raindrop lens vignette (`HUD.ts` / `style.css`), close-call spark bursts, enhanced Monsoon wet spray, **`SHARMA DHABA · CHAI`** roadside stalls across India, and fluttering **Himalayan prayer flags** across `mountain` and `snow` passes.
- Add persistent **`₹` Cash** economy, **3-tier Bike Garage upgrades** (**Engine**, **Magnet**, **Nitro**) saved in `localStorage`, and **3 Run Missions** with bonus `₹` payouts shown on Finish / Game Over and inside the Garage modal.
- Add **Endless Loop Mode (`∞ ENDLESS`)** as a 4th selectable mode pill alongside `LVL 1`, `LVL 2`, and `LVL 3`: a seamless closed 8-biome circuit (`Delhi → Thar → Farms → Goa → Temples → Monsoon → Mountains → Snow → Delhi`) with zero frame hitching on wrap, escalating lap speed, continuous distance tracking (`km`), **3-Heart** survival tension, and persisted best distance / score.
- Keep **zero runtime CDN deps**, maintain smooth `ULTRA` 60fps mobile portrait (`9:16`) performance, and preserve all existing v1–v4 fixes (camera far plane `>= 820`, soft headlight pool, warm tuned `PointLight`, dual-tone brass horn + smart dodge, uniform ramp boost physics).

### Non-Goals
- No backend server, database, accounts, or online global leaderboard (all progression lives in `localStorage`).
- No full new 3D bike chassis models (keep the sculpted Sport-Adventure bike with its 3 live liveries).
- No rewriting of v1–v4 level geometry or textures.

### Anti-Goals (would make v5 a failure even if it works)
- Title Screen clutter: the opening Delhi vista, bike, and `RIDE NOW` button must stay clean and readable at `430×800`.
- Frame drops or WebGL rebuild hitching when crossing the Endless lap boundary.
- Broken seam / camera snap / sudden biome sky pop when wrapping from Snow back to Delhi in Endless mode.
- Unbalanced Engine upgrades making ramps or controls feel erratic again.

## 3. Constraints
- TypeScript + Vite + Three.js WebGL2 (`npm run build` = `tsc --noEmit && vite build`).
- Portrait `9:16` viewport (`430×800` verification target, `ULTRA` mode, `0` console/WebGL errors).
- Low draw calls: repeat props via `InstancedMesh` or small merged/shared-material groups.
- All persistence via `localStorage` keys versioned cleanly (do not break existing best times/scores/stars).
- Auto-deploy to Vercel on push to `origin/main`.

## 4. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
| --- | --- | --- | --- |
| **A — Integrated Road Trip Loop** | Rider feel + Dhaba/Prayer flags + Monsoon lens + Cash/Garage/Missions on the existing 3 finite levels | Fast, zero-bloat, 60fps mobile, keeps spline simple; lacks infinite loop | **Selected (combined with Endless)** |
| **B — Endless Highway Mode + Garage** | Replace or supplement Story levels with an infinite closed 8-biome loop + lap escalation + Garage | Huge replayability; requires closed-spline support and lap wrap logic | **Selected (combined with A)** |
| **C — Garage + Multiple Bikes + Online Leaderboard** | Backend DB + global scores + extra bike models | High social competition; adds backend, auth, anti-cheat, and latency | Rejected for v5 |

## 5. Detailed Design

### 5.1 Riding Feel & Indian Landmarks
- **Fluttering Rider Scarf (`src/entities/Player.ts`):**
  - Attached behind the rider's neck inside `riderGroup`, built from a small segmented ribbon (`PlaneGeometry(0.18, 0.92, 1, 6)` with `DoubleSide`, livery-accent colored).
  - Updated in `updatePose`: vertex Y/X sine wave frequency & horizontal trail extension scale smoothly with `speed` and `boosting` (gentle flutter at idle, taut high-frequency whip under Nitro).
- **Monsoon Raindrop Lens Vignette (`src/ui/HUD.ts`, `src/ui/style.css`):**
  - Pointer-events-none overlay containing soft CSS radial droplets and subtle cool edge sheen; opacity smoothly tracks `atm.rainfall` (0 outside Monsoon, max ~0.55 inside Monsoon).
  - Stronger wet spray particles emitted behind the rear tire during Monsoon riding (`src/main.ts`).
- **Close-Call Sparks (`src/main.ts`):**
  - On `CLOSE CALL!`, burst bright amber-white sparks right between the bike and passed vehicle in addition to score/nitro reward.
- **Roadside `SHARMA DHABA · CHAI` Stalls (`src/levels/journey-world.ts`):**
  - Small procedural wooden counter, bright painted striped corrugated awning, canvas-painted signboard (`SHARMA DHABA · CHAI`), glowing warm lantern bulb, and 2 tiny roadside stools.
  - Placed along safe road shoulders outside collision bounds in `delhi`, `farm`, `desert`, `coastal`, and `mountain` (1–2 per biome).
- **Himalayan Prayer Flags (`src/levels/journey-world.ts`):**
  - Overhead catenary cable strung across the road with colorful fluttering cloth triangles (blue, white, red, green, yellow) in `mountain` and `snow` biomes (low draw calls via shared geometry per color or instanced).
- **Road Approach Zebra/Chevron Strips (`src/levels/journey-world.ts`):**
  - Subtle painted white/yellow warning bars flat on the road ahead of barricades/ramps (`yOffset = 0.03`) for extra real-world sightline polish.
- **Crisp Upgrade & Economy SFX (`src/engine/AudioEngine.ts`):**
  - `cash()`: short sparkling twin chime when earning/collecting bonus `₹` or completing missions.
  - `upgrade()`: satisfying mechanical ratchet + bright ascending chord when buying a Garage tier.
  - `lap()`: uplifting celebratory horn/fanfare when starting a new Endless lap.

### 5.2 Economy, Garage Upgrades & Missions (`src/engine/Progression.ts`)
Create a small clean module `src/engine/Progression.ts` encapsulating all `localStorage` state (defaulting safely if absent or malformed):
- **Wallet:** `cash: number` (`dilli_himalaya_cash_v1`).
  - Run payout at Finish (Story) or Game Over (Endless): `bottles * 10 + Math.floor(score / 12)`. (Endless lap bonuses are paid immediately on lap wrap below — never double-counted at Game Over.)
- **3 Upgrades (tiers `0 → 3`, saved in `dilli_himalaya_upgrades_v1`) — apply to ALL modes (Story 1–3 + Endless):** *(Design call — keeps upgrades immediately rewarding for chasing 3★ and faster times on Story levels too; existing saved records stay untouched.)*
  - **Engine** (`+Speed`): tier costs `[0, 350, 750, 1400]`. Adds `+1.0 m/s` per tier (`+3.0 m/s` max) to `CRUISE_SPEED`, `RAMP_BOOST_SPEED`, and `NITRO_SPEED` uniformly so smooth ramp feel & bottle arcs stay balanced.
  - **Magnet** (`+Duration`): tier costs `[0, 300, 650, 1200]`. Sets Magnet duration `7s → 9s → 11s → 13.5s`.
  - **Nitro** (`+Charge`): tier costs `[0, 300, 650, 1200]`. Starting charge `35 → 50 → 65 → 80`, bottle/near-miss charge multiplier `1.0x → 1.18x → 1.36x → 1.55x`.
- **3 Active Cumulative Missions (`dilli_himalaya_missions_v1`):** *(Design call — cumulative progress + per-slot rotation keeps mobile sessions feeling constantly rewarding even on short runs.)*
  - 3 independent slots persisted with `{ slotTier, progress }`:
    - Slot 1 (**Bottles**): e.g., collect `20 → 45 → 80 → ...` bottles
    - Slot 2 (**Close Calls / Dodges**): e.g., `2 → 5 → 10 → ...` close calls
    - Slot 3 (**Ramps / Distance**): e.g., `3 → 7 → 12 → ...` ramp jumps
  - Progress accumulates across runs and saves on run completion (Finish / Game Over) AND immediately when a mission completes.
  - Auto-claims mid-run on completion with a celebratory toast (`MISSION DONE! +₹200`), `audio.cash()` chime, immediate cash deposit, and rotates only that slot to its next higher target & payout!
- **Compact UI (`src/ui/HUD.ts`, `src/ui/style.css`):**
  - Title Screen keeps the exact crisp layout; adds a single compact **`GARAGE`** pill (showing `₹` balance badge) in the top action chip row or right beside the livery row so nothing crowds the vista.
  - Clicking `GARAGE` opens a sleek glass modal displaying: current `₹` cash, the 3 Upgrade cards (`Engine`, `Magnet`, `Nitro`) with tier pips and Buy button, and the 3 active cumulative Missions with live progress bars/counts (read-only since payouts auto-claim).
  - Finish / Game Over card shows earned `+₹ Cash`, mission progress summary, and a `GARAGE` shortcut button alongside `NEXT LEVEL` / `RIDE AGAIN`.

### 5.3 Seamless Endless Loop Mode (`∞`)
- **Level Selection:** Extend `LevelId` to `1 | 2 | 3 | 4` where `4` is `∞ ENDLESS` (`trackLength = 4000`, all 8 biomes in a seamless closed ring).
  - Title pill row displays 4 concise pills: `LVL 1`, `LVL 2`, `LVL 3`, `∞ LOOP` (sized cleanly with `flex-wrap: nowrap` so all 4 fit comfortably inside `430px` portrait width with zero clipping!).
- **Closed `TrackSpline` (`src/track/TrackSpline.ts`):**
  - Add optional `closed = false` constructor param.
  - When `closed === true`, `CatmullRomCurve3(controlPoints, true, 'catmullrom', 0.45)` builds a genuinely closed smooth loop.
  - In `getFrame(s)`, when `closed === true`, wrap `s` modulo `totalLength` (`((s % totalLength) + totalLength) % totalLength`), and wrap bank smoothing indices modulo `lutCount`.
  - `buildEndlessControlPoints(4000)` produces a wide, scenic, non-self-intersecting closed oval/clover circuit with gentle elevation waves (so `s = 0` and `s = 4000` match cleanly in position, tangent, right, up, and elevation).
- **Seamless Biome Sky/Fog Blend at Wrap (`src/levels/journey-world.ts`):**
  - When `isEndless === true`, `getBlendedAtmosphere(s)` blends the final `90m` of segment `7` (`snow`, night) smoothly into segment `0` (`delhi`, morning), so crossing the lap arch never pops sky or fog color!
  - All 8 road strips, flanks, and ocean flanks join cleanly around `s = 0` / `s = trackLength` with `RUNOUT_LENGTH = 0` for Endless mode.
  - The final arch at `s = 0` / `trackLength` serves as the **`LAP` gate** (rather than a stopping finish arch).
- **Endless Gameplay Rules (`src/main.ts`):**
  - **3 Hearts (`❤️❤️❤️`)** displayed compactly on the HUD during Endless runs (only hidden in Story levels 1–3).
  - On collision (after Shield is consumed): lose 1 heart, grant `2.0s` invulnerability + smash/clear the struck vehicle/obstacle (unless `'wall'`) + short hitshake + `CRASH! 2 LEFT` toast — **no full stop/respawn**, keeping the flow exhilarating! When hearts hit `0`, trigger **Endless Game Over** summary card (distance `km`, `lap`, `score`, `bottles`, `+₹ Cash`, mission progress, best distance/score).
  - **Lap Wrap (zero hitch):** When `state.s >= world.trackLength`:
    - `state.s -= world.trackLength`
    - `state.lap += 1`
    - `state.lapSpeedBonus = Math.min(12, (state.lap - 1) * 2.2)` (applied smoothly to cruise/ramp/nitro speeds)
    - Call `world.resetCollectibles()`, `world.resetTraffic()`, `world.resetRampsFrom(0)` so the next lap is fresh and packed with bottles, power-ups, ramps, and moving traffic!
    - Also offset `state.checkpointS` back to `0` and trigger `audio.lap()`, `+500` score, immediate **`+200 ₹` lap bonus** saved straight to wallet (no duplicate Game Over lap payout), and toast `LAP ${state.lap}! +₹200`.
  - **Monotonic Distance & Records:** Track `state.totalDistance += dsMove`; persist `dilli_himalaya_endless_best_dist_v1` and `dilli_himalaya_endless_best_score_v1`.
  - **URL Support:** `?lvl=4&s=<meters>` works identically for deterministic browser verification.

### 5.4 Story Mode: "Rescue Meera" (Zombies & South-Cinema Villains)
Applied seamlessly across Story Levels 1–3 (`isEndless === false`):
- **Narrative Arc (Mass Cinema Hinglish beats):**
  - **Act 1 (`LVL 1` — Dilli to Himalaya):** Villain **Don Bhairava** kidnaps **Meera** from Delhi. Race past **Zombie** road-blockers and weaken **Bhoot Biker** (Act 1 Lieutenant) on the Himalayan ascent.
  - **Act 2 (`LVL 2` — Thar to Monsoon):** Follow Meera's trail through desert & stormy ghats, fighting **Monsoon Zombies** and **Chakra Don** (Act 2 Lieutenant).
  - **Final Act (`LVL 3` — Grand Bharat):** Full-India grand showdown against **Don Bhairava** himself in his spiked black Monster SUV; K.O. him and reach **Meera** waiting safely by the Rescue Arch!
- **Sculpted Zombie Road-Blockers (`createZombie()`, `obs.type === 'zombie'`):**
  - Hunched tattered silhouette, glowing emerald/crimson eyes, raised swaying arms; animated sway in `world.update()`.
  - Can be dodged, jumped over (`ZOMBIE LEAP! +180`), **horn-scattered** (`SIDE ZOMBIE!`), or **Nitro-smashed** (`ZOMBIE K.O.! +200` + emerald burst + boss damage when boss is active!).
- **Progressive South-Cinema Villain Boss Battle:**
  - Appears racing ~`26m` ahead of the player during the **final biome stretch** of each Story Level (with a sleek red/gold **Boss HP Bar** sliding down under the biome pill!).
  - Sculpted **Armored Monster SUV** with spiked front bullbar, crimson roof beacon, twin glowing headlights, and intimidating black/gold livery.
  - **Slowly weakened during the chase:** hitting **Boost Ramps**, **Nitro-ramming**, **passing close**, or **collecting bottles / smashing zombies** during the boss phase fires **energy/shock hits** (`-8%` to `-22%` HP) with dramatic micro hitstop/flash, `BOSS HIT!` SFX, and taunts at `66%` / `33%` / `0% K.O.!`.
  - Reaching `0%` triggers a **dramatic explosion burst + slow-mo hit (`0.35s`) + `+₹300` Boss Bounty** before crossing the Finish Rescue Arch!
- **Non-blocking Mass Cinema Dialogue Banner:**
  - Compact top-mid cinematic subtitle pill (character name + 1-line Hinglish punchline, auto-dismisses in `2.8s`, never blocks drag/steer touch controls!).
- **Rescue Figure (`createMeera()`):**
  - Stylized waving figure in vibrant saffron-gold standing safely right beside the final Story Finish Rescue Arch, bursting with celebration confetti on arrival.

## 6. What's Left to the Builder
- Exact canvas texture styling for `SHARMA DHABA · CHAI` awning/signboard and exact triangle spacing for prayer flags.
- Minor numeric tuning of mission targets/rewards and raindrop droplet SVG/CSS positions so `430×800` portrait feels balanced and readable.
- Exact closed-circuit oval/clover shape parameters so the track has fun sweeping turns without self-intersection or steep kinks.
- Reusing existing particle buffer and `InstancedMesh` patterns wherever practical.

## 7. Verification Plan
1. `npm run build` (`tsc --noEmit && vite build`) passes with `0` errors.
2. Browser verification (`430×800` portrait, `ULTRA` mode, `0` console/WebGL errors):
   - `http://localhost:8787/` — verify clean Title Screen with 4 compact level pills (`LVL 1`, `LVL 2`, `LVL 3`, `∞ LOOP`), compact `GARAGE` pill with `₹`, rider scarf, and `SHARMA DHABA · CHAI` visible ahead on Delhi shoulder.
   - `GARAGE` modal open — verify Upgrade cards (`Engine`, `Magnet`, `Nitro`), tier pips, and 3 active Run Missions render cleanly without overflow.
   - `http://localhost:8787/?lvl=4&s=3985` — verify Endless Loop wrap seam (Snow Pass flowing cleanly back into Delhi with no black gap or harsh seam, `∞` HUD hearts visible).
   - `http://localhost:8787/?lvl=1&s=1950` — verify Himalayan prayer flags strung across the mountain pass.
   - `http://localhost:8787/?lvl=2&s=1460` — verify Monsoon raindrop lens vignette looks moody and clear without obstructing the road.
3. Commit, push to `origin/main`, confirm Vercel production deployment reaches `READY`, and share live URL `https://snow-bike-ultra.vercel.app`.
