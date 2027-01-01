import * as THREE from 'three';
import type { ParticleSystem } from '../engine/ParticleSystem';
import type { AudioEngine } from '../engine/AudioEngine';
import type { SkySystem } from '../engine/SkyShader';
import { DelhiVoice } from '../delhi/DelhiVoice';
import { buildEmpireWorld, type EmpireTextures, type EmpireWorld } from './EmpireWorld';
import {
  BLENDS,
  CUSTOMER_PROFILES,
  findBlend,
  getBlend,
  INGREDIENT_META,
  INITIAL_UPGRADES,
  loadEmpireSave,
  ORDER_TEMPLATES,
  persistEmpireSave,
  REP_TITLES
} from './recipes';
import type {
  CropType,
  CustomerOrder,
  EmpireHUDState,
  EmpireSave,
  IngredientId,
  InteractPrompt,
  ShopUpgrade
} from './types';

export interface EmpireCallbacks {
  onHUD(state: EmpireHUDState): void;
  onToast(msg: string, kind: 'boost' | 'checkpoint' | 'crash' | 'bonus' | 'water', dur?: number): void;
  onCaption(text: string): void;
  onOpenPanel(panel: 'mix' | 'mandi' | 'phone' | 'map' | 'msgs'): void;
  onOrdersChanged(orders: CustomerOrder[]): void;
}

export class EmpireGame {
  public readonly world: EmpireWorld;
  public readonly save: EmpireSave;
  public readonly orders: CustomerOrder[] = [];
  public readonly voice: DelhiVoice;

  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly sky: SkySystem;
  private readonly particles: ParticleSystem;
  private readonly audio: AudioEngine;
  private readonly cb: EmpireCallbacks;

  private px = 0;
  private pz = 4.2;     // Start inside Dilli Chai Lab facing the street or kettle
  private yaw = Math.PI; // Looking toward kettle/back wall initially, turn to step outside!
  private pitch = -0.06;
  private camMode: 'fps' | 'tps' = 'fps';
  private speedMode: 'walk' | 'board' = 'walk';
  private currentPrompt: InteractPrompt | null = null;
  private activeTargetId: string | null = null;
  private orderTimer = 10;
  private saveTick = 0;
  private bobPhase = 0;

