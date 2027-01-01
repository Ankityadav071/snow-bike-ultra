# Dilli to Himalaya v5 Implementation Plan (Updated with Story Mode)

> **For agentic workers:** Native execution in-session, verified task-by-task with Node checks, `npm run build`, and `430×800` portrait browser verification.

**Goal:** Build v5 combining **South-cinema Story Mode ("Rescue Meera": zombies, progressive boss battles, mass Hinglish dialogues, rescue ending)**, **riding feel** (fluttering scarf, Monsoon raindrop lens vignette, close-call sparks, `SHARMA DHABA · CHAI` stalls, Himalayan prayer flags, road warning strips, economy/boss SFX), **persistent progression** (`₹` Cash, 3-tier Garage upgrades, 3 cumulative auto-claiming Missions), and **seamless `∞ LOOP` Endless Mode** (closed 8-biome circuit, 3 Hearts, `+₹200` lap bonus).

**Spec:** [2027-01-01-v5-roadtrip-endless-design.md](../specs/2027-01-01-v5-roadtrip-endless-design.md)

## Tasks
1. **Create `src/engine/Progression.ts`** (safe `localStorage` cash wallet, 3-tier `engine`/`magnet`/`nitro` upgrades, 3 independent cumulative auto-claiming missions `bottles`/`nearMiss`/`ramps` + Node unit verification).
2. **Update `src/track/TrackSpline.ts`** (optional `closed = false` looping spline + circular bank smoothing + Node continuity check).
3. **Update `src/engine/AudioEngine.ts` & `src/entities/Player.ts`** (add `cash()`, `upgrade()`, `lap()`, `bossHit()`, `bossKO()`, `zombieSmash()` SFX + speed-reactive fluttering rider scarf).
4. **Update `src/levels/journey-world.ts`** (`LevelId = 1 | 2 | 3 | 4`, closed `buildEndlessControlPoints(4000)`, seamless Snow→Delhi atmosphere wrap blend, `createChaiDhaba()`, `createPrayerFlags()`, painted warning strips, `createZombie()` swaying enemies, `createBossSUV()` South-cinema Monster SUV, `createMeera()` rescue figure).
5. **Update `src/ui/HUD.ts` & `src/ui/style.css`** (4 compact level pills `LVL 1 | LVL 2 | LVL 3 | ∞ LOOP`, `GARAGE` pill + modal, Monsoon raindrop lens vignette, **Boss HP Bar**, **non-blocking Mass Cinema Dialogue Banner**, Endless `❤️❤️❤️` / `LAP` / `KM` bar, Finish/Game Over `₹` cash + Meera Rescued ending).
6. **Update `src/main.ts`** (wire Progression, upgrades across all modes, cumulative auto-claiming missions, close-call sparks, stronger Monsoon wet spray, Story Act boss phase with progressive HP drain + K.O. slow-mo blast + `₹300` bounty, zombie Nitro-smash/horn-scatter, Endless 3-heart survival + zero-hitch lap wrap).
7. **Build (`npm run build`), verify in `430×800` portrait browser (`ULTRA`, `0` console/WebGL errors), commit/push `origin/main`, confirm Vercel `READY`.**
