import test from 'node:test';
import assert from 'node:assert/strict';

// Mock localStorage before importing Progression
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
  clear: () => { store.clear(); },
  key: (i: number) => Array.from(store.keys())[i] ?? null,
  get length() { return store.size; }
};

import { VEHICLE_DEFS, HERO_DEFS, getVehicleDef, getHeroDef } from '../src/entities/Roster.ts';
import { Progression, MAX_UPGRADE_TIER } from '../src/engine/Progression.ts';

test('Roster defines 6 valid vehicles and 5 valid original heroes', () => {
  assert.equal(VEHICLE_DEFS.length, 6);
  assert.equal(HERO_DEFS.length, 5);
  assert.equal(getVehicleDef('sport_bike').price, 0);
  assert.equal(getHeroDef('rider').price, 0);
  assert.equal(getVehicleDef('hover_disk').ignoresPuddles, true);
  assert.equal(getHeroDef('kavach').startShield, true);
  for (const v of VEHICLE_DEFS) {
    assert.ok(v.stats.speed >= 1 && v.stats.speed <= 10);
    assert.ok(v.stats.handling >= 1 && v.stats.handling <= 10);
    assert.ok(v.stats.jump >= 1 && v.stats.jump <= 10);
    assert.ok(v.stats.armor >= 1 && v.stats.armor <= 10);
  }
  for (const h of HERO_DEFS) {
    assert.ok(h.strikeMult >= 1);
    assert.ok(h.jumpMult >= 1);
    assert.ok(h.superMult >= 1);
    assert.equal(h.slashColor.length, 3);
  }
});

test('Progression migrates legacy cash and survives corrupt JSON', () => {
  store.clear();
  store.set('dilli_himalaya_cash_v1', '1250');
  store.set('dilli_himalaya_upgrades_v1', '{broken');
  store.set('dilli_himalaya_missions_v1', 'not-an-array');
  const p = new Progression();
  assert.equal(p.cash, 1250);
  assert.equal(p.upgrades.engine, 0);
  assert.equal(p.upgrades.armor, 0);
  assert.equal(p.missions.length, 4);
  assert.equal(p.isVehicleUnlocked('sport_bike'), true);
  assert.equal(p.isHeroUnlocked('rider'), true);
  assert.equal(p.isVehicleUnlocked('cycle'), false);
});

test('Progression guards double-spend, locked equip, and unlocks correctly', () => {
  store.clear();
  const p = new Progression();
  p.addCash(300);
  assert.equal(p.equipVehicle('cycle'), false); // locked
  assert.equal(p.selectedVehicle, 'sport_bike');
  assert.equal(p.buyVehicle('dustbin'), false); // costs 600
  assert.equal(p.cash, 300);
  assert.equal(p.buyVehicle('cycle'), true); // costs 250
  assert.equal(p.cash, 50);
  assert.equal(p.buyVehicle('cycle'), false); // already unlocked, no double-spend
  assert.equal(p.cash, 50);
  assert.equal(p.selectedVehicle, 'cycle');

  p.addCash(1000);
  assert.equal(p.buyHero('vajra'), true); // costs 900
  assert.equal(p.selectedHero, 'vajra');
  assert.equal(p.cash, 150);
  assert.equal(p.buyHero('vajra'), false);
  assert.equal(p.cash, 150);
  assert.equal(p.equipHero('toofan'), false);
});

test('Progression armor tier, Endless hearts, combo grace, and 4 missions work', () => {
  store.clear();
  const p = new Progression();
  assert.equal(MAX_UPGRADE_TIER, 4);
  assert.equal(p.getEndlessHearts(6), 3);
  assert.equal(p.getEndlessHearts(9), 4);
  assert.ok(p.getComboGrace(6) >= 1.19 && p.getComboGrace(6) <= 1.25);

  p.addCash(10000);
  assert.equal(p.buyUpgrade('armor'), true);
  assert.equal(p.buyUpgrade('armor'), true);
  assert.equal(p.buyUpgrade('armor'), true);
  assert.equal(p.upgrades.armor, 3);
  assert.equal(p.getEndlessHearts(4), 4);
  assert.ok(p.getComboGrace(8) >= 2.1);

  assert.equal(p.buyUpgrade('armor'), true);
  assert.equal(p.upgrades.armor, 4);
  assert.equal(p.buyUpgrade('armor'), false); // maxed

  const before = p.cash;
  const completed = p.recordEvent('coins', 50);
  assert.ok(completed.length >= 1);
  assert.ok(p.cash > before);

  const enemyDone = p.recordEvent('enemies', 5);
  assert.ok(enemyDone.length >= 1);
});
