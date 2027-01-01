import * as THREE from 'three';
import type { PBRTextureSet } from '../engine/Textures';
import type { ParticleSystem } from '../engine/ParticleSystem';
import type { AudioEngine } from '../engine/AudioEngine';
import type { SkySystem } from '../engine/SkyShader';
import { buildDelhiWorld, DELHI_HALF_WORLD, RING_COORD, type DelhiWorld } from './DelhiWorld';
import { DelhiVoice } from './DelhiVoice';
import type { DelhiMission, DelhiStateSnapshot, DelhiVoiceEvent, WeatherMode } from './types';

export interface DelhiCallbacks {
  onCaption(text: string, event: DelhiVoiceEvent): void;
  onToast(msg: string, kind: 'boost' | 'checkpoint' | 'crash' | 'bonus' | 'water', duration?: number): void;
  onState(snap: DelhiStateSnapshot): void;
}

const MISSIONS: Omit<DelhiMission, 'progress'>[] = [
  { id: 1, title: 'Chacha Chhole Bhature Pe Ruko', kind: 'stall', targetX: 14, targetZ: -26, targetCount: 1, reward: 200 },
  { id: 2, title: 'India Gate Arch Ke Neeche Se Niklo', kind: 'checkpoint', targetX: 0, targetZ: -78, targetCount: 1, reward: 250 },
  { id: 3, title: '2 Rival Bikers Ko Kick Maaro', kind: 'ko', targetX: 0, targetZ: -152, targetCount: 2, reward: 400 },
  { id: 4, title: 'Sharma Ji Ki Garam Chai Piyo', kind: 'stall', targetX: -24, targetZ: -14, targetCount: 1, reward: 200 },
  { id: 5, title: 'Ring Road Coins Pakdo', kind: 'coins', targetX: 80, targetZ: -152, targetCount: 8, reward: 350 }
];

export class DelhiGame {
  public readonly world: DelhiWorld;
  public readonly voice: DelhiVoice;
  public weather: WeatherMode = 'sunny';

  private readonly particles: ParticleSystem;
  private readonly audio: AudioEngine;
  private readonly sky: SkySystem;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly cb: DelhiCallbacks;

