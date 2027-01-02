import {
  VEHICLE_DEFS,
  HERO_DEFS,
  getVehicleDef,
  getHeroDef,
  type VehicleId,
  type HeroId
} from '../entities/Roster.ts';

export type UpgradeId = 'engine' | 'magnet' | 'nitro' | 'armor';
export type MissionKind = 'coins' | 'enemies' | 'nearMiss' | 'ramps';

export interface UpgradesState {
  engine: number;
  magnet: number;
  nitro: number;
  armor: number;
}

export interface MissionSlot {
  kind: MissionKind;
  tier: number;
  progress: number;
  target: number;
  reward: number;
  label: string;
}

export interface MissionCompletedEvent {
  kind: MissionKind;
  reward: number;
  newMission: MissionSlot;
}

const CASH_KEY = 'dilli_himalaya_cash_v1';
const UPGRADES_KEY = 'dilli_himalaya_upgrades_v1';
const MISSIONS_KEY = 'dilli_himalaya_missions_v2';
const VEHICLES_KEY = 'dilli_himalaya_vehicles_v7';
const HEROES_KEY = 'dilli_himalaya_heroes_v7';
const SEL_VEHICLE_KEY = 'dilli_himalaya_sel_vehicle_v7';
const SEL_HERO_KEY = 'dilli_himalaya_sel_hero_v7';

export const UPGRADE_COSTS: Record<UpgradeId, readonly number[]> = {
  engine: [300, 700, 1300, 2200],
  magnet: [260, 600, 1100, 1900],
  nitro: [260, 600, 1100, 1900],
  armor: [320, 720, 1350, 2300]
};

export const MAX_UPGRADE_TIER = 4;

const MISSION_KINDS: readonly MissionKind[] = ['coins', 'enemies', 'nearMiss', 'ramps'];

function clampTier(val: unknown): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : 0;
  return Math.max(0, Math.min(MAX_UPGRADE_TIER, n));
}

function buildMissionFor(kind: MissionKind, tier: number, progress = 0): MissionSlot {
  const safeTier = Math.max(0, Math.floor(tier));
  if (kind === 'coins') {
    const target = 40 + safeTier * 40;
    const reward = 160 + safeTier * 80;
    return { kind, tier: safeTier, progress: Math.max(0, Math.min(target, progress)), target, reward, label: `Collect ${target} Coins` };
  }
  if (kind === 'enemies') {
    const target = 4 + safeTier * 4;
    const reward = 200 + safeTier * 100;
    return { kind, tier: safeTier, progress: Math.max(0, Math.min(target, progress)), target, reward, label: `Defeat ${target} Enemies` };
  }
  if (kind === 'nearMiss') {
    const target = 2 + safeTier * 2;
    const reward = 190 + safeTier * 95;
    return { kind, tier: safeTier, progress: Math.max(0, Math.min(target, progress)), target, reward, label: `${target} Close Calls` };
  }
  const target = 3 + safeTier * 3;
  const reward = 190 + safeTier * 95;
  return { kind, tier: safeTier, progress: Math.max(0, Math.min(target, progress)), target, reward, label: `Hit ${target} Ramps` };
}

function safeRead(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    // ignore storage quota errors
  }
}

export class Progression {
  public cash = 0;
  public upgrades: UpgradesState = { engine: 0, magnet: 0, nitro: 0, armor: 0 };
  public unlockedVehicles: VehicleId[] = ['sport_bike'];
  public unlockedHeroes: HeroId[] = ['rider'];
  public selectedVehicle: VehicleId = 'sport_bike';
  public selectedHero: HeroId = 'rider';
  public missions: MissionSlot[] = MISSION_KINDS.map((k) => buildMissionFor(k, 0, 0));

  constructor() {
    this.load();
  }

