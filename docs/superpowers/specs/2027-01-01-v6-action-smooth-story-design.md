# Dilli to Himalaya — v6 Design Doc: Story Clarity, 60fps Smoothness, Zero-Reload Acts & Active Combat

**Date:** 2027-01-01
**Repo:** `/home/antigravity/saucer-slide-studio` (branch `main`, live at https://snow-bike-ultra.vercel.app)

## Goals (Directly Fixing All 6 Player Pain Points)
1. **Unmistakable Story Clarity:** Add a crisp 1-screen **Mass-Cinema Story Briefing** right inside the Title / Act transition card showing: **Don Bhairava kidnapped Meera**, the exact **Act objective**, and the **Act Boss**, plus a compact `STORY` button on Title to revisit anytime.
2. **Instant Zero-Reload Act Switching:** Replace `window.location.href` reloads in `main.ts` with in-memory `switchLevel(id)` that keeps `renderer`, `composer`, `textures`, `sky`, `player`, and `audio` alive — swapping only `world.group` in `<250ms` with zero white reload or texture re-fetch!
3. **60fps Zero-GC Smoothness Overhaul:**
   - Add zero-allocation `TrackSpline.getFrameInto(s, out)` & `place(obj, s, x, y)` using reusable scratch vectors/matrices (eliminating dozens of `new Vector3()`/`Matrix4()` per frame).
   - Add zero-allocation cached `Color` blending in `getBlendedAtmosphere(s)`.
   - Distance-cull `world.update()` (`|s - playerS| < 160`) so off-screen bottles, power-ups, and zombies skip per-frame work.
   - Tune `Renderer.ts`: cap DPR cleanly (`1.75` ultra / `1.25` high) and tighten `sunLight` shadow frustum (`sd = 36`, `1024×1024` ultra-crisp PCF shadows — sharper *and* ~4× faster fill-rate on mobile!).
4. **Progressive Distance Speed Curve:** Scale Story cruise/ramp/nitro speeds smoothly by `+0 → +11 m/s` from start to finish of every Act (plus visible `SPEED UP!` milestone toasts at 35% / 70% progress and stronger FOV kick) so every Act builds genuine climax intensity.
5. **Subway Surfers / Spider-Man Unlimited Action Loop:**
   - **DUCK / SLIDE (`↓` swipe down / `S` / `ArrowDown` / thumb button)** to slide underneath low **Overhead Barrier / Laser Gates (`obs.type = 'overhead'`)**!
   - **ACTIVE `STRIKE` (`⚔️` thumb button / `F` / `X` / tap enemy side)** — flying shock-slash arc around the bike with **hitstop freeze (`0.045s`)**, camera punch, and glowing slash ring that **knocks out nearby Zombies**, **destroys Boss Bombs**, and **blasts energy shock hits into the Boss SUV**!
   - **Dense Action Rhythm:** Add additional **Overhead Slide Gates** and **Zombie Ambush pairs** across every biome so players always have Jump ↑ / Slide ↓ / Strike ⚔️ / Steer ←→ decisions every ~40–65m with zero boring empty stretches.
6. **Interactive Boss Counter-Attacks:**
   - Active Boss SUV periodically **drops glowing red Hazard Bomb Barrels** ahead in the player's lane with a pulsing ground telegraph ring (`type = 'bomb'`, dodgeable, jumpable, or **destroyable via `STRIKE ⚔️`**!).
   - Periodically opens a **`STRIKE NOW!` weak-point window** (`beaconMat` pulses bright gold/cyan + boss bar flashes `STRIKE!`), rewarding timely `STRIKE` or `Nitro` hits with **`-22 HP` critical hits** and dramatic spark/slow-mo bursts!

## Non-Goals
- No backend or new npm dependencies; zero runtime CDN deps.
- Preserve existing `localStorage` keys (cash, upgrades, missions, best times/scores/stars, livery).