  // Player avatar mesh for 3rd-person mode
  public readonly avatar = new THREE.Group();

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    tex: EmpireTextures,
    sky: SkySystem,
    particles: ParticleSystem,
    audio: AudioEngine,
    cb: EmpireCallbacks
  ) {
    this.scene = scene;
    this.renderer = renderer;
    this.sky = sky;
    this.particles = particles;
    this.audio = audio;
    this.cb = cb;

    this.save = loadEmpireSave();
    this.voice = new DelhiVoice((text) => cb.onCaption(text));
    this.world = buildEmpireWorld(tex, sky.sunDirection);
    this.syncUpgradesToWorld();
    this.buildAvatar();

    // Seed 2 lively starter orders immediately so gameplay clicks in seconds!
    this.spawnOrder('rohan', 'assam_adrak', 2);
    this.spawnOrder('priya', 'assam_plain', 2);
  }

  private buildAvatar(): void {
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.24, 0.56, 6, 10),
      new THREE.MeshStandardMaterial({ color: '#0f5ec4', roughness: 0.5 })
    );
    body.position.y = 1.05; body.castShadow = true; this.avatar.add(body);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#f0f4f8', roughness: 0.25 })
    );
    head.position.y = 1.65; head.castShadow = true; this.avatar.add(head);
    this.avatar.visible = false;
  }

  public activate(): void {
    this.applyWeather();
    this.px = 0.0; this.pz = 5.6; this.yaw = 0.05; this.pitch = -0.02;
    this.voice.trigger('start', true);
    this.cb.onOrdersChanged(this.orders);
  }

  public setMuted(m: boolean): void { this.voice.setMuted(m); }

  public toggleWeather(): 'sunny' | 'barish' {
    this.save.weather = this.save.weather === 'sunny' ? 'barish' : 'sunny';
    this.applyWeather();
    this.voice.trigger(this.save.weather === 'barish' ? 'rain' : 'sunny', true);
    this.cb.onToast(this.save.weather === 'barish' ? 'MONSOON BAARISH!' : 'DHUP NIKAL AAYI!', 'water', 1.1);
    persistEmpireSave(this.save);
    return this.save.weather;
  }

  public toggleCamera(): 'fps' | 'tps' {
    this.camMode = this.camMode === 'fps' ? 'tps' : 'fps';
    this.avatar.visible = this.camMode === 'tps';
    this.cb.onToast(this.camMode === 'fps' ? 'FIRST PERSON' : 'THIRD PERSON', 'checkpoint', 0.7);
    return this.camMode;
  }

  public toggleBoard(): 'walk' | 'board' {
    if (!this.save.upgrades.skateboard) {
      this.cb.onToast('BUY CRUISER BOARD IN PHONE!', 'crash', 1.0);
      return 'walk';
    }
    this.speedMode = this.speedMode === 'walk' ? 'board' : 'walk';
    this.cb.onToast(this.speedMode === 'board' ? 'CRUISER ON!' : 'WALK MODE', 'boost', 0.7);
    return this.speedMode;
  }

  private applyWeather(): void {
    const isRain = this.save.weather === 'barish';
    this.world.setWeather(this.save.weather);
    if (isRain) {
      this.scene.environment = this.sky.setTheme('night-express', this.renderer);
      this.scene.fog = new THREE.FogExp2('#1c2a3a', 0.011);
      this.particles.setAtmosphereMode('rain');
    } else {
      this.scene.environment = this.sky.setTheme('indian-subway', this.renderer);
      this.scene.fog = new THREE.FogExp2('#c6b49d', 0.0085);
      this.particles.setAtmosphereMode('none');
    }
  }

  private syncUpgradesToWorld(): void {
    this.world.planters[3].unlocked = this.save.upgrades.pot_4;
    this.world.planters[4].unlocked = this.save.upgrades.pot_5;
    this.world.helperGroup.visible = this.save.upgrades.helper;
    this.world.neonSignGroup.visible = this.save.upgrades.neon_sign;
    for (const p of this.world.planters) {
      p.growthRate = this.save.upgrades.fast_kettle ? 0.11 : 0.075;
    }
  }

  public addLookDelta(dx: number, dy: number): void {
    this.yaw -= dx * 0.0055;
    this.pitch = Math.max(-0.55, Math.min(0.45, this.pitch - dy * 0.0042));
  }

  public resetSave(): void {
    localStorage.removeItem('dilli_chai_lab_save_v1');
    Object.assign(this.save, loadEmpireSave());
    this.orders.length = 0;
    this.spawnOrder('rohan', 'assam_adrak', 2);
    this.spawnOrder('priya', 'assam_plain', 2);
    this.syncUpgradesToWorld();
    this.applyWeather();
    this.cb.onOrdersChanged(this.orders);
    this.cb.onToast('FRESH SHOP STARTED!', 'checkpoint', 1.1);
  }

  private addXP(amt: number): void {
    this.save.xp += amt;
    const needed = this.save.repLevel * 120;
    if (this.save.xp >= needed && this.save.repLevel < REP_TITLES.length) {
      this.save.xp -= needed;
      this.save.repLevel += 1;
      this.audio.finish();
      this.voice.trigger('mission', true);
      this.cb.onToast(`LEVEL UP: ${REP_TITLES[this.save.repLevel - 1]}!`, 'bonus', 1.6);
    }
  }

  private spawnOrder(forceCustId?: string, forceBlendId?: string, forceQty?: number): void {
    if (this.orders.length >= 4) return;
    const usedIds = new Set(this.orders.map((o) => o.customerId));
    const pool = CUSTOMER_PROFILES.filter((c) => !usedIds.has(c.id));
    const cust = forceCustId
      ? CUSTOMER_PROFILES.find((c) => c.id === forceCustId) || CUSTOMER_PROFILES[0]
      : (pool[Math.floor(Math.random() * pool.length)] || CUSTOMER_PROFILES[0]);

    const unlocked = BLENDS.filter((b) => this.save.discoveredBlends.includes(b.id) || b.id === 'assam_adrak');
    const blend = forceBlendId
      ? getBlend(forceBlendId)
      : unlocked[Math.floor(Math.random() * unlocked.length)];
    const qty = forceQty ?? (1 + Math.floor(Math.random() * 2) + (this.save.repLevel >= 3 ? 1 : 0));
    const tipMul = this.save.upgrades.neon_sign ? 1.25 : 1.0;
    const basePrice = Math.round(blend.pricePerCup * qty * tipMul);
    const tpl = ORDER_TEMPLATES[Math.floor(Math.random() * ORDER_TEMPLATES.length)];
    const msg = tpl
      .replace('{qty}', String(qty))
      .replace('{blend}', blend.name)
      .replace('{loc}', cust.locationLabel)
      .replace('{price}', String(basePrice));

    this.orders.push({
      id: `ord_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      customerId: cust.id,
      customerName: cust.name,
      locationLabel: cust.locationLabel,
      blendId: blend.id,
      blendName: blend.name,
      qty,
      offerPrice: basePrice,
      counterPrice: null,
      status: forceCustId === 'rohan' ? 'accepted' : 'pending',
      message: msg,
      dealChance: 92
    });
    this.cb.onOrdersChanged([...this.orders]);
  }

  public acceptOrder(orderId: string): void {
    const o = this.orders.find((x) => x.id === orderId);
    if (!o) return;
    o.status = 'accepted';
    this.audio.coin(2);
    this.cb.onToast(`DEAL SET: ${o.customerName}`, 'checkpoint', 1.0);
    this.cb.onOrdersChanged([...this.orders]);
  }

  public counterOffer(orderId: string, pctBoost = 0.2): void {
    const o = this.orders.find((x) => x.id === orderId);
    if (!o || o.status !== 'pending') return;
    const newPrice = Math.round(o.offerPrice * (1 + pctBoost));
    const chance = Math.max(38, 92 - Math.round(pctBoost * 110));
    if (Math.random() * 100 <= chance) {
      o.offerPrice = newPrice;
      o.counterPrice = newPrice;
      o.status = 'accepted';
      this.audio.bonus();
      this.cb.onToast(`DEAL! ₹${newPrice} ACCEPTED`, 'bonus', 1.15);
    } else {
      this.orders.splice(this.orders.indexOf(o), 1);
      this.audio.crash();
      this.cb.onToast('“Zyada mehnga hai bhai!”', 'crash', 1.1);
    }
    this.cb.onOrdersChanged([...this.orders]);
  }

  public declineOrder(orderId: string): void {
    const idx = this.orders.findIndex((x) => x.id === orderId);
    if (idx >= 0) this.orders.splice(idx, 1);
    this.cb.onOrdersChanged([...this.orders]);
  }

  public buyIngredient(id: IngredientId, qty = 3): boolean {
    const meta = INGREDIENT_META[id];
    const cost = meta.buyPrice * qty;
    if (this.save.cash < cost) {
      this.cb.onToast(`NEED ₹${cost}!`, 'crash', 0.9);
      return false;
    }
    this.save.cash -= cost;
    this.save.ingredients[id] = (this.save.ingredients[id] || 0) + qty;
    this.audio.coin(1);
    this.cb.onToast(`+${qty} ${meta.label}`, 'checkpoint', 0.85);
    persistEmpireSave(this.save);
    return true;
  }

  public buyKulhads(qty = 10): boolean {
    const cost = 40;
    if (this.save.cash < cost) { this.cb.onToast(`NEED ₹${cost}!`, 'crash', 0.9); return false; }
    this.save.cash -= cost;
    this.save.kulhads += qty;
    this.audio.coin(1);
    this.cb.onToast(`+${qty} KULHADS`, 'checkpoint', 0.85);
    persistEmpireSave(this.save);
    return true;
  }

  public buyUpgrade(id: ShopUpgrade['id']): boolean {
    const spec = INITIAL_UPGRADES.find((u) => u.id === id);
    if (!spec || this.save.upgrades[id]) return false;
    if (this.save.cash < spec.cost) { this.cb.onToast(`NEED ₹${spec.cost}!`, 'crash', 0.9); return false; }
    this.save.cash -= spec.cost;
    this.save.upgrades[id] = true;
    this.syncUpgradesToWorld();
    this.audio.finish();
    this.cb.onToast(`UNLOCKED: ${spec.title}!`, 'bonus', 1.3);
    persistEmpireSave(this.save);
    return true;
  }

  public brewMix(base: 'assam' | 'darjeeling', addon: IngredientId | 'none'): boolean {
    if (this.save.bulkCups > 0) {
      this.cb.onToast('PACK CURRENT BATCH FIRST!', 'crash', 1.0);
      return false;
    }
    if ((this.save.ingredients[base] || 0) < 1) {
      this.cb.onToast(`BUY ${INGREDIENT_META[base].label}!`, 'crash', 1.0);
      return false;
    }
    if (addon !== 'none' && (this.save.ingredients[addon] || 0) < 1) {
      this.cb.onToast(`NEED ${INGREDIENT_META[addon].label}!`, 'crash', 1.0);
      return false;
    }
    this.save.ingredients[base] -= 1;
    if (addon !== 'none') this.save.ingredients[addon] -= 1;

    const blend = findBlend(base, addon);
    const yieldCups = this.save.upgrades.fast_kettle ? 4 : 3;
    this.save.bulkBlendId = blend.id;
    this.save.bulkCups = yieldCups;

    const isNew = !this.save.discoveredBlends.includes(blend.id);
    if (isNew) {
      this.save.discoveredBlends.push(blend.id);
      this.addXP(45);
      this.cb.onToast(`NEW BLEND: ${blend.name.toUpperCase()}!`, 'bonus', 1.45);
    } else {
      this.addXP(15);
      this.cb.onToast(`BREWED ${yieldCups}× ${blend.name}!`, 'boost', 1.1);
    }
    (this.world.kettleLiquid.material as THREE.MeshBasicMaterial).color.set(blend.colorHex);
    this.particles.burst(new THREE.Vector3(0, 1.85, 10.9), 18, blend.colorHex, 3.5, 3.0, 0.7);
    this.audio.boost();
    persistEmpireSave(this.save);
    return true;
  }

  public packCurrentBatch(): boolean {
    if (!this.save.bulkBlendId || this.save.bulkCups <= 0) {
      this.cb.onToast('BREW A BATCH FIRST!', 'crash', 0.9);
      return false;
    }
    if (this.save.kulhads < this.save.bulkCups) {
      this.cb.onToast('BUY MORE KULHADS!', 'crash', 0.9);
      return false;
    }
    const id = this.save.bulkBlendId;
    const count = this.save.bulkCups;
    this.save.kulhads -= count;
    this.save.packedStock[id] = (this.save.packedStock[id] || 0) + count;
    this.save.bulkCups = 0;
    this.save.bulkBlendId = null;
    this.addXP(12);
    this.audio.coin(3);
    this.cb.onToast(`PACKED ${count}× ${getBlend(id).name}!`, 'checkpoint', 1.1);
    this.particles.burst(new THREE.Vector3(5.1, 1.5, 6.4), 12, '#f5c84b', 3.5, 2.5, 0.5);
    persistEmpireSave(this.save);
    return true;
  }

  public triggerInteract(): void {
    const p = this.currentPrompt;
    if (!p || !this.activeTargetId) return;

    if (p.kind === 'water' || p.kind === 'harvest' || p.kind === 'plant') {
      const idx = Number(this.activeTargetId.replace('pot_', ''));
      const pot = this.world.planters[idx];
      if (!pot) return;
      if (p.kind === 'harvest' && pot.crop) {
        const gain = 2 + (this.save.upgrades.fast_kettle ? 1 : 0);
        const ingId: IngredientId = pot.crop === 'elaichi' ? 'elaichi' : 'adrak';
        this.save.ingredients[ingId] = (this.save.ingredients[ingId] || 0) + gain;
        pot.crop = null; pot.growth = 0; pot.watered = false;
        this.addXP(18);
        this.audio.coin(2);
        this.cb.onToast(`+${gain} ${INGREDIENT_META[ingId].label}!`, 'checkpoint', 1.0);
        this.particles.burst(new THREE.Vector3(pot.x, 1.4, pot.z), 14, '#5ef2a4', 3.5, 2.5, 0.5);
      } else if (p.kind === 'water') {
        pot.watered = true;
        this.audio.splash();
        this.cb.onToast('WATERED! GROWING…', 'water', 0.8);
      } else {
        const crops: CropType[] = ['adrak', 'elaichi'];
        pot.crop = crops[pot.index % crops.length];
        pot.growth = 0.1;
        pot.watered = true;
        this.audio.jump();
        this.cb.onToast(`PLANTED ${pot.crop.toUpperCase()}!`, 'checkpoint', 0.85);
      }
      persistEmpireSave(this.save);
    } else if (p.kind === 'brew') {
      this.cb.onOpenPanel('mix');
    } else if (p.kind === 'pack') {
      this.packCurrentBatch();
    } else if (p.kind === 'mandi') {
      this.cb.onOpenPanel('mandi');
    } else if (p.kind === 'deliver') {
      const custId = this.activeTargetId.replace('cust_', '');
      const ord = this.orders.find((o) => o.customerId === custId && o.status === 'accepted');
      if (!ord) return;
      const have = this.save.packedStock[ord.blendId] || 0;
      if (have < ord.qty) {
        this.cb.onToast(`NEED ${ord.qty}× ${ord.blendName}!`, 'crash', 1.15);
        return;
      }
      this.save.packedStock[ord.blendId] = have - ord.qty;
      this.save.cash += ord.offerPrice;
      this.save.dealsCompleted += 1;
      this.addXP(60);
      this.orders.splice(this.orders.indexOf(ord), 1);
      this.cb.onOrdersChanged([...this.orders]);
      this.audio.finish();
      this.voice.trigger('mission', true);
      const npc = this.world.customers.find((c) => c.id === custId);
      if (npc) this.particles.burst(new THREE.Vector3(npc.x, 1.5, npc.z), 24, '#ffd84d', 6.5, 4.5, 0.85);
      this.cb.onToast(`SOLD! +₹${ord.offerPrice} CASH`, 'bonus', 1.4);
      persistEmpireSave(this.save);
      this.spawnOrder();
    }
  }

  public step(
    dt: number,
    elapsed: number,
    moveX: number, // -1..1 strafe
    moveY: number, // -1..1 forward/back
    camera: THREE.PerspectiveCamera,
    sunLight: THREE.DirectionalLight
  ): void {
    // Advance in-game day clock gently (real cozy Delhi atmosphere!)
    this.save.timeMinutes = (this.save.timeMinutes + dt * 3.5) % 1440;
    this.orderTimer -= dt;
    if (this.orderTimer <= 0) {
      this.orderTimer = 18;
      this.spawnOrder();
    }
    this.saveTick += dt;
    if (this.saveTick > 10) { this.saveTick = 0; persistEmpireSave(this.save); }

    // Chhotu helper auto-waters planters!
    if (this.save.upgrades.helper) {
      for (const p of this.world.planters) {
        if (p.unlocked && p.crop && !p.watered) p.watered = true;
      }
    }

    // Move player relative to camera yaw
    const moveMag = Math.hypot(moveX, moveY);
    const baseSpd = this.speedMode === 'board' ? 11.5 : 6.4;
    if (moveMag > 0.04) {
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      const vx = (fwdX * moveY + rightX * moveX) * baseSpd;
      const vz = (fwdZ * moveY + rightZ * moveX) * baseSpd;
      this.px += vx * dt;
      this.pz += vz * dt;
      this.bobPhase += dt * (this.speedMode === 'board' ? 14 : 9.5);
    }

    // Clamp world boundary & push out of wall/haveli colliders
    this.px = Math.max(-23.5, Math.min(23.5, this.px));
    this.pz = Math.max(-41.5, Math.min(11.1, this.pz));
    for (const c of this.world.colliders) {
      if (this.px > c.x0 && this.px < c.x1 && this.pz > c.z0 && this.pz < c.z1) {
        const dl = Math.abs(this.px - c.x0), dr = Math.abs(c.x1 - this.px);
        const dtz = Math.abs(this.pz - c.z0), db = Math.abs(c.z1 - this.pz);
        const m = Math.min(dl, dr, dtz, db);
        if (m === dl) this.px = c.x0;
        else if (m === dr) this.px = c.x1;
        else if (m === dtz) this.pz = c.z0;
        else this.pz = c.z1;
      }
    }

    // Update customer markers & golden beacon
    const activeOrd = this.orders.find((o) => o.status === 'accepted') || null;
    this.world.beacon.visible = false;
    for (const c of this.world.customers) {
      const hasOrd = this.orders.some((o) => o.customerId === c.id && o.status === 'accepted');
      c.marker.visible = hasOrd;
      if (activeOrd && activeOrd.customerId === c.id) {
        this.world.beacon.position.set(c.x, 0, c.z);
        this.world.beacon.visible = true;
      }
    }

    // Check closest interactable station / pot / customer / mandi
    this.currentPrompt = null;
    this.activeTargetId = null;
    let bestD = 3.2;

    for (const pot of this.world.planters) {
      if (!pot.unlocked) continue;
      const d = Math.hypot(this.px - pot.x, this.pz - pot.z);
      if (d < bestD) {
        bestD = d;
        this.activeTargetId = `pot_${pot.index}`;
        if (!pot.crop) this.currentPrompt = { id: this.activeTargetId, label: `Planter #${pot.index + 1}`, actionText: 'PLANT', subText: 'Sow fresh herb seeds', kind: 'plant' };
        else if (pot.growth >= 1) this.currentPrompt = { id: this.activeTargetId, label: `Planter #${pot.index + 1}`, actionText: 'HARVEST', subText: `Ready! Fresh ${pot.crop}`, kind: 'harvest' };
        else if (!pot.watered) this.currentPrompt = { id: this.activeTargetId, label: `Planter #${pot.index + 1}`, actionText: 'WATER', subText: `${Math.round(pot.growth * 100)}% grown`, kind: 'water' };
        else this.currentPrompt = null;
      }
    }
    const dBrew = Math.hypot(this.px - this.world.brewPos.x, this.pz - this.world.brewPos.z);
    if (dBrew < bestD + 0.6) {
      bestD = dBrew; this.activeTargetId = 'brew';
      this.currentPrompt = { id: 'brew', label: 'Brass Mix Kettle', actionText: 'MIX / BREW', subText: this.save.bulkCups > 0 ? `${this.save.bulkCups} cups ready` : 'Craft custom blend', kind: 'brew' };
    }
    const dPack = Math.hypot(this.px - this.world.packPos.x, this.pz - this.world.packPos.z);
    if (dPack < bestD + 0.6) {
      bestD = dPack; this.activeTargetId = 'pack';
      this.currentPrompt = { id: 'pack', label: 'Kulhad Packing', actionText: 'PACK', subText: this.save.bulkCups > 0 ? `Pack ${this.save.bulkCups} kulhads` : 'No brewed batch', kind: 'pack' };
    }
    const dMandi = Math.hypot(this.px - this.world.mandiPos.x, this.pz - this.world.mandiPos.z);
    if (dMandi < 4.5) {
      this.activeTargetId = 'mandi';
      this.currentPrompt = { id: 'mandi', label: 'Khari Baoli Mandi', actionText: 'BUY STOCK', subText: 'Seeds, Spices & Kulhads', kind: 'mandi' };
    }
    for (const c of this.world.customers) {
      const ord = this.orders.find((o) => o.customerId === c.id && o.status === 'accepted');
      if (!ord) continue;
      const d = Math.hypot(this.px - c.x, this.pz - c.z);
      if (d < 4.2) {
        const have = this.save.packedStock[ord.blendId] || 0;
        this.activeTargetId = `cust_${c.id}`;
        this.currentPrompt = {
          id: this.activeTargetId,
          label: `${c.name}`,
          actionText: 'DELIVER',
          subText: `${ord.qty}× ${ord.blendName} (${have} packed) · ₹${ord.offerPrice}`,
          kind: 'deliver'
        };
      }
    }

    // Update 3D world animations & atmosphere
    this.world.update(elapsed, dt);
    this.avatar.position.set(this.px, 0, this.pz);
    this.avatar.rotation.y = this.yaw;

    // Gentle camera placement (1st-person Schedule-I default or 3rd-person shoulder!)
    const bob = moveMag > 0.04 ? Math.sin(this.bobPhase) * 0.055 : Math.sin(elapsed * 1.4) * 0.015;
    if (this.camMode === 'fps') {
      camera.position.set(this.px, 1.72 + bob, this.pz);
      const lookX = this.px - Math.sin(this.yaw) * Math.cos(this.pitch) * 6;
      const lookY = 1.72 + Math.sin(this.pitch) * 6;
      const lookZ = this.pz - Math.cos(this.yaw) * Math.cos(this.pitch) * 6;
      camera.lookAt(lookX, lookY, lookZ);
    } else {
      camera.position.set(this.px + Math.sin(this.yaw) * 4.2, 2.75, this.pz + Math.cos(this.yaw) * 4.2);
      camera.lookAt(this.px - Math.sin(this.yaw) * 4, 1.45, this.pz - Math.cos(this.yaw) * 4);
    }

    sunLight.target.position.set(this.px, 0, this.pz);
    sunLight.position.set(this.px, 0, this.pz).addScaledVector(this.sky.sunDirection, 48);
    sunLight.target.updateMatrixWorld();
    sunLight.intensity = this.save.weather === 'barish' ? 1.15 : 2.6;
    sunLight.color.set(this.save.weather === 'barish' ? '#9cbce8' : '#ffdfad');

    this.sky.update(elapsed, camera.position);
    this.particles.update(dt, elapsed, new THREE.Vector3(this.px, 0, this.pz), new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)));

    // Push clean HUD state snapshot
    const hh = Math.floor(this.save.timeMinutes / 60);
    const mm = Math.floor(this.save.timeMinutes % 60);
    const ampm = hh >= 12 ? 'PM' : 'AM';
    const h12 = ((hh + 11) % 12) + 1;
    const totalPacked = Object.values(this.save.packedStock).reduce((a, b) => a + b, 0);

    let objective = 'Open 📱 Phone to accept Delhi orders';
    if (this.save.bulkCups > 0) objective = `Pack ${this.save.bulkCups}× brewed cups at right bench`;
    else if (activeOrd) {
      const have = this.save.packedStock[activeOrd.blendId] || 0;
      if (have < activeOrd.qty) objective = `Brew & pack ${activeOrd.qty}× ${activeOrd.blendName}`;
      else objective = `Deliver to ${activeOrd.customerName} (${activeOrd.locationLabel})`;
    }

    this.cb.onHUD({
      cash: this.save.cash,
      xp: this.save.xp,
      repLevel: this.save.repLevel,
      repTitle: REP_TITLES[this.save.repLevel - 1] || 'Dilli Emperor',
      day: this.save.day,
      clockText: `${h12}:${String(mm).padStart(2, '0')} ${ampm}`,
      kulhads: this.save.kulhads,
      bulkBlendName: this.save.bulkBlendId ? getBlend(this.save.bulkBlendId).name : null,
      bulkCups: this.save.bulkCups,
      totalPacked,
      activeOrderCount: this.orders.length,
      readyDeliveryOrder: activeOrd,
      objectiveText: objective,
      prompt: this.currentPrompt,
      weather: this.save.weather,
      speedMode: this.speedMode,
      camMode: this.camMode,
      playerX: this.px,
      playerZ: this.pz,
      playerYaw: this.yaw
    });
  }
}
