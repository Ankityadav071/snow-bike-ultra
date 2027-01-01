import './empire.css';
import type { EmpireGame } from './EmpireGame';
import { CUSTOMER_PROFILES, findBlend, getBlend, INGREDIENT_META, INITIAL_UPGRADES } from './recipes';
import type { CustomerOrder, EmpireHUDState, IngredientId } from './types';

type PhoneTab = 'msgs' | 'mix' | 'shop' | 'map';

export class EmpireUI {
  private readonly root: HTMLElement;
  private readonly game: EmpireGame;
  private readonly cashEl: HTMLElement;
  private readonly clockEl: HTMLElement;
  private readonly repEl: HTMLElement;
  private readonly objEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly banterEl: HTMLElement;
  private readonly interactBtn: HTMLButtonElement;
  private readonly interactTitle: HTMLElement;
  private readonly interactSub: HTMLElement;
  private readonly orderBadge: HTMLElement;
  private readonly weatherBtn: HTMLButtonElement;
  private readonly camBtn: HTMLButtonElement;
  private readonly titleOv: HTMLElement;
  private readonly modalBg: HTMLElement;
  private readonly phoneBody: HTMLElement;
  private readonly joyEl: HTMLElement;
  private readonly joyKnob: HTMLElement;

  private activeTab: PhoneTab = 'msgs';
  private mixBase: 'assam' | 'darjeeling' = 'assam';
  private mixAddon: IngredientId | 'none' = 'adrak';
  private toastTimer = 0;
  private banterTimer = 0;
  private joyX = 0;
  private joyY = 0;
  private joyActive = false;
  private joyId: number | null = null;
  private lookId: number | null = null;
  private lastLookX = 0;
  private lastLookY = 0;
  private latestState: EmpireHUDState | null = null;