  private mode: 'title' | 'playing' | 'crashed' = 'title';
  private x = 0;
  private z = 48;
  private y = 0;
  private vy = 0;
  private heading = 0; // 0 faces -Z (North toward India Gate)
  private speed = 0;
  private steerVel = 0;
  private hp = 100;
  private nos = 100;
  private cash = 0;
  private score = 0;
  private kos = 0;
  private redLightHeat = 0;
  private boostTimer = 0;
  private fightTimer = 0;
  private fightSide = 1;
  private brakeHeld = false;
  private potholeSlowTimer = 0;
  private shakeTimer = 0;
  private crashTimer = 0;
  private lightningTimer = 0;
  private lightningFlash = 0;
  private invulnTimer = 0;
  private missionIdx = 0;
  private mission: DelhiMission = { ...MISSIONS[0], progress: 0 };
  private smoothRoll = 0;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private camInit = false;
  private hornActive = 0;

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    tex: PBRTextureSet,
    sky: SkySystem,
    particles: ParticleSystem,
    audio: AudioEngine,
    cb: DelhiCallbacks
  ) {
    this.scene = scene;
    this.renderer = renderer;
    this.sky = sky;
    this.particles = particles;
    this.audio = audio;
    this.cb = cb;

    this.voice = new DelhiVoice((text, evt) => cb.onCaption(text, evt));
    this.world = buildDelhiWorld(tex, sky.sunDirection);
    this.updateBeacon();
  }

  public activate(): void {
    this.applyWeatherLighting();
    this.camInit = false;
    this.reset(false);
  }

  public setMuted(m: boolean): void {
    this.voice.setMuted(m);
  }

  public start(): void {
    this.reset(true);
    this.voice.trigger('start', true);
    this.cb.onToast('DELHI VIBE ON!', 'checkpoint', 1.2);
  }

  public reset(play: boolean): void {
    this.mode = play ? 'playing' : 'title';
    this.x = 0; this.z = 48; this.y = 0; this.vy = 0;
    this.heading = 0;
    this.speed = play ? 12 : 0;
    this.steerVel = 0;
    this.hp = 100; this.nos = 100;
    this.boostTimer = 0; this.fightTimer = 0; this.potholeSlowTimer = 0;
    this.shakeTimer = 0; this.crashTimer = 0; this.invulnTimer = 0;
    this.redLightHeat = 0;
    if (!play) {
      this.cash = 0; this.score = 0; this.kos = 0;
      this.missionIdx = 0;
      this.mission = { ...MISSIONS[0], progress: 0 };
      this.updateBeacon();
    }
    this.applyWeatherLighting();
  }

  public toggleWeather(): WeatherMode {
    this.weather = this.weather === 'sunny' ? 'barish' : 'sunny';
    this.applyWeatherLighting();
    this.voice.trigger(this.weather === 'barish' ? 'rain' : 'sunny', true);
    this.cb.onToast(this.weather === 'barish' ? 'MONSOON BAARISH!' : 'DHUP NIKAL AAYI!', 'water', 1.2);
    return this.weather;
  }

  private applyWeatherLighting(): void {
    this.world.setWeather(this.weather);
    if (this.weather === 'barish') {
      this.scene.environment = this.sky.setTheme('night-express', this.renderer);
      this.scene.fog = new THREE.FogExp2('#1d2b3e', 0.0046);
      this.particles.setAtmosphereMode('rain');
    } else {
      this.scene.environment = this.sky.setTheme('indian-subway', this.renderer);
      this.scene.fog = new THREE.FogExp2('#9db8d4', 0.0019);
      this.particles.setAtmosphereMode('none');
    }
  }

  public setBrake(held: boolean): void { this.brakeHeld = held; }

  public triggerJump(): void {
    if (this.mode !== 'playing' || this.y > 0.05) return;
    this.vy = 13.5; this.y = 0.06;
    this.audio.jump();
  }

  public triggerBoost(): void {
    if (this.mode !== 'playing' || this.nos < 18) return;
    this.nos = Math.max(0, this.nos - 24);
    this.boostTimer = 1.65;
    this.audio.boost();
    this.voice.trigger('boost');
    this.cb.onToast('NITRO BOOST!', 'boost', 0.9);
  }

  public triggerHorn(): void {
    if (this.mode !== 'playing') return;
    this.hornActive = 0.4;
    this.audio.trainHorn();
    // Scare nearby pedestrians & react to DTC bus!
    let scaredAny = false;
    for (const p of this.world.peds) {
      if (Math.hypot(p.x - this.x, p.z - this.z) < 22) {
        p.scaredTimer = 2.0;
        scaredAny = true;
      }
    }
    const nearBus = this.world.vehicles.some(
      (v) => v.kind === 'dtc_bus' && Math.hypot(v.x - this.x, v.z - this.z) < 26
    );
    if (nearBus) this.voice.trigger('bus', true);
    else if (scaredAny) this.voice.trigger('ped', true);
    else this.cb.onToast('POOOON! HORN!', 'bonus', 0.65);
  }

  public triggerFight(): void {
    if (this.mode !== 'playing' || this.fightTimer > 0.05) return;
    this.fightTimer = 0.36;
    this.fightSide = -this.fightSide;
    this.audio.land();

    // Hit closest rival biker within punch/kick reach!
    let hit = false;
    for (const r of this.world.rivals) {
      if (r.knockedTimer > 0) continue;
      const dist = Math.hypot(r.x - this.x, r.z - this.z);
      if (dist < 4.6) {
        hit = true;
        r.hp -= 1;
        r.hitFlash = 0.42;
        this.shakeTimer = Math.max(this.shakeTimer, 0.22);
        const pushX = (r.x - this.x) / (dist || 1);
        const pushZ = (r.z - this.z) / (dist || 1);
        this.particles.burst(new THREE.Vector3(r.x, 1.15, r.z), 16, '#ffd84d', 9, 4, 0.4);

        if (r.hp <= 0) {
          r.knockedTimer = 2.8;
          r.vx = pushX * 16;
          r.vz = pushZ * 16;
          this.kos += 1;
          this.cash += 150;
          this.score += 300;
          this.voice.trigger('ko', true);
          this.cb.onToast('K.O.! +₹150', 'bonus', 1.1);
          if (this.mission.kind === 'ko') this.advanceMissionProgress(1);
        } else {
          r.x += pushX * 1.4;
          r.z += pushZ * 1.4;
          this.cash += 50;
          this.score += 90;
          this.voice.trigger('punch', true);
          this.cb.onToast('WHACK! +₹50', 'boost', 0.75);
        }
        break;
      }
    }

    // Playful smack on passing traffic car/auto mirrors for fun sparks!
    if (!hit) {
      for (const v of this.world.vehicles) {
        const dist = Math.hypot(v.x - this.x, v.z - this.z);
        if (dist < Math.max(v.halfW, v.halfL) + 2.8) {
          v.hitTimer = 0.35;
          this.shakeTimer = Math.max(this.shakeTimer, 0.14);
          this.particles.burst(new THREE.Vector3((v.x + this.x) * 0.5, 1.0, (v.z + this.z) * 0.5), 10, '#ffaa33', 7, 3, 0.35);
          this.voice.trigger('punch');
          this.cb.onToast('OYE SIDE HO!', 'boost', 0.7);
          hit = true;
          break;
        }
      }
    }
    if (!hit) this.cb.onToast('WHOOSH!', 'water', 0.4);
  }

  private updateBeacon(): void {
    this.world.beacon.position.set(this.mission.targetX, 0, this.mission.targetZ);
    this.world.beacon.visible = this.mission.kind !== 'ko';
  }

  private advanceMissionProgress(delta: number): void {
    this.mission.progress += delta;
    if (this.mission.progress >= this.mission.targetCount) {
      this.cash += this.mission.reward;
      this.score += this.mission.reward * 2;
      this.nos = 100;
      this.hp = Math.min(100, this.hp + 25);
      this.audio.finish();
      this.voice.trigger('mission', true);
      this.cb.onToast(`MISSION DONE! +₹${this.mission.reward}`, 'checkpoint', 1.45);
      this.particles.burst(new THREE.Vector3(this.x, 1.8, this.z), 26, '#ffd84d', 11, 6, 0.9);
      this.missionIdx = (this.missionIdx + 1) % MISSIONS.length;
      this.mission = { ...MISSIONS[this.missionIdx], progress: 0 };
      this.updateBeacon();
    }
  }

  private currentRoadName(): string {
    for (const r of this.world.roads) {
      if (this.x >= r.x0 && this.x <= r.x1 && this.z >= r.z0 && this.z <= r.z1) return r.name;
    }
    return 'DELHI STREETS • MARKET';
  }

  public step(
    dt: number,
    elapsed: number,
    dragNorm: number,
    keyDir: number,
    playerRoot: THREE.Group,
    playerUpdate: (
      steerTilt: number, vy: number, speed: number, squash: number,
      invuln: number, ducking: boolean, idle: boolean, boosting: boolean, shield: boolean
    ) => void,
    camera: THREE.PerspectiveCamera,
    sunLight: THREE.DirectionalLight
  ): { boostAmt: number; speedNorm: number; crashFlash: number; snap: DelhiStateSnapshot } {
    this.world.update(dt, elapsed, this.x, this.z);

    if (this.weather === 'barish') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 11 + Math.random() * 14;
        this.lightningFlash = 0.85;
      }
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
      sunLight.intensity = 1.05 + this.lightningFlash * 3.8;
      sunLight.color.set('#a8c4ef');
    } else {
      sunLight.intensity = 2.65;
      sunLight.color.set('#ffe4b5');
    }

    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.fightTimer > 0) this.fightTimer = Math.max(0, this.fightTimer - dt);
    if (this.potholeSlowTimer > 0) this.potholeSlowTimer = Math.max(0, this.potholeSlowTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hornActive > 0) this.hornActive = Math.max(0, this.hornActive - dt);

    let steerTilt = 0;
    if (this.mode === 'playing') {
      // Chill vibe cruise speeds! Slow enough to enjoy Delhi streets, fast when hitting NOS!
      this.nos = Math.min(100, this.nos + dt * 5.2);
      const steerInput = Math.max(-1, Math.min(1, dragNorm * 22.0 + keyDir));
      const turnRate = this.brakeHeld ? 2.4 : 1.95;
      this.steerVel = THREE.MathUtils.lerp(this.steerVel, -steerInput * turnRate, 1 - Math.exp(-12 * dt));
      this.heading += this.steerVel * dt * (this.speed > 1.5 ? 1 : 0.4);
      steerTilt = Math.max(-1, Math.min(1, -this.steerVel * 0.55));

      const cruiseTarget = this.brakeHeld ? 0 : this.boostTimer > 0 ? 39 : this.potholeSlowTimer > 0 ? 11 : 21.5;
      const accel = this.brakeHeld ? 6.5 : this.boostTimer > 0 ? 6.2 : 2.6;
      this.speed = THREE.MathUtils.lerp(this.speed, cruiseTarget, 1 - Math.exp(-accel * dt));

      const fx = -Math.sin(this.heading);
      const fz = -Math.cos(this.heading);
      this.x += fx * this.speed * dt;
      this.z += fz * this.speed * dt;
      this.score += this.speed * dt * 0.4;

      // Soft outer world wall clamp
      const bound = DELHI_HALF_WORLD - 6;
      if (this.x < -bound) { this.x = -bound; this.heading = -this.heading * 0.5; }
      if (this.x > bound) { this.x = bound; this.heading = -this.heading * 0.5; }
      if (this.z < -bound) { this.z = -bound; this.heading = Math.PI - this.heading * 0.5; }
      if (this.z > bound) { this.z = bound; this.heading = Math.PI - this.heading * 0.5; }

      // Building box push-out collisions
      for (const b of this.world.buildings) {
        if (this.x > b.x0 && this.x < b.x1 && this.z > b.z0 && this.z < b.z1) {
          const dl = Math.abs(this.x - b.x0), dr = Math.abs(b.x1 - this.x);
          const dtz = Math.abs(this.z - b.z0), db = Math.abs(b.z1 - this.z);
          const m = Math.min(dl, dr, dtz, db);
          if (m === dl) this.x = b.x0 - 0.1;
          else if (m === dr) this.x = b.x1 + 0.1;
          else if (m === dtz) this.z = b.z0 - 0.1;
          else this.z = b.z1 + 0.1;
          this.speed *= 0.5;
          this.shakeTimer = Math.max(this.shakeTimer, 0.16);
        }
      }

      // Vertical jump physics
      if (this.y > 0 || this.vy > 0) {
        this.vy -= 32 * dt;
        this.y += this.vy * dt;
        if (this.y <= 0) { this.y = 0; this.vy = 0; this.audio.land(); }
      }

      // Highway ramps launch!
      for (const r of this.world.ramps) {
        if (r.cooldown <= 0 && Math.abs(this.x - r.x) < r.halfW + 0.5 && Math.abs(this.z - r.z) < r.halfL + 0.5 && this.y < 1.2) {
          r.cooldown = 1.6;
          this.vy = 15.2; this.boostTimer = Math.max(this.boostTimer, 1.3);
          this.cash += 40; this.audio.boost();
          this.cb.onToast('FLYING! +₹40', 'boost', 0.8);
        }
      }

      // Road potholes splash & comedy reaction!
      if (this.y < 0.25) {
        for (const p of this.world.potholes) {
          if (Math.hypot(this.x - p.x, this.z - p.z) < p.radius && this.potholeSlowTimer <= 0) {
            this.potholeSlowTimer = 0.7;
            this.shakeTimer = Math.max(this.shakeTimer, 0.24);
            this.particles.burst(new THREE.Vector3(this.x, 0.3, this.z), 14, this.weather === 'barish' ? '#6d8399' : '#6c5a46', 7, 4.5, 0.45);
            this.audio.splash();
            this.voice.trigger('pothole');
            this.cb.onToast('GADDHA! PWD?!', 'water', 0.9);
          }
        }
      }

      // Collect ₹ coins
      for (const c of this.world.coins) {
        if (c.collected) continue;
        if (Math.hypot(this.x - c.x, this.z - c.z) < 2.1) {
          c.collected = true; c.mesh.visible = false; c.respawnTimer = 28;
          this.cash += 25; this.score += 50;
          this.audio.coin(1);
          if (this.mission.kind === 'coins') this.advanceMissionProgress(1);
        }
      }

      // Interactive Food Stall Pit-Stops!
      for (const st of this.world.stalls) {
        if (st.cooldown <= 0 && Math.hypot(this.x - st.x, this.z - st.z) < 4.5) {
          st.cooldown = 16;
          this.hp = 100; this.nos = 100;
          this.cash += 50;
          this.boostTimer = Math.max(this.boostTimer, 1.0);
          this.audio.checkpoint();
          this.voice.trigger('stall', true);
          this.cb.onToast(`${st.name}! FULL POWER`, 'checkpoint', 1.35);
          if (this.mission.kind === 'stall' && Math.hypot(st.x - this.mission.targetX, st.z - this.mission.targetZ) < 16) {
            this.advanceMissionProgress(1);
          }
        }
      }

      // India Gate / Highway Checkpoint mission
      if (this.mission.kind === 'checkpoint' && Math.hypot(this.x - this.mission.targetX, this.z - this.mission.targetZ) < 11) {
        this.advanceMissionProgress(1);
      }

      // Traffic Signal Red-Light check!
      for (const l of this.world.lights) {
        if (l.fineCooldown <= 0 && Math.hypot(this.x - l.x, this.z - l.z) < 8.5 && this.speed > 10) {
          const movingNS = Math.abs(fz) > Math.abs(fx);
          const isRed = movingNS ? l.stateNS === 'red' : l.stateNS === 'green';
          if (isRed) {
            l.fineCooldown = 9;
            this.redLightHeat = Math.min(5, this.redLightHeat + 1);
            this.voice.trigger('redlight', true);
            this.cb.onToast('RED LIGHT TODI! CHALLAN!', 'crash', 1.15);
          }
        }
      }

      // Vehicle collisions (gentle arcade bounce + banter, never frustrating instant death!)
      if (this.invulnTimer <= 0 && this.y < 1.8) {
        for (const v of this.world.vehicles) {
          const dx = this.x - v.x, dz = this.z - v.z;
          const ox = v.axis === 'x' ? v.halfL : v.halfW;
          const oz = v.axis === 'z' ? v.halfL : v.halfW;
          if (Math.abs(dx) < ox + 0.55 && Math.abs(dz) < oz + 0.55) {
            const len = Math.hypot(dx, dz) || 1;
            this.x += (dx / len) * 2.2;
            this.z += (dz / len) * 2.2;
            this.speed *= 0.4;
            this.hp = Math.max(0, this.hp - 12);
            this.invulnTimer = 0.85;
            this.shakeTimer = Math.max(this.shakeTimer, 0.28);
            this.particles.burst(new THREE.Vector3(this.x, 0.9, this.z), 12, '#ffd466', 8, 3, 0.4);
            this.audio.crash();
            this.voice.trigger(v.kind === 'dtc_bus' ? 'bus' : 'crash');
            this.cb.onToast(v.kind === 'dtc_bus' ? 'DTC SE BACH GAYA!' : 'BHAI SAMBHAL KE!', 'crash', 0.85);
            if (this.hp <= 0) {
              this.mode = 'crashed';
              this.crashTimer = 1.6;
              this.voice.trigger('crash', true);
            }
            break;
          }
        }
      }

      // Exhaust nitro flames / rain water spray!
      if (this.boostTimer > 0) {
        this.particles.spawn(
          new THREE.Vector3(this.x - fx * 1.4, this.y + 0.92, this.z - fz * 1.4),
          { x: (Math.random() - 0.5) * 0.8, y: 0.4, z: (Math.random() - 0.5) * 0.8 },
          Math.random() > 0.4 ? '#ffaa22' : '#ffef88', 0.18
        );
      } else if (this.weather === 'barish' && this.speed > 7 && this.y < 0.15) {
        this.particles.spawn(
          new THREE.Vector3(this.x - fx * 1.0, 0.18, this.z - fz * 1.0),
          { x: -fx * 2 + (Math.random() - 0.5) * 2, y: 1.4, z: -fz * 2 + (Math.random() - 0.5) * 2 },
          '#b6d8f5', 0.24
        );
      }
    } else if (this.mode === 'crashed') {
      this.crashTimer -= dt;
      if (this.crashTimer <= 0) {
        this.hp = 100; this.mode = 'playing'; this.invulnTimer = 1.6;
        this.cb.onToast('UTH JA SHER!', 'checkpoint', 0.9);
      }
    }

    // Place & animate sculpted bike + rider
    playerRoot.position.set(this.x, this.y, this.z);
    playerRoot.rotation.set(0, this.heading, 0);
    const punchLean = this.fightTimer > 0 ? this.fightSide * 0.55 : 0;
    playerUpdate(
      steerTilt + punchLean, this.vy, this.speed, 0, this.invulnTimer,
      false, this.mode === 'title' || this.speed < 1.2, this.boostTimer > 0, false
    );

    // Update shadow light around player
    sunLight.target.position.set(this.x, 0, this.z);
    sunLight.position.set(this.x, 0, this.z).addScaledVector(this.sky.sunDirection, 65);
    sunLight.target.updateMatrixWorld();

    // Silky portrait-safe 360° open-world chase camera!
    const fx = -Math.sin(this.heading), fz = -Math.cos(this.heading);
    const backD = this.mode === 'title' ? 8.2 : 8.4 + Math.max(0, this.speed - 18) * 0.08;
    const camH = this.mode === 'title' ? 4.4 : 4.65 + this.y * 0.35;
    const targetCam = new THREE.Vector3(this.x - fx * backD, this.y + camH, this.z - fz * backD);
    const targetLook = new THREE.Vector3(this.x + fx * 18, this.y + 1.9, this.z + fz * 18);

    if (!this.camInit) { this.camPos.copy(targetCam); this.camLook.copy(targetLook); this.camInit = true; }
    else {
      this.camPos.lerp(targetCam, 1 - Math.exp(-8.5 * dt));
      this.camLook.lerp(targetLook, 1 - Math.exp(-12 * dt));
    }

    const shake = this.shakeTimer > 0 ? this.shakeTimer * 0.7 : 0;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    camera.position.copy(this.camPos);
    if (shake > 0) {
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
    }
    camera.lookAt(this.camLook);
    this.smoothRoll = THREE.MathUtils.lerp(this.smoothRoll, -steerTilt * 0.045, 1 - Math.exp(-9 * dt));
    camera.rotateZ(this.smoothRoll);

    const targetFov = this.mode === 'playing'
      ? 62 + Math.max(0, this.speed - 18) * 0.45 + (this.boostTimer > 0 ? 5.0 : 0)
      : 60;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
      camera.updateProjectionMatrix();
    }

    this.sky.update(elapsed, camera.position);
    this.particles.update(dt, elapsed, new THREE.Vector3(this.x, 0, this.z), new THREE.Vector3(fx, 0, fz));

    const mDist = Math.round(Math.hypot(this.mission.targetX - this.x, this.mission.targetZ - this.z));
    const snap: DelhiStateSnapshot = {
      mode: this.mode,
      speedKmh: Math.round(this.speed * 3.4),
      cash: this.cash,
      score: Math.floor(this.score),
      hp: Math.round(this.hp),
      nos: Math.round(this.nos),
      kos: this.kos,
      weather: this.weather,
      roadName: this.currentRoadName(),
      missionTitle: this.mission.title,
      missionDist: mDist,
      missionProgressText: this.mission.targetCount > 1 ? `${this.mission.progress}/${this.mission.targetCount}` : `${mDist}m`,
      x: this.x, z: this.z, heading: this.heading,
      redLightHeat: this.redLightHeat
    };
    this.cb.onState(snap);

    return {
      boostAmt: this.boostTimer > 0 ? Math.min(1, this.boostTimer) : 0,
      speedNorm: Math.min(1, Math.max(0, (this.speed - 12) / 28)),
      crashFlash: this.invulnTimer > 0.55 ? 0.55 : 0,
      snap
    };
  }

  public drawMinimap(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sz = canvas.width;
    ctx.clearRect(0, 0, sz, sz);
    ctx.fillStyle = 'rgba(10, 18, 30, 0.78)';
    ctx.beginPath(); ctx.arc(sz / 2, sz / 2, sz / 2 - 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; ctx.stroke();

    const toM = (val: number) => sz * 0.5 + (val / DELHI_HALF_WORLD) * (sz * 0.43);

    // Draw connected road grid
    ctx.strokeStyle = 'rgba(180, 198, 218, 0.55)'; ctx.lineWidth = 3.5;
    const rN = toM(-RING_COORD), rS = toM(RING_COORD), rW = toM(-RING_COORD), rE = toM(RING_COORD), mid = toM(0);
    ctx.strokeRect(rW, rN, rE - rW, rS - rN);
    ctx.beginPath(); ctx.moveTo(mid, rN); ctx.lineTo(mid, rS); ctx.moveTo(rW, mid); ctx.lineTo(rE, mid); ctx.stroke();

    // Food stalls (emerald green dots)
    ctx.fillStyle = '#22c55e';
    for (const s of this.world.stalls) {
      ctx.beginPath(); ctx.arc(toM(s.x), toM(s.z), 3.0, 0, Math.PI * 2); ctx.fill();
    }
    // Rival bikers (red dots)
    ctx.fillStyle = '#ef4444';
    for (const r of this.world.rivals) {
      if (r.knockedTimer > 0) continue;
      ctx.beginPath(); ctx.arc(toM(r.x), toM(r.z), 2.8, 0, Math.PI * 2); ctx.fill();
    }
    // Mission beacon (pulsing gold star dot)
    ctx.fillStyle = '#ffd84d';
    ctx.beginPath(); ctx.arc(toM(this.mission.targetX), toM(this.mission.targetZ), 4.2, 0, Math.PI * 2); ctx.fill();

    // Player heading arrow
    const px = toM(this.x), pz = toM(this.z);
    ctx.save(); ctx.translate(px, pz); ctx.rotate(-this.heading);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4.5, 4.5); ctx.lineTo(0, 2); ctx.lineTo(-4.5, 4.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
