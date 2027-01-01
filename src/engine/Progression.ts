export type UpgradeId = 'engine' | 'magnet' | 'nitro';
export type MissionKind = 'bottles' | 'nearMiss' | 'ramps';

export interface UpgradesState {
  engine: number;
  magnet: number;
  nitro: number;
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
const MISSIONS_KEY = 'dilli_himalaya_missions_v1';

export const UPGRADE_COSTS: Record<UpgradeId, readonly number[]> = {
  engine: [350, 750, 1400],
  magnet: [300, 650, 1200],
  nitro: [300, 650, 1200]
};

export const MAX_UPGRADE_TIER = 3;

function clampTier(val: unknown): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : 0;
  return Math.max(0, Math.min(MAX_UPGRADE_TIER, n));
}

function buildMissionFor(kind: MissionKind, tier: number, progress = 0): MissionSlot {
  const safeTier = Math.max(0, Math.floor(tier));
  if (kind === 'bottles') {
    const target = 20 + safeTier * 20;
    const reward = 180 + safeTier * 90;
    return { kind, tier: safeTier, progress: Math.max(0, Math.min(target, progress)), target, reward, label: `Collect ${target} Bottles` };
  }
  if (kind === 'nearMiss') {
    const target = 2 + safeTier * 2;
    const reward = 200 + safeTier * 100;
    return { kind, tier: safeTier, progress: Math.max(0, Math.min(target, progress)), target, reward, label: `${target} Close Calls` };
  }
  const target = 3 + safeTier * 3;
  const reward = 200 + safeTier * 100;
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
  public upgrades: UpgradesState = { engine: 0, magnet: 0, nitro: 0 };
  public missions: MissionSlot[] = [
    buildMissionFor('bottles', 0, 0),
    buildMissionFor('nearMiss', 0, 0),
    buildMissionFor('ramps', 0, 0)
  ];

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
          nitro: clampTier(u.nitro)
        };
      }
    } catch {
      this.upgrades = { engine: 0, magnet: 0, nitro: 0 };
    }

    const kinds: MissionKind[] = ['bottles', 'nearMiss', 'ramps'];
    try {
      const rawM = safeRead(MISSIONS_KEY);
      if (rawM) {
        const arr = JSON.parse(rawM) as Array<Partial<MissionSlot>>;
        if (Array.isArray(arr)) {
          this.missions = kinds.map((kind) => {
            const match = arr.find((m) => m && m.kind === kind);
            const tier = typeof match?.tier === 'number' && Number.isFinite(match.tier) ? Math.max(0, Math.floor(match.tier)) : 0;
            const prog = typeof match?.progress === 'number' && Number.isFinite(match.progress) ? Math.max(0, Math.floor(match.progress)) : 0;
            return buildMissionFor(kind, tier, prog);
          });
        }
      }
    } catch {
      this.missions = kinds.map((k) => buildMissionFor(k, 0, 0));
    }
  }

  public save(): void {
    safeWrite(CASH_KEY, String(Math.max(0, Math.floor(this.cash))));
    safeWrite(UPGRADES_KEY, JSON.stringify(this.upgrades));
    safeWrite(
      MISSIONS_KEY,
      JSON.stringify(this.missions.map((m) => ({ kind: m.kind, tier: m.tier, progress: m.progress })))
    );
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
        // Update loop reference if overflow hits another tier
        if (overflow < next.target) break;
      }
      break;
    }
    if (completed.length > 0) this.save();
    return completed;
  }

  public getSpeedBonus(): number {
    return this.upgrades.engine * 1.0; // gentle +1.0 m/s per tier (+3.0 max)
  }

  public getMagnetDuration(): number {
    return [7, 9, 11, 13.5][this.upgrades.magnet] ?? 7;
  }

  public getStartingNitro(): number {
    return [35, 50, 65, 80][this.upgrades.nitro] ?? 35;
  }

  public getNitroChargeMult(): number {
    return [1.0, 1.18, 1.36, 1.55][this.upgrades.nitro] ?? 1.0;
  }
}