  public load(): void {
    const rawCash = safeRead(CASH_KEY);
    const parsedCash = rawCash !== null ? Number(rawCash) : 0;
    this.cash = Number.isFinite(parsedCash) && parsedCash >= 0 ? Math.floor(parsedCash) : 0;

    try {
      const rawUp = safeRead(UPGRADES_KEY);
      if (rawUp) {
        const u = JSON.parse(rawUp) as Partial<UpgradesState>;
        this.upgrades = {
          engine: clampTier(u.engine),
          magnet: clampTier(u.magnet),
          nitro: clampTier(u.nitro),
          armor: clampTier(u.armor)
        };
      } else {
        this.upgrades = { engine: 0, magnet: 0, nitro: 0, armor: 0 };
      }
    } catch {
      this.upgrades = { engine: 0, magnet: 0, nitro: 0, armor: 0 };
    }

    try {
      const rawV = safeRead(VEHICLES_KEY);
      const validIds = new Set(VEHICLE_DEFS.map((v) => v.id));
      const arr = rawV ? (JSON.parse(rawV) as unknown[]) : [];
      const cleaned = Array.isArray(arr)
        ? (arr.filter((id): id is VehicleId => typeof id === 'string' && validIds.has(id as VehicleId)))
        : [];
      this.unlockedVehicles = Array.from(new Set<VehicleId>(['sport_bike', ...cleaned]));
    } catch {
      this.unlockedVehicles = ['sport_bike'];
    }

    try {
      const rawH = safeRead(HEROES_KEY);
      const validIds = new Set(HERO_DEFS.map((h) => h.id));
      const arr = rawH ? (JSON.parse(rawH) as unknown[]) : [];
      const cleaned = Array.isArray(arr)
        ? (arr.filter((id): id is HeroId => typeof id === 'string' && validIds.has(id as HeroId)))
        : [];
      this.unlockedHeroes = Array.from(new Set<HeroId>(['rider', ...cleaned]));
    } catch {
      this.unlockedHeroes = ['rider'];
    }

    const selV = safeRead(SEL_VEHICLE_KEY) as VehicleId | null;
    this.selectedVehicle = selV && this.unlockedVehicles.includes(selV) ? selV : 'sport_bike';
    const selH = safeRead(SEL_HERO_KEY) as HeroId | null;
    this.selectedHero = selH && this.unlockedHeroes.includes(selH) ? selH : 'rider';

    try {
      const rawM = safeRead(MISSIONS_KEY);
      if (rawM) {
        const arr = JSON.parse(rawM) as Array<Partial<MissionSlot>>;
        if (Array.isArray(arr)) {
          this.missions = MISSION_KINDS.map((kind) => {
            const match = arr.find((m) => m && m.kind === kind);
            const tier = typeof match?.tier === 'number' && Number.isFinite(match.tier) ? Math.max(0, Math.floor(match.tier)) : 0;
            const prog = typeof match?.progress === 'number' && Number.isFinite(match.progress) ? Math.max(0, Math.floor(match.progress)) : 0;
            return buildMissionFor(kind, tier, prog);
          });
        } else {
          this.missions = MISSION_KINDS.map((k) => buildMissionFor(k, 0, 0));
        }
      }
    } catch {
      this.missions = MISSION_KINDS.map((k) => buildMissionFor(k, 0, 0));
    }
  }

  public save(): void {
    safeWrite(CASH_KEY, String(Math.max(0, Math.floor(this.cash))));
    safeWrite(UPGRADES_KEY, JSON.stringify(this.upgrades));
    safeWrite(VEHICLES_KEY, JSON.stringify(this.unlockedVehicles));
    safeWrite(HEROES_KEY, JSON.stringify(this.unlockedHeroes));
    safeWrite(SEL_VEHICLE_KEY, this.selectedVehicle);
    safeWrite(SEL_HERO_KEY, this.selectedHero);
    safeWrite(
      MISSIONS_KEY,
      JSON.stringify(this.missions.map((m) => ({ kind: m.kind, tier: m.tier, progress: m.progress })))
    );
  }

  public isVehicleUnlocked(id: VehicleId): boolean {
    return this.unlockedVehicles.includes(id);
  }

  public buyVehicle(id: VehicleId): boolean {
    if (this.isVehicleUnlocked(id)) return false;
    const def = getVehicleDef(id);
    if (this.cash < def.price) return false;
    this.cash -= def.price;
    this.unlockedVehicles.push(id);
    this.selectedVehicle = id;
    this.save();
    return true;
  }