  constructor(container: HTMLElement, game: EmpireGame, onMuteToggle: () => boolean) {
    this.game = game;
    this.root = document.createElement('div');
    this.root.className = 'emp-root';
    this.root.innerHTML = `
      <div class="emp-top">
        <div class="emp-row">
          <div style="display:flex;gap:4px;align-items:center">
            <div class="emp-pill emp-cash"><small>₹</small><span id="e-cash">520</span></div>
            <div class="emp-pill"><span id="e-clock">5:20 PM</span></div>
            <div class="emp-pill emp-rep"><small>LV</small><span id="e-rep">1</span></div>
          </div>
          <div class="emp-actions">
            <button class="emp-iconbtn" id="e-weather" title="Rain">☀️</button>
            <button class="emp-iconbtn" id="e-cam" title="Camera">1P</button>
            <button class="emp-iconbtn" id="e-mute" title="Sound">🔊</button>
            <button class="emp-iconbtn" id="e-reset" title="Reset">↺</button>
          </div>
        </div>
        <div class="emp-obj" id="e-obj">Brew &amp; pack chai, then deliver to Rohan Bhai!</div>
      </div>

      <div class="emp-reticle"></div>
      <div class="emp-toast" id="e-toast"></div>
      <div class="emp-banter" id="e-banter"></div>

      <div class="emp-bottom">
        <div class="emp-joy" id="e-joy"><div class="emp-joy-knob" id="e-knob"></div></div>
        <div class="emp-right-btns">
          <button class="emp-interact" id="e-interact">
            <span id="e-int-act">INTERACT</span>
            <small id="e-int-sub"></small>
          </button>
          <div class="emp-btn-row">
            <button class="emp-circle-btn" id="e-board" title="Cruiser Board">🛹</button>
            <button class="emp-circle-btn" id="e-phone" title="DilliPhone">
              📱<span class="emp-badge" id="e-badge">2</span>
            </button>
          </div>
        </div>
      </div>

      <div class="emp-modal-bg" id="e-modal">
        <div class="emp-phone">
          <div class="emp-phone-hdr">
            <strong>DILLIPHONE • CHAI OS</strong>
            <button class="emp-close" id="e-close">✕</button>
          </div>
          <div class="emp-phone-tabs">
            <button class="emp-ptab active" data-tab="msgs">MSGS</button>
            <button class="emp-ptab" data-tab="mix">MIX LAB</button>
            <button class="emp-ptab" data-tab="shop">SHOP</button>
            <button class="emp-ptab" data-tab="map">MAP</button>
          </div>
          <div class="emp-phone-body" id="e-pbody"></div>
        </div>
      </div>

      <div class="emp-title-ov" id="e-title">
        <div class="emp-brand">
          <div class="emp-kicker">OLD DELHI • OPEN-WORLD SIM</div>
          <h1>DILLI<br/>CHAI LAB</h1>
          <p>Grow herbs · Mix secret blends · Negotiate &amp; rule Old Delhi</p>
        </div>
        <button class="emp-enter-btn" id="e-enter">ENTER SHOP</button>
      </div>
    `;
    container.appendChild(this.root);

    this.cashEl = this.root.querySelector('#e-cash')!;
    this.clockEl = this.root.querySelector('#e-clock')!;
    this.repEl = this.root.querySelector('#e-rep')!;
    this.objEl = this.root.querySelector('#e-obj')!;
    this.toastEl = this.root.querySelector('#e-toast')!;
    this.banterEl = this.root.querySelector('#e-banter')!;
    this.interactBtn = this.root.querySelector('#e-interact')!;
    this.interactTitle = this.root.querySelector('#e-int-act')!;
    this.interactSub = this.root.querySelector('#e-int-sub')!;
    this.orderBadge = this.root.querySelector('#e-badge')!;
    this.weatherBtn = this.root.querySelector('#e-weather')!;
    this.camBtn = this.root.querySelector('#e-cam')!;
    this.titleOv = this.root.querySelector('#e-title')!;
    this.modalBg = this.root.querySelector('#e-modal')!;
    this.phoneBody = this.root.querySelector('#e-pbody')!;
    this.joyEl = this.root.querySelector('#e-joy')!;
    this.joyKnob = this.root.querySelector('#e-knob')!;

    this.root.querySelector('#e-enter')!.addEventListener('click', () => {
      this.titleOv.classList.add('hidden');
      this.game.activate();
    });
    this.weatherBtn.addEventListener('click', () => {
      const w = this.game.toggleWeather();
      this.weatherBtn.textContent = w === 'barish' ? '🌧️' : '☀️';
    });
    this.camBtn.addEventListener('click', () => {
      this.camBtn.textContent = this.game.toggleCamera() === 'fps' ? '1P' : '3P';
    });
    const muteBtn = this.root.querySelector('#e-mute')!;
    muteBtn.addEventListener('click', () => {
      const m = onMuteToggle();
      this.game.setMuted(m);
      muteBtn.textContent = m ? '🔇' : '🔊';
    });
    this.root.querySelector('#e-reset')!.addEventListener('click', () => this.game.resetSave());
    this.root.querySelector('#e-board')!.addEventListener('click', () => this.game.toggleBoard());
    this.root.querySelector('#e-phone')!.addEventListener('click', () => this.openPanel('msgs'));
    this.root.querySelector('#e-close')!.addEventListener('click', () => this.closePanel());
    this.interactBtn.addEventListener('click', () => this.game.triggerInteract());

    this.root.querySelectorAll('.emp-ptab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = (btn as HTMLElement).dataset.tab as PhoneTab;
        this.renderPhone();
      });
    });

    this.bindTouchControls(container);
  }

  private bindTouchControls(host: HTMLElement): void {
    const updateJoy = (clientX: number, clientY: number) => {
      const r = this.joyEl.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = clientX - cx, dy = clientY - cy;
      const maxR = 32;
      const d = Math.hypot(dx, dy) || 1;
      const cl = Math.min(maxR, d);
      const nx = (dx / d) * cl, ny = (dy / d) * cl;
      this.joyKnob.style.transform = `translate(${nx}px, ${ny}px)`;
      this.joyX = nx / maxR;
      this.joyY = -ny / maxR;
    };

    this.joyEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.joyActive = true;
      this.joyId = e.pointerId;
      this.joyEl.setPointerCapture?.(e.pointerId);
      updateJoy(e.clientX, e.clientY);
    });
    this.joyEl.addEventListener('pointermove', (e) => {
      if (this.joyActive && e.pointerId === this.joyId) updateJoy(e.clientX, e.clientY);
    });
    const endJoy = (e: PointerEvent) => {
      if (e.pointerId === this.joyId) {
        this.joyActive = false; this.joyId = null; this.joyX = 0; this.joyY = 0;
        this.joyKnob.style.transform = 'translate(0px, 0px)';
      }
    };
    this.joyEl.addEventListener('pointerup', endJoy);
    this.joyEl.addEventListener('pointercancel', endJoy);

    // Swipe right side / anywhere on canvas to look around 360°!
    host.addEventListener('pointerdown', (e) => {
      if (e.target !== host.querySelector('#game-canvas')) return;
      if (this.modalBg.classList.contains('open')) return;
      this.lookId = e.pointerId;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
    });
    host.addEventListener('pointermove', (e) => {
      if (this.lookId !== e.pointerId) return;
      const dx = e.clientX - this.lastLookX;
      const dy = e.clientY - this.lastLookY;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
      this.game.addLookDelta(dx, dy);
    });
    const endLook = (e: PointerEvent) => { if (e.pointerId === this.lookId) this.lookId = null; };
    host.addEventListener('pointerup', endLook);
    host.addEventListener('pointercancel', endLook);
  }

  public getMove(): { x: number; y: number } { return { x: this.joyX, y: this.joyY }; }

  public openPanel(tab: 'msgs' | 'mix' | 'mandi' | 'phone' | 'map'): void {
    this.activeTab = tab === 'mandi' ? 'shop' : tab === 'phone' ? 'msgs' : tab;
    this.modalBg.classList.add('open');
    this.renderPhone();
  }

  public closePanel(): void { this.modalBg.classList.remove('open'); }

  public onOrdersChanged(_orders: CustomerOrder[]): void {
    if (this.modalBg.classList.contains('open') && this.activeTab === 'msgs') this.renderPhone();
  }

  public showToast(msg: string, kind: 'boost' | 'checkpoint' | 'crash' | 'bonus' | 'water', dur = 1.0): void {
    this.toastEl.textContent = msg;
    this.toastEl.className = `emp-toast show ${kind}`;
    this.toastTimer = dur;
  }

  public showBanter(text: string): void {
    this.banterEl.textContent = `“${text}”`;
    this.banterEl.classList.add('show');
    this.banterTimer = 3.1;
  }

  public tick(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.className = 'emp-toast';
    }
    if (this.banterTimer > 0) {
      this.banterTimer -= dt;
      if (this.banterTimer <= 0) this.banterEl.classList.remove('show');
    }
  }

  public updateHUD(s: EmpireHUDState): void {
    this.latestState = s;
    this.cashEl.textContent = String(s.cash);
    this.clockEl.textContent = s.clockText;
    this.repEl.textContent = `${s.repLevel}`;
    this.objEl.textContent = s.objectiveText;
    this.orderBadge.textContent = String(s.activeOrderCount);
    this.orderBadge.style.display = s.activeOrderCount > 0 ? 'flex' : 'none';
    this.weatherBtn.textContent = s.weather === 'barish' ? '🌧️' : '☀️';

    if (s.prompt) {
      this.interactBtn.classList.add('show');
      this.interactTitle.textContent = s.prompt.actionText;
      this.interactSub.textContent = s.prompt.subText;
    } else {
      this.interactBtn.classList.remove('show');
    }
  }

  private renderPhone(): void {
    this.root.querySelectorAll('.emp-ptab').forEach((b) => {
      b.classList.toggle('active', (b as HTMLElement).dataset.tab === this.activeTab);
    });
    const body = this.phoneBody;
    body.innerHTML = '';

    if (this.activeTab === 'msgs') {
      if (!this.game.orders.length) {
        body.innerHTML = `<div class="emp-card"><p>No pending messages. Walk around Old Delhi — customers text fast!</p></div>`;
        return;
      }
      this.game.orders.forEach((o) => {
        const have = this.game.save.packedStock[o.blendId] || 0;
        const card = document.createElement('div');
        card.className = 'emp-card';
        card.innerHTML = `
          <div class="emp-card-row">
            <strong>${o.customerName} · ${o.locationLabel}</strong>
            <span style="color:#ffd44d;font-size:11px;font-weight:900">₹${o.offerPrice}</span>
          </div>
          <p>“${o.message}”</p>
          <p style="font-size:10px;color:${have >= o.qty ? '#5ef2a4' : '#fca5a5'}">Stock: ${have}/${o.qty}× ${o.blendName}</p>
          <div class="emp-act-row"></div>
        `;
        const row = card.querySelector('.emp-act-row')!;
        if (o.status === 'pending') {
          const mkBtn = (txt: string, cls: string, fn: () => void) => {
            const b = document.createElement('button'); b.className = `emp-btn-sm ${cls}`; b.textContent = txt;
            b.onclick = () => { fn(); this.renderPhone(); }; row.appendChild(b);
          };
          mkBtn('ACCEPT', 'green', () => this.game.acceptOrder(o.id));
          mkBtn('+20% PUSH', 'gold', () => this.game.counterOffer(o.id, 0.2));
          mkBtn('SKIP', 'red', () => this.game.declineOrder(o.id));
        } else {
          const badge = document.createElement('span');
          badge.style.cssText = 'font-size:10px;color:#5ef2a4;font-weight:800';
          badge.textContent = have >= o.qty ? '✓ READY — DELIVER IN STREET!' : '→ BREW & PACK IN SHOP';
          row.appendChild(badge);
        }
        body.appendChild(card);
      });
    } else if (this.activeTab === 'mix') {
      const preview = findBlend(this.mixBase, this.mixAddon);
      const stars = '★'.repeat(preview.qualityStars) + '☆'.repeat(5 - preview.qualityStars);
      const card = document.createElement('div');
      card.className = 'emp-card';
      card.innerHTML = `
        <div class="emp-card-row"><strong>${preview.name}</strong><span style="color:#ffd44d">${stars}</span></div>
        <p>Effect: <b>${preview.effectTag}</b> · Value: <b>₹${preview.pricePerCup}/cup</b></p>
        <p>Kettle: ${this.game.save.bulkCups > 0 ? `${this.game.save.bulkCups}× ${getBlend(this.game.save.bulkBlendId!).name} ready to pack!` : 'Empty — brew a fresh batch!'}</p>
        <div class="emp-card-row"><strong style="font-size:10px">1. BASE TEA</strong></div>
        <div class="emp-act-row" id="mix-bases"></div>
        <div class="emp-card-row"><strong style="font-size:10px">2. SECRET MIX-IN</strong></div>
        <div class="emp-act-row" id="mix-addons"></div>
        <div class="emp-act-row" style="margin-top:4px">
          <button class="emp-btn-sm gold" id="do-brew">BREW BATCH</button>
          <button class="emp-btn-sm green" id="do-pack">PACK KULHADS (${this.game.save.kulhads})</button>
        </div>
      `;
      const baseRow = card.querySelector('#mix-bases')!;
      (['assam', 'darjeeling'] as const).forEach((b) => {
        const btn = document.createElement('button');
        btn.className = `emp-btn-sm ${this.mixBase === b ? 'gold' : ''}`;
        btn.textContent = `${INGREDIENT_META[b].icon} ${b === 'assam' ? 'Assam' : 'Darj'} (${this.game.save.ingredients[b] || 0})`;
        btn.onclick = () => { this.mixBase = b; this.renderPhone(); };
        baseRow.appendChild(btn);
      });
      const addRow = card.querySelector('#mix-addons')!;
      (['none', 'adrak', 'elaichi', 'kesar', 'rose', 'chili', 'butter'] as const).forEach((a) => {
        const btn = document.createElement('button');
        btn.className = `emp-btn-sm ${this.mixAddon === a ? 'gold' : ''}`;
        btn.textContent = a === 'none' ? 'Plain' : `${INGREDIENT_META[a].icon} (${this.game.save.ingredients[a] || 0})`;
        btn.onclick = () => { this.mixAddon = a; this.renderPhone(); };
        addRow.appendChild(btn);
      });
      card.querySelector('#do-brew')!.addEventListener('click', () => {
        this.game.brewMix(this.mixBase, this.mixAddon);
        this.renderPhone();
      });
      card.querySelector('#do-pack')!.addEventListener('click', () => {
        this.game.packCurrentBatch();
        this.renderPhone();
      });
      body.appendChild(card);

      // Packed inventory list
      const inv = document.createElement('div');
      inv.className = 'emp-card';
      const entries = Object.entries(this.game.save.packedStock).filter(([, v]) => v > 0);
      inv.innerHTML = `<strong>PACKED KULHAD STOCK</strong><p>${
        entries.length ? entries.map(([k, v]) => `${v}× ${getBlend(k).name}`).join(' · ') : 'Empty — brew & pack!'
      }</p>`;
      body.appendChild(inv);
    } else if (this.activeTab === 'shop') {
      const kCard = document.createElement('div');
      kCard.className = 'emp-card';
      kCard.innerHTML = `<div class="emp-card-row"><strong>🏺 10× Terracotta Kulhads</strong><button class="emp-btn-sm gold" id="b-kul">₹40</button></div>`;
      kCard.querySelector('#b-kul')!.addEventListener('click', () => { this.game.buyKulhads(10); this.renderPhone(); });
      body.appendChild(kCard);

      (['assam', 'darjeeling', 'adrak', 'elaichi', 'kesar', 'rose', 'chili', 'butter'] as IngredientId[]).forEach((id) => {
        const m = INGREDIENT_META[id];
        const c = document.createElement('div');
        c.className = 'emp-card';
        c.innerHTML = `<div class="emp-card-row"><div><strong>${m.icon} ${m.label} ×3</strong><p>${m.desc} · Own: ${this.game.save.ingredients[id] || 0}</p></div><button class="emp-btn-sm green">₹${m.buyPrice * 3}</button></div>`;
        c.querySelector('button')!.onclick = () => { this.game.buyIngredient(id, 3); this.renderPhone(); };
        body.appendChild(c);
      });

      const uHdr = document.createElement('div');
      uHdr.style.cssText = 'font-size:10px;font-weight:900;color:#ffd44d;margin-top:4px';
      uHdr.textContent = 'EMPIRE UPGRADES';
      body.appendChild(uHdr);

      INITIAL_UPGRADES.forEach((u) => {
        const owned = this.game.save.upgrades[u.id];
        const c = document.createElement('div');
        c.className = 'emp-card';
        c.innerHTML = `<div class="emp-card-row"><div><strong>${u.title}</strong><p>${u.desc}</p></div><button class="emp-btn-sm gold" ${owned ? 'disabled' : ''}>${owned ? 'OWNED' : `₹${u.cost}`}</button></div>`;
        c.querySelector('button')!.onclick = () => { this.game.buyUpgrade(u.id); this.renderPhone(); };
        body.appendChild(c);
      });
    } else {
      const mCard = document.createElement('div');
      mCard.className = 'emp-card';
      mCard.innerHTML = `<strong>OLD DELHI GPS</strong><canvas id="e-gps" width="290" height="220" style="width:100%;border-radius:10px;background:#141a22"></canvas><p>🏠 Amber = Chai Lab · 🟢 Green = Mandi · 🔴 Red = Customers</p>`;
      body.appendChild(mCard);
      const cvs = mCard.querySelector('#e-gps') as HTMLCanvasElement;
      const ctx = cvs.getContext('2d')!;
      const mapX = (wx: number) => 145 + (wx / 32) * 120;
      const mapY = (wz: number) => 185 + ((wz - 12) / 52) * 165;
      ctx.fillStyle = '#2d3540'; ctx.fillRect(10, 10, 270, 200);
      // Shop
      ctx.fillStyle = '#f59e0b'; ctx.fillRect(mapX(-6.4), mapY(1.8), mapX(6.4) - mapX(-6.4), mapY(12.2) - mapY(1.8));
      // Mandi
      ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(mapX(-15.5), mapY(-21), 7, 0, Math.PI * 2); ctx.fill();
      // Customers
      CUSTOMER_PROFILES.forEach((cp) => {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(mapX(cp.x), mapY(cp.z), 5.5, 0, Math.PI * 2); ctx.fill();
      });
      // You
      if (this.latestState) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(mapX(this.latestState.playerX), mapY(this.latestState.playerZ), 6, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}