  public equipVehicle(id: VehicleId): boolean {
    if (!this.isVehicleUnlocked(id)) return false;
    this.selectedVehicle = id;
    this.save();
    return true;
  }

  public isHeroUnlocked(id: HeroId): boolean {
    return this.unlockedHeroes.includes(id);
  }

  public buyHero(id: HeroId): boolean {
    if (this.isHeroUnlocked(id)) return false;
    const def = getHeroDef(id);
    if (this.cash < def.price) return false;
    this.cash -= def.price;
    this.unlockedHeroes.push(id);
    this.selectedHero = id;
    this.save();
    return true;
  }

  public equipHero(id: HeroId): boolean {
    if (!this.isHeroUnlocked(id)) return false;
    this.selectedHero = id;
    this.save();
    return true;
  }

  public getUpgradeCost(id: UpgradeId): number | null {
    const tier = this.upgrades[id];
    if (tier >= MAX_UPGRADE_TIER) return null;
    return UPGRADE_COSTS[id][tier];
  }

  public buyUpgrade(id: UpgradeId): boolean {
    const cost = this.getUpgradeCost(id);
    if (cost === null || this.cash < cost) return false;
    this.cash -= cost;
    this.upgrades[id] = Math.min(MAX_UPGRADE_TIER, this.upgrades[id] + 1);
    this.save();
    return true;
  }

  public addCash(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.cash += Math.floor(amount);
    this.save();
  }

  public recordEvent(kind: MissionKind, delta = 1): MissionCompletedEvent[] {
    if (!Number.isFinite(delta) || delta <= 0) return [];
    const completed: MissionCompletedEvent[] = [];
    for (let i = 0; i < this.missions.length; i++) {
      const m = this.missions[i];
      if (m.kind !== kind) continue;
      m.progress += Math.floor(delta);
      while (m.progress >= m.target) {
        const overflow = m.progress - m.target;
        const reward = m.reward;
        this.cash += reward;
        const next = buildMissionFor(kind, m.tier + 1, overflow);
        this.missions[i] = next;
        completed.push({ kind, reward, newMission: next });
        if (overflow < next.target) break;
      }
      break;
    }
    if (completed.length > 0) this.save();
    return completed;
  }

  public getSpeedBonus(vehicleSpeed = 7): number {
    return this.upgrades.engine * 0.9 + (vehicleSpeed - 7) * 0.55;
  }

  public getHandlingBonus(vehicleHandling = 7): number {
    return 1 + (vehicleHandling - 7) * 0.06;
  }

  public getJumpBonus(vehicleJump = 7, heroJumpMult = 1): number {
    return (1 + (vehicleJump - 7) * 0.035) * heroJumpMult;
  }

  public getMagnetDuration(): number {
    return [7, 9, 11, 13.5, 16][this.upgrades.magnet] ?? 7;
  }

  public getStartingNitro(): number {
    return [35, 50, 65, 80, 95][this.upgrades.nitro] ?? 35;
  }

  public getNitroChargeMult(): number {
    return [1.0, 1.18, 1.36, 1.55, 1.75][this.upgrades.nitro] ?? 1.0;
  }

  public getArmorRating(vehicleArmor = 6): number {
    return vehicleArmor + this.upgrades.armor * 0.85;
  }

  public getEndlessHearts(vehicleArmor = 6): number {
    return vehicleArmor >= 9 || this.upgrades.armor >= 3 ? 4 : 3;
  }

  public getComboGrace(vehicleArmor = 6): number {
    return Math.min(2.4, 1.2 + Math.max(0, this.upgrades.armor * 0.28 + (vehicleArmor - 6) * 0.05));
  }

  public getInvulnBonus(): number {
    return this.upgrades.armor * 0.22;
  }

  public getActiveVehicle(): VehicleId {
    return this.selectedVehicle;
  }

  public getActiveHero(): HeroId {
    return this.selectedHero;
  }
}
