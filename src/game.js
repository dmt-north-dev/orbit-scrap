import {
  SALVAGE_TYPES,
  SECTORS,
  UPGRADE_BRANCHES,
  RELICS,
  ACHIEVEMENTS,
  getSectorConfig,
  getUpgradeCost,
  createInitialSave
} from './data.js';
import {
  generateShipBlueprint,
  renderBackdrop,
  renderDerelictShip,
  renderVent,
  renderTurret,
  renderSalvageNode,
  renderTug,
  renderDrone
} from './shipgen.js';
import { SoundEngine } from './audio.js';

const SAVE_KEY = 'orbit_scrap_save_v1';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const rand = (min, max) => min + Math.random() * (max - min);

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw);
    const base = createInitialSave();
    return {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      relics: { ...base.relics, ...(parsed.relics || {}) },
      achievements: { ...base.achievements, ...(parsed.achievements || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) }
    };
  } catch {
    return createInitialSave();
  }
}

class OrbitScrapGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.save = loadSave();
    this.sound = new SoundEngine(this.save.settings.muted);

    this.mode = 'title';
    this.activeTab = 'upgrades';
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.keys = new Set();
    this.mouse = { x: this.width / 2, y: this.height / 2, worldX: 0, worldY: 0, left: false, right: false };
    this.stars = this.createStarfield(210);
    this.bgDebris = this.createBgDebris(18);
    this.demoCfg = getSectorConfig(1);
    this.demoBlueprint = generateShipBlueprint(this.demoCfg);
    this.toastTimer = 0;

    this.shift = null;
    this.pendingRelicUnlock = false;
    this.lastFrame = performance.now();
    this.hudTick = 0;

    this.bindUI();
    this.bindInput();
    this.resize();
    this.updateTitleInfo();
    this.updateMuteIcons();
    requestAnimationFrame((t) => this.loop(t));
  }

  createStarfield(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * 2600 - 1300,
        y: Math.random() * 1800 - 900,
        size: Math.random() < 0.82 ? rand(0.7, 1.7) : rand(1.8, 2.8),
        depth: rand(0.12, 0.72),
        alpha: rand(0.26, 0.92),
        twinkle: Math.random() < 0.35,
        phase: rand(0, Math.PI * 2),
        tint: Math.random() < 0.22 ? '#a5f3fc' : Math.random() < 0.14 ? '#fde68a' : '#e2e8f0'
      });
    }
    return arr;
  }

  createBgDebris(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * 2400,
        y: Math.random() * 1600,
        w: rand(18, 56),
        h: rand(8, 24),
        rot: rand(0, Math.PI * 2),
        spin: rand(-1.2, 1.2)
      });
    }
    return arr;
  }

  persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // Ignore storage quota errors
    }
  }

  getUp(id) {
    return this.save.upgrades[id] || 0;
  }

  getRelic(id) {
    return this.save.relics[id] || 0;
  }

  getStats() {
    const tractorLvl = this.getUp('tractor_power');
    const empLvl = this.getUp('emp_pulse');
    return {
      cutterDps: 58 * Math.pow(1.28, this.getUp('cutter_dmg')),
      cutterRange: 225 + this.getUp('cutter_range') * 24,
      critChance: 0.08 + this.getUp('cutter_crit') * 0.07,
      tractorMult: 1 + tractorLvl * 0.2,
      magnetSlots: 2 + Math.floor(tractorLvl / 2) + this.getRelic('gravity_sling'),
      throwSpeed: 560 * (1 + tractorLvl * 0.07),
      valueMult: (1 + this.getUp('value_mult') * 0.18) * (1 + this.getRelic('gold_magnet') * 0.25),
      bayRadius: 92 + this.getUp('bay_radius') * 18,
      thrust: 270 * (1 + this.getUp('thrust') * 0.12),
      heatCap: 100 + this.getUp('cooling') * 15,
      coolRate: 32 * (1 + this.getUp('cooling') * 0.22),
      maxHull: 100 + this.getUp('hull') * 28,
      maxShield: 45 + this.getUp('shield') * 20,
      shieldRegen: 7 * (1 + this.getUp('shield') * 0.18),
      empRadius: 230 + empLvl * 34,
      empCooldown: Math.max(7, 14 - empLvl),
      empStun: 4.2 + empLvl * 0.6
    };
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  bindInput() {
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      const isRepeat = e.repeat;
      this.keys.add(code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code) && this.mode === 'playing') {
        e.preventDefault();
      }
      if (isRepeat) return;
      if (code === 'Escape' || code === 'KeyP') {
        if (this.mode === 'playing') this.setPaused(true);
        else if (this.mode === 'paused') this.setPaused(false);
      } else if (code === 'KeyM') {
        this.toggleMute();
      } else if (code === 'Space' && this.mode === 'playing') {
        this.throwTethered();
      } else if (code === 'KeyQ' && this.mode === 'playing') {
        this.triggerEmp();
      } else if (code === 'KeyF' && this.mode === 'playing' && this.shift && this.shift.quotaMet) {
        this.finishShift('extracted');
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    this.canvas.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    this.canvas.addEventListener('mousedown', (e) => {
      this.sound.unlock();
      if (e.button === 0) this.mouse.left = true;
      if (e.button === 2) this.mouse.right = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) {
        if (this.mouse.right && this.mode === 'playing' && this.shift && this.shift.tetheredIds.length > 0) {
          this.throwTethered();
        }
        this.mouse.right = false;
      }
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.left = false;
      this.mouse.right = false;
    });
  }

  bindUI() {
    document.getElementById('btn-play').addEventListener('click', () => {
      this.sound.unlock();
      this.sound.click();
      this.startShift(this.save.selectedSector);
    });
    document.getElementById('btn-open-hangar-title').addEventListener('click', () => {
      this.sound.unlock();
      this.sound.click();
      this.openHangar();
    });
    document.getElementById('btn-launch-sector').addEventListener('click', () => {
      this.sound.unlock();
      this.sound.click();
      this.startShift(this.save.selectedSector);
    });
    document.getElementById('btn-emp').addEventListener('click', () => {
      this.sound.unlock();
      if (this.mode === 'playing') this.triggerEmp();
    });
    document.getElementById('btn-mute').addEventListener('click', () => this.toggleMute());
    document.getElementById('btn-pause').addEventListener('click', () => {
      if (this.mode === 'playing') this.setPaused(true);
    });
    document.getElementById('btn-resume').addEventListener('click', () => this.setPaused(false));
    document.getElementById('btn-abort-shift').addEventListener('click', () => this.finishShift('aborted'));
    document.getElementById('btn-extract-now').addEventListener('click', () => {
      if (this.shift && this.shift.quotaMet) this.finishShift('extracted');
    });
    document.getElementById('btn-summary-hangar').addEventListener('click', () => {
      this.sound.click();
      if (this.pendingRelicUnlock) {
        this.pendingRelicUnlock = false;
        this.openRelicDraft();
      } else {
        this.openHangar();
      }
    });
    document.getElementById('btn-summary-retry').addEventListener('click', () => {
      this.sound.click();
      this.pendingRelicUnlock = false;
      this.startShift(this.save.selectedSector);
    });
    document.getElementById('btn-skip-relic').addEventListener('click', () => {
      this.sound.click();
      this.save.credits += 180;
      this.persist();
      this.openHangar();
    });
    document.getElementById('chk-auto-tractor').checked = !!this.save.settings.autoTractor;
    document.getElementById('chk-auto-tractor').addEventListener('change', (e) => {
      this.save.settings.autoTractor = e.target.checked;
      this.persist();
    });
    document.getElementById('btn-reset-save').addEventListener('click', () => {
      if (confirm('Сбросить весь прогресс, кредиты, модули и достижения?')) {
        this.save = createInitialSave();
        this.persist();
        document.getElementById('chk-auto-tractor').checked = true;
        this.renderHangar();
        this.updateTitleInfo();
        this.toast('Прогресс сброшен', '');
      }
    });
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.click();
        this.activeTab = btn.dataset.tab;
        this.renderHangar();
      });
    });
  }

  toggleMute() {
    this.sound.unlock();
    this.save.settings.muted = !this.save.settings.muted;
    this.sound.setMuted(this.save.settings.muted);
    this.updateMuteIcons();
    this.persist();
  }

  updateMuteIcons() {
    document.getElementById('icon-sound-on').classList.toggle('hidden', this.save.settings.muted);
    document.getElementById('icon-sound-off').classList.toggle('hidden', !this.save.settings.muted);
  }

  showOnlyScreen(id) {
    ['screen-title', 'screen-hangar', 'screen-relic', 'screen-summary', 'screen-pause'].forEach((sid) => {
      document.getElementById(sid).classList.toggle('hidden', sid !== id);
    });
    document.getElementById('hud').classList.toggle('hidden', id !== null && id !== 'screen-pause');
  }

  toast(text, tone = '') {
    const el = document.getElementById('toast');
    el.textContent = text;
    el.className = `toast-banner show ${tone}`;
    this.toastTimer = 2.6;
  }

  unlockAch(id) {
    if (this.save.achievements[id]) return;
    this.save.achievements[id] = true;
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (ach) this.toast(`Достижение: ${ach.name}`, 'emerald');
    this.persist();
  }

  updateTitleInfo() {
    const el = document.getElementById('title-save-info');
    if (this.save.stats.shiftsCompleted > 0 || this.save.credits > 0) {
      const mins = Math.floor(this.save.stats.playtimeSeconds / 60);
      el.textContent = `Сохранение: ${this.save.credits} ₵ · ${this.save.cores} ядер · Сектор ${this.save.unlockedSector} · В игре ${mins} мин`;
    } else {
      el.textContent = 'Новое сохранение · Локальный прогресс в браузере (localStorage)';
    }
  }

  startShift(sectorNumber) {
    const cfg = getSectorConfig(sectorNumber);
    const stats = this.getStats();
    this.save.selectedSector = sectorNumber;
    this.persist();

    const bp = generateShipBlueprint(cfg);

    const drones = [];
    for (let i = 0; i < cfg.drones; i++) {
      const a = (i / Math.max(1, cfg.drones)) * Math.PI * 2;
      const r = cfg.shipRadius + rand(245, 355);
      const isLooter = i > 0 && Math.random() < (cfg.looterChance || 0);
      drones.push({
        id: i + 1,
        role: isLooter ? 'looter' : 'interceptor',
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        vx: 0,
        vy: 0,
        angle: a + Math.PI,
        hp: (isLooter ? 60 : 74) * (1 + (cfg.id - 1) * 0.22),
        maxHp: (isLooter ? 60 : 74) * (1 + (cfg.id - 1) * 0.22),
        fireCd: rand(1.4, 3.0),
        stunTimer: 0,
        carryingNodeId: null,
        flash: 0
      });
    }

    const anomalies = [];
    for (let i = 0; i < cfg.anomalies; i++) {
      const a = rand(0, Math.PI * 2);
      const d = rand(cfg.shipRadius + 175, cfg.shipRadius + 300);
      anomalies.push({
        x: Math.cos(a) * d,
        y: Math.sin(a) * d,
        radius: 148,
        strength: 120 + cfg.id * 12,
        phase: rand(0, Math.PI * 2)
      });
    }

    this.shift = {
      cfg,
      timeLeft: cfg.duration,
      greedTime: 0,
      greedBeatTimer: 0.9,
      quotaMet: false,
      mult: 1.0,
      earnedCredits: 0,
      earnedCores: 0,
      deliveredCount: 0,
      dronesKilled: 0,
      turretsCut: 0,
      reactorsSaved: 0,
      combo: 0,
      comboTimer: 0,
      blackMarketCounter: 0,
      echoCounter: 0,
      bay: { x: 0, y: cfg.shipRadius + 255, radius: stats.bayRadius },
      ship: bp.ship,
      tug: {
        x: 0,
        y: cfg.shipRadius + 150,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        hull: stats.maxHull,
        maxHull: stats.maxHull,
        shield: stats.maxShield,
        maxShield: stats.maxShield,
        shieldDelay: 0,
        heat: 0,
        overheated: false,
        invuln: 0,
        empCd: 0,
        thrustInput: false,
        boosting: false
      },
      cam: { x: 0, y: 125, shake: 0 },
      hitstop: 0,
      nodes: bp.nodes,
      turrets: bp.turrets,
      vents: bp.vents,
      drones,
      anomalies,
      meteors: [],
      meteorWarnings: [],
      projectiles: [],
      particles: [],
      shockwaves: [],
      texts: [],
      arcs: [],
      meteorTimer: rand(2.2, 3.8),
      greedPodTimer: 11,
      cutterBeam: null,
      tetheredIds: []
    };

    this.mode = 'playing';
    this.showOnlyScreen(null);
    this.renderHudRelics();
    this.updateHud();
    this.toast(`${cfg.code}: ${cfg.name} — срезай броню и турели! Квота ${cfg.quota} ₵`, '');
  }

  setPaused(paused) {
    if (paused) {
      this.mode = 'paused';
      this.sound.setCutterActive(false);
      this.showOnlyScreen('screen-pause');
    } else {
      this.mode = 'playing';
      this.lastFrame = performance.now();
      this.showOnlyScreen(null);
    }
  }

  isNodeShielded(node) {
    if (!this.shift || node.shieldedBy == null) return false;
    return this.shift.nodes.some((p) => p.id === node.shieldedBy && p.attached);
  }

  spawnParticles(x, y, color, count = 10, speed = 135, life = 0.45) {
    if (!this.shift) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(speed * 0.28, speed);
      this.shift.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        color,
        life: rand(life * 0.55, life),
        maxLife: life,
        size: rand(1.6, 3.9)
      });
    }
  }

  spawnShockwave(x, y, maxRadius, color = '#22d3ee', duration = 0.35, lineWidth = 3) {
    if (!this.shift) return;
    this.shift.shockwaves.push({ x, y, r: 8, maxRadius, color, life: duration, maxLife: duration, lineWidth });
  }

  addFloat(x, y, text, color = '#fde68a', size = 14) {
    if (!this.shift) return;
    this.shift.texts.push({ x, y, vy: -48, text, color, size, life: 1.05, maxLife: 1.05 });
  }

  triggerEmp() {
    const s = this.shift;
    if (!s || s.tug.empCd > 0) return;
    const stats = this.getStats();
    s.tug.empCd = stats.empCooldown;
    const overcharge = this.getRelic('emp_overcharge');
    const coolFrac = overcharge > 0 ? 0.85 : 0.45;
    s.tug.heat = Math.max(0, s.tug.heat - stats.heatCap * coolFrac);
    s.tug.overheated = false;
    s.cam.shake = Math.min(18, s.cam.shake + 8);
    this.sound.empPulse();
    this.spawnShockwave(s.tug.x, s.tug.y, stats.empRadius, '#38bdf8', 0.48, 4.5);
    this.spawnShockwave(s.tug.x, s.tug.y, stats.empRadius * 0.65, '#a855f7', 0.35, 2.5);
    this.spawnParticles(s.tug.x, s.tug.y, '#7dd3fc', 26, 220, 0.52);

    let affected = 0;
    for (let i = s.drones.length - 1; i >= 0; i--) {
      const dr = s.drones[i];
      if (dist(s.tug.x, s.tug.y, dr.x, dr.y) <= stats.empRadius) {
        dr.stunTimer = Math.max(dr.stunTimer, stats.empStun);
        dr.carryingNodeId = null;
        dr.flash = 0.16;
        affected++;
        if (overcharge > 0) {
          dr.hp -= 65 * overcharge;
          if (dr.hp <= 0) this.killDrone(dr, false);
        }
      }
    }
    for (let i = s.turrets.length - 1; i >= 0; i--) {
      const tr = s.turrets[i];
      if (dist(s.tug.x, s.tug.y, tr.x, tr.y) <= stats.empRadius) {
        tr.stunTimer = Math.max(tr.stunTimer, stats.empStun);
        tr.telegraph = 0;
        tr.flash = 0.16;
        affected++;
        if (overcharge > 0) {
          tr.hp -= 65 * overcharge;
          if (tr.hp <= 0) this.destroyTurret(tr, false);
        }
      }
    }
    // Clear enemy projectiles in EMP radius
    for (let i = s.projectiles.length - 1; i >= 0; i--) {
      const p = s.projectiles[i];
      if (dist(s.tug.x, s.tug.y, p.x, p.y) <= stats.empRadius) {
        this.spawnParticles(p.x, p.y, '#38bdf8', 4, 90, 0.25);
        s.projectiles.splice(i, 1);
      }
    }
    // Knock back meteors
    for (const m of s.meteors) {
      const d = dist(s.tug.x, s.tug.y, m.x, m.y);
      if (d <= stats.empRadius && d > 1) {
        m.vx += ((m.x - s.tug.x) / d) * 260;
        m.vy += ((m.y - s.tug.y) / d) * 260;
      }
    }
    this.addFloat(s.tug.x, s.tug.y - 32, affected > 0 ? `EMP! ОГЛУШЕНО: ${affected}` : 'EMP · ОХЛАЖДЕНИЕ', '#7dd3fc', 15);
    this.updateHud();
  }

  throwTethered() {
    const s = this.shift;
    if (!s || s.tetheredIds.length === 0) return;
    const stats = this.getStats();
    const angle = s.tug.angle;
    let launched = 0;

    for (const nid of s.tetheredIds) {
      const n = s.nodes.find((item) => item.id === nid && !item.attached);
      if (!n) continue;
      const spread = (launched - (s.tetheredIds.length - 1) / 2) * 0.08;
      const a = angle + spread;
      const spd = stats.throwSpeed / Math.sqrt(n.type.mass);
      n.vx = Math.cos(a) * spd + s.tug.vx * 0.35;
      n.vy = Math.sin(a) * spd + s.tug.vy * 0.35;
      n.vrot = rand(-6, 6);
      n.thrownTimer = 1.65;
      launched++;
    }

    if (launched > 0) {
      s.tetheredIds = [];
      // Subtle recoil on tug
      s.tug.vx -= Math.cos(angle) * 55;
      s.tug.vy -= Math.sin(angle) * 55;
      s.cam.shake = Math.min(12, s.cam.shake + 3.5);
      this.spawnShockwave(s.tug.x + Math.cos(angle) * 26, s.tug.y + Math.sin(angle) * 26, 62, '#22d3ee', 0.24, 2.5);
      this.sound.kineticThrow();
    }
  }

  damageTug(amount, srcX, srcY) {
    const s = this.shift;
    if (!s || s.tug.invuln > 0) return;
    const arm = 1 - Math.min(0.6, this.getRelic('reactive_armor') * 0.22);
    let dmg = amount * arm;
    s.tug.shieldDelay = 3.2;
    s.tug.invuln = 0.32;
    s.cam.shake = Math.min(18, s.cam.shake + 9);
    this.sound.hit();

    if (s.tug.shield > 0) {
      const absorbed = Math.min(s.tug.shield, dmg);
      s.tug.shield -= absorbed;
      dmg -= absorbed;
      this.spawnParticles(s.tug.x, s.tug.y, '#22d3ee', 10, 150, 0.38);
    }
    if (dmg > 0) {
      s.tug.hull = Math.max(0, s.tug.hull - dmg);
      this.spawnParticles(s.tug.x, s.tug.y, '#ef4444', 14, 175, 0.48);
      this.addFloat(s.tug.x, s.tug.y - 24, `-${Math.round(dmg)} HP`, '#fca5a5', 14);
    }

    const pushA = Math.atan2(s.tug.y - srcY, s.tug.x - srcX);
    s.tug.vx += Math.cos(pushA) * 145;
    s.tug.vy += Math.sin(pushA) * 145;

    if (s.tug.hull <= 0) {
      this.sound.explosion();
      this.finishShift('destroyed');
    }
  }

  detachNode(node) {
    const s = this.shift;
    node.attached = false;
    const pushA = Math.atan2(node.y - s.ship.y, node.x - s.ship.x);
    node.vx = Math.cos(pushA) * rand(56, 98);
    node.vy = Math.sin(pushA) * rand(56, 98);
    node.vrot = rand(-2.4, 2.4);
    s.hitstop = node.isArmor ? 0.048 : 0.03;
    s.cam.shake = Math.min(15, s.cam.shake + (node.isArmor ? 7.5 : 4.2));
    this.spawnParticles(node.x, node.y, node.type.glow, node.isArmor ? 26 : 18, node.isArmor ? 195 : 165, 0.55);

    if (node.isArmor) {
      this.sound.armorBreach();
      this.spawnShockwave(node.x, node.y, 78, '#fbbf24', 0.32, 3);
      this.addFloat(node.x, node.y - 16, 'ОТСЕК ВСКРЫТ!', '#fde68a', 15);
      this.save.stats.armorBreached += 1;
      this.unlockAch('armor_breach');
    } else {
      this.sound.cutSnap();
      this.spawnShockwave(node.x, node.y, 42, node.type.glow, 0.22, 2);
    }
    this.unlockAch('first_cut');

    if (this.getRelic('cryo_vent') > 0) {
      const cool = 0.15 * this.getRelic('cryo_vent') * this.getStats().heatCap;
      s.tug.heat = Math.max(0, s.tug.heat - cool);
    }
    if (node.type.id === 'REACTOR') {
      this.toast('ВНИМАНИЕ: реактор нестабилен — доставь в шлюз или брось в дрона!', 'danger');
    }
  }

  destroyTurret(tr, isKinetic = false) {
    const s = this.shift;
    const idx = s.turrets.indexOf(tr);
    if (idx === -1) return;
    s.turrets.splice(idx, 1);
    s.turretsCut += 1;
    s.dronesKilled += 1;
    this.save.stats.turretsCut += 1;
    this.save.stats.dronesKilled += 1;
    if (this.save.stats.dronesKilled >= 5) this.unlockAch('drone_hunter');
    if (isKinetic) {
      this.save.stats.kineticKills += 1;
      this.unlockAch('kinetic_kill');
      this.addFloat(tr.x, tr.y - 22, 'ТАРАН ТУРЕЛИ!', '#fb923c', 16);
    } else {
      this.addFloat(tr.x, tr.y - 18, 'ТУРЕЛЬ СРЕЗАНА!', '#fecdd3', 15);
    }
    this.sound.explosion();
    s.hitstop = 0.045;
    s.cam.shake = Math.min(18, s.cam.shake + 9);
    this.spawnShockwave(tr.x, tr.y, 82, '#fb7185', 0.34, 3);
    this.spawnParticles(tr.x, tr.y, '#fb7185', 24, 195, 0.58);

    const outA = Math.atan2(tr.y - s.ship.y, tr.x - s.ship.x);
    s.nodes.push({
      id: Math.random(),
      type: SALVAGE_TYPES.TURRET_CORE,
      attached: false,
      isArmor: false,
      shieldedBy: null,
      x: tr.x,
      y: tr.y,
      vx: Math.cos(outA) * 75,
      vy: Math.sin(outA) * 75,
      rot: tr.aimAngle,
      vrot: rand(-2.5, 2.5),
      hp: 40,
      maxHp: 40,
      flash: 0,
      countdown: 0,
      thrownTimer: 0,
      alarmTick: 0
    });
  }

  killDrone(dr, isKinetic = false) {
    const s = this.shift;
    const idx = s.drones.indexOf(dr);
    if (idx === -1) return;
    s.drones.splice(idx, 1);
    s.dronesKilled += 1;
    this.save.stats.dronesKilled += 1;
    if (this.save.stats.dronesKilled >= 5) this.unlockAch('drone_hunter');
    if (isKinetic) {
      this.save.stats.kineticKills += 1;
      this.unlockAch('kinetic_kill');
      this.addFloat(dr.x, dr.y - 22, 'ОРБИТАЛЬНЫЙ БИЛЬЯРД!', '#fb923c', 16);
    } else {
      this.addFloat(dr.x, dr.y - 16, dr.role === 'looter' ? 'МАРОДЁР СБИТ!' : 'ДРОН СБИТ!', '#fca5a5', 14);
    }
    this.sound.explosion();
    s.hitstop = isKinetic ? 0.05 : 0.032;
    s.cam.shake = Math.min(17, s.cam.shake + 8);
    this.spawnShockwave(dr.x, dr.y, 74, dr.role === 'looter' ? '#d946ef' : '#ef4444', 0.3, 3);
    this.spawnParticles(dr.x, dr.y, dr.role === 'looter' ? '#e879f9' : '#ef4444', 24, 195, 0.56);

    s.nodes.push({
      id: Math.random(),
      type: dr.role === 'looter' || Math.random() < 0.4 ? SALVAGE_TYPES.DATA_CORE : SALVAGE_TYPES.ALLOY,
      attached: false,
      isArmor: false,
      shieldedBy: null,
      x: dr.x,
      y: dr.y,
      vx: rand(-35, 35),
      vy: rand(-35, 35),
      rot: 0,
      vrot: 2,
      hp: 10,
      maxHp: 10,
      flash: 0,
      countdown: 0,
      thrownTimer: 0,
      alarmTick: 0
    });
  }

  deliverNode(node) {
    const s = this.shift;
    const stats = this.getStats();
    s.combo = s.comboTimer > 0 ? s.combo + 1 : 1;
    s.comboTimer = 6.8;

    const comboBonus = 1 + Math.min(0.9, (s.combo - 1) * 0.1);
    const isThrown = node.thrownTimer > 0;
    const throwBonus = isThrown ? (1.2 + this.getRelic('kinetic_slam') * 0.35) : 1.0;

    let echoBonus = 1;
    if (this.getRelic('echo_scanner') > 0) {
      s.echoCounter += 1;
      if (s.echoCounter % 4 === 0) {
        echoBonus = 1 + 0.6 * this.getRelic('echo_scanner');
        this.addFloat(s.bay.x, s.bay.y - 52, 'ЭХО-БОНУС!', '#a5b4fc', 13);
      }
    }

    let reactorMult = 1;
    if (node.type.id === 'REACTOR') {
      reactorMult = 2.5;
      s.reactorsSaved += 1;
      this.save.stats.reactorsSaved += 1;
      this.unlockAch('reactor_hero');
      if (this.getRelic('thermo_yield') > 0) {
        s.tug.heat = 0;
        s.tug.shield = Math.min(s.tug.maxShield, s.tug.shield + s.tug.maxShield * 0.3);
      }
    }

    const credits = Math.round(node.type.value * s.cfg.valueMult * stats.valueMult * s.mult * comboBonus * echoBonus * reactorMult * throwBonus);
    s.earnedCredits += credits;
    s.deliveredCount += 1;
    this.save.stats.totalDelivered += 1;

    let cores = node.type.cores;
    if (this.getRelic('black_market') > 0) {
      s.blackMarketCounter += 1;
      if (s.blackMarketCounter % 8 === 0) cores += this.getRelic('black_market');
    }
    s.earnedCores += cores;

    if (node.type.id === 'CRYO_CELL') {
      s.tug.heat = Math.max(0, s.tug.heat - stats.heatCap * 0.55);
      s.tug.overheated = false;
      s.tug.empCd = Math.max(0, s.tug.empCd - 4);
      this.addFloat(s.tug.x, s.tug.y - 26, 'КРИО -55% · EMP -4с', '#38bdf8', 13);
    }
    if (node.type.id === 'REPAIR_CELL') {
      const heal = s.tug.maxHull * 0.25;
      s.tug.hull = Math.min(s.tug.maxHull, s.tug.hull + heal);
      this.addFloat(s.tug.x, s.tug.y - 26, `+${Math.round(heal)} HP`, '#34d399', 13);
    }
    if (this.getRelic('nano_welder') > 0) {
      s.tug.hull = Math.min(s.tug.maxHull, s.tug.hull + 3 * this.getRelic('nano_welder'));
    }

    this.spawnParticles(s.bay.x, s.bay.y, node.type.glow, 18, 160, 0.48);
    this.spawnShockwave(s.bay.x, s.bay.y, s.bay.radius * 0.85, isThrown ? '#fb923c' : node.type.glow, 0.28, 2.5);
    const label = `${isThrown ? 'БРОСОК! ' : ''}+${credits} ₵${cores > 0 ? ` +${cores} яд.` : ''}`;
    this.addFloat(node.x, node.y - 12, label, isThrown ? '#fdba74' : cores > 0 ? '#67e8f9' : '#fde68a', cores > 0 || isThrown ? 16 : 14);
    this.sound.deliver(s.combo, cores > 0 || reactorMult > 1, isThrown);

    if (this.save.stats.totalDelivered >= 100) this.unlockAch('master_salvager');

    if (!s.quotaMet && s.earnedCredits >= s.cfg.quota) {
      s.quotaMet = true;
      this.unlockAch('quota_met');
      this.sound.extract();
      this.toast('КВОТА ВЫПОЛНЕНА! Жми F для эвакуации или рискуй за ×2.5!', 'emerald');
    }
  }

  finishShift(outcome) {
    const s = this.shift;
    if (!s) return;
    this.sound.setCutterActive(false);

    let keepRatio = 1.0;
    let bonusCredits = 0;
    let bonusCores = 0;
    let title = 'Эвакуация завершена';
    let kicker = 'Успешная смена';
    let desc = '';

    if (outcome === 'extracted') {
      keepRatio = 1.0;
      bonusCores = s.cfg.rewardCores;
      bonusCredits = Math.round(s.cfg.quota * 0.25 * s.mult);
      this.save.stats.shiftsCompleted += 1;
      if (s.mult >= 1.6) this.unlockAch('greed_runner');
      if (s.cfg.id >= this.save.unlockedSector) {
        this.save.unlockedSector = s.cfg.id + 1;
        this.save.selectedSector = this.save.unlockedSector;
        this.pendingRelicUnlock = true;
        if (this.save.unlockedSector >= 3) this.unlockAch('sector_3');
        if (this.save.unlockedSector >= 5) this.unlockAch('sector_5');
      }
      desc = `Квота сектора ${s.cfg.code} закрыта с множителем ×${s.mult.toFixed(2)}. Получена премия за контракт и доступ к следующему кораблю.`;
      this.sound.extract();
    } else if (outcome === 'timeout') {
      keepRatio = s.quotaMet ? 1.0 : 0.72;
      if (s.quotaMet) {
        bonusCores = s.cfg.rewardCores;
        title = 'Авто-эвакуация: план закрыт';
        kicker = 'Время смены истекло';
        desc = 'Квота была закрыта до конца смены — станция сохранила всю добычу и награду контракта.';
      } else {
        title = 'Время вышло: квота не закрыта';
        kicker = 'Частичная эвакуация';
        desc = 'Орбитальное окно закрылось. Станция удержала 28% выручки, остальное начислено на счёт для апгрейдов.';
      }
    } else if (outcome === 'destroyed') {
      keepRatio = 0.55;
      title = 'Буксир потерян';
      kicker = 'Аварийная капсула';
      desc = 'Корпус пробит. Дрон-спасатель вытащил экипаж и 55% собранных кредитов и ядер. Используй EMP (Q), срезай турели и усиливай щит.';
    } else {
      keepRatio = 0.5;
      title = 'Смена прервана';
      kicker = 'Досрочный возврат';
      desc = 'Вы вернулись в док. Начислено 50% собранного лома.';
    }

    const totalCredits = Math.round(s.earnedCredits * keepRatio) + bonusCredits;
    const totalCores = Math.floor(s.earnedCores * keepRatio) + bonusCores;
    this.save.credits += totalCredits;
    this.save.cores += totalCores;
    this.save.stats.totalCredits += totalCredits;
    if (totalCredits > this.save.stats.bestShiftCredits) {
      this.save.stats.bestShiftCredits = totalCredits;
    }
    if (totalCredits >= 2500) this.unlockAch('big_haul');
    this.persist();

    document.getElementById('summary-kicker').textContent = kicker;
    document.getElementById('summary-title').textContent = title;
    document.getElementById('summary-desc').textContent = desc;
    document.getElementById('summary-stats').innerHTML = `
      <div class="summary-box"><div class="sb-val" style="color:#fde68a">+${totalCredits} ₵</div><div class="sb-lbl">Заработано</div></div>
      <div class="summary-box"><div class="sb-val" style="color:#67e8f9">+${totalCores}</div><div class="sb-lbl">Энергоядер</div></div>
      <div class="summary-box"><div class="sb-val">×${s.mult.toFixed(2)}</div><div class="sb-lbl">Множитель</div></div>
      <div class="summary-box"><div class="sb-val">${s.deliveredCount}</div><div class="sb-lbl">Сдано объектов</div></div>
      <div class="summary-box"><div class="sb-val">${s.dronesKilled}</div><div class="sb-lbl">Дронов / турелей</div></div>
      <div class="summary-box"><div class="sb-val">${s.reactorsSaved}</div><div class="sb-lbl">Реакторов спасено</div></div>
    `;
    document.getElementById('btn-summary-hangar').textContent = this.pendingRelicUnlock ? 'Выбрать новый модуль' : 'В ангар станции';

    this.shift = null;
    this.mode = 'summary';
    this.showOnlyScreen('screen-summary');
    this.updateTitleInfo();
  }

  openRelicDraft() {
    this.mode = 'relic';
    const pool = [...RELICS].sort(() => Math.random() - 0.5).slice(0, 3);
    const container = document.getElementById('relic-choices');
    container.innerHTML = '';
    pool.forEach((relic) => {
      const owned = this.getRelic(relic.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'relic-card';
      card.innerHTML = `
        <div class="relic-rarity rarity-${relic.rarity}">${relic.rarity}${owned ? ` · УР. ${owned} → ${owned + 1}` : ''}</div>
        <div class="relic-name" style="color:${relic.color}">${relic.name}</div>
        <div class="relic-desc">${relic.desc}</div>
      `;
      card.addEventListener('click', () => {
        this.sound.upgrade();
        this.save.relics[relic.id] = owned + 1;
        const totalRelics = Object.values(this.save.relics).reduce((a, b) => a + b, 0);
        if (totalRelics >= 3) this.unlockAch('relic_collector');
        this.persist();
        this.toast(`Установлен модуль: ${relic.name}`, 'emerald');
        this.openHangar();
      });
      container.appendChild(card);
    });
    this.showOnlyScreen('screen-relic');
  }

  openHangar() {
    this.mode = 'hangar';
    this.sound.setCutterActive(false);
    this.renderHangar();
    this.showOnlyScreen('screen-hangar');
  }

  renderHangar() {
    document.getElementById('hangar-credits').textContent = `${this.save.credits} ₵`;
    document.getElementById('hangar-cores').textContent = `${this.save.cores} ядер`;

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
    });
    document.getElementById('tab-upgrades').classList.toggle('hidden', this.activeTab !== 'upgrades');
    document.getElementById('tab-relics').classList.toggle('hidden', this.activeTab !== 'relics');
    document.getElementById('tab-codex').classList.toggle('hidden', this.activeTab !== 'codex');

    const maxShown = Math.max(SECTORS.length, this.save.unlockedSector);
    const sectorBar = document.getElementById('sector-bar');
    sectorBar.innerHTML = '';
    for (let i = 1; i <= maxShown; i++) {
      const cfg = getSectorConfig(i);
      const locked = i > this.save.unlockedSector;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sector-card ${this.save.selectedSector === i ? 'selected' : ''}`;
      btn.disabled = locked;
      btn.innerHTML = `
        <div class="sector-code">${cfg.code} ${locked ? '· ЗАКРЫТ' : ''}</div>
        <div class="sector-name">${cfg.name}</div>
        <div class="sector-meta">Квота ${cfg.quota} ₵ · Турелей ${cfg.turrets}</div>
      `;
      btn.addEventListener('click', () => {
        this.sound.click();
        this.save.selectedSector = i;
        this.persist();
        this.renderHangar();
      });
      sectorBar.appendChild(btn);
    }

    const grid = document.getElementById('upgrades-grid');
    grid.innerHTML = '';
    UPGRADE_BRANCHES.forEach((branch) => {
      const card = document.createElement('div');
      card.className = 'branch-card';
      card.innerHTML = `<div class="branch-head" style="color:${branch.color}">${branch.title}</div>`;
      branch.upgrades.forEach((up) => {
        const lvl = this.getUp(up.id);
        const cost = getUpgradeCost(up.id, lvl);
        const canAfford = cost && this.save.credits >= cost.credits && this.save.cores >= cost.cores;
        const row = document.createElement('div');
        row.className = 'up-row';
        row.innerHTML = `
          <div>
            <div class="up-name">${up.name} <span style="color:var(--text-dim);font-weight:500">(${lvl}/${up.maxLevel})</span></div>
            <div class="up-desc">${up.desc}</div>
            <div class="up-stat">${up.fmt(lvl)}${cost ? ` → ${up.fmt(lvl + 1)}` : ' · МАКС'}</div>
          </div>
        `;
        const buyBtn = document.createElement('button');
        buyBtn.type = 'button';
        buyBtn.className = `btn btn-sm up-buy ${canAfford ? 'btn-primary' : ''}`;
        buyBtn.disabled = !canAfford;
        if (cost) {
          buyBtn.innerHTML = `<span class="cost-line">${cost.credits} ₵</span>${cost.cores > 0 ? `<span class="cost-core">+${cost.cores} яд.</span>` : ''}`;
          buyBtn.addEventListener('click', () => {
            this.save.credits -= cost.credits;
            this.save.cores -= cost.cores;
            this.save.upgrades[up.id] = lvl + 1;
            this.sound.upgrade();
            this.persist();
            this.renderHangar();
          });
        } else {
          buyBtn.textContent = 'МАКС';
        }
        row.appendChild(buyBtn);
        card.appendChild(row);
      });
      grid.appendChild(card);
    });

    const rList = document.getElementById('hangar-relics-list');
    rList.innerHTML = '';
    RELICS.forEach((relic) => {
      const cnt = this.getRelic(relic.id);
      const item = document.createElement('div');
      item.className = `codex-item ${cnt > 0 ? 'done' : ''}`;
      item.innerHTML = `
        <div class="c-name"><span style="color:${cnt > 0 ? relic.color : 'var(--text-muted)'}">${relic.name}</span><span class="tabular">${cnt > 0 ? `×${cnt}` : '—'}</span></div>
        <div class="c-desc">${relic.desc}</div>
      `;
      rList.appendChild(item);
    });

    const mins = Math.floor(this.save.stats.playtimeSeconds / 60);
    document.getElementById('codex-stats').innerHTML = `
      <div class="summary-box"><div class="sb-val">${this.save.stats.shiftsCompleted}</div><div class="sb-lbl">Смен закрыто</div></div>
      <div class="summary-box"><div class="sb-val">${this.save.stats.totalDelivered}</div><div class="sb-lbl">Сдано объектов</div></div>
      <div class="summary-box"><div class="sb-val">${mins} мин</div><div class="sb-lbl">Время в космосе</div></div>
    `;
    const cSalv = document.getElementById('codex-salvage');
    cSalv.innerHTML = Object.values(SALVAGE_TYPES).map((t) => `
      <div class="codex-item">
        <div class="c-name"><span style="color:${t.color}">${t.name}</span><span class="tabular">${t.value} ₵${t.cores ? ` · ${t.cores} яд.` : ''}</span></div>
        <div class="c-desc">${t.desc}</div>
      </div>
    `).join('');
    const cAch = document.getElementById('codex-ach');
    cAch.innerHTML = ACHIEVEMENTS.map((a) => {
      const ok = !!this.save.achievements[a.id];
      return `
        <div class="codex-item ${ok ? 'done' : ''}">
          <div class="c-name"><span>${a.name}</span><span style="color:${ok ? 'var(--emerald)' : 'var(--text-dim)'}">${ok ? 'ОТКРЫТО' : 'В ПРОЦЕССЕ'}</span></div>
          <div class="c-desc">${a.desc}</div>
        </div>
      `;
    }).join('');
  }

  renderHudRelics() {
    const strip = document.getElementById('hud-relics');
    const items = RELICS.filter((r) => this.getRelic(r.id) > 0);
    strip.innerHTML = items.map((r) => `<span class="relic-chip" style="border-color:${r.color}55;color:${r.color}">${r.name} ×${this.getRelic(r.id)}</span>`).join('');
  }

  updateHud() {
    const s = this.shift;
    if (!s) return;
    const stats = this.getStats();
    const mm = String(Math.floor(Math.max(0, s.timeLeft) / 60)).padStart(2, '0');
    const ss = String(Math.floor(Math.max(0, s.timeLeft) % 60)).padStart(2, '0');
    document.getElementById('hud-sector-code').textContent = `${s.cfg.code} · ${s.cfg.name}`;
    document.getElementById('hud-timer').textContent = `${mm}:${ss}`;
    document.getElementById('hud-phase').textContent = s.quotaMet ? 'Фаза Жадности — риск/бонус' : 'Вскрой броню · закрой квоту';
    document.getElementById('sector-card').className = `hud-card ${s.quotaMet ? 'accent-emerald' : s.timeLeft < 18 ? 'accent-danger' : ''}`;

    const qPct = clamp((s.earnedCredits / s.cfg.quota) * 100, 0, 100);
    document.getElementById('hud-quota').textContent = `${s.earnedCredits} / ${s.cfg.quota}`;
    document.getElementById('meter-quota').style.width = `${qPct}%`;
    document.getElementById('hud-mult').textContent = `Множитель ×${s.mult.toFixed(2)}`;
    document.getElementById('quota-card').className = `hud-card ${s.quotaMet ? 'accent-emerald' : 'accent-amber'}`;
    document.getElementById('hud-wallet').textContent = `${s.earnedCredits} ₵`;
    document.getElementById('hud-cores').textContent = `Ядер: +${s.earnedCores} · Комбо ×${Math.max(1, s.combo)}`;

    const hullPct = clamp((s.tug.hull / s.tug.maxHull) * 100, 0, 100);
    document.getElementById('hud-hull').textContent = `${Math.ceil(s.tug.hull)} / ${Math.round(s.tug.maxHull)}`;
    const mh = document.getElementById('meter-hull');
    mh.style.width = `${hullPct}%`;
    mh.classList.toggle('low', hullPct < 35);
    document.getElementById('hull-card').className = `hud-card ${hullPct < 30 ? 'accent-danger' : ''}`;
    document.getElementById('hud-shield-text').textContent = `Щит: ${Math.floor(s.tug.shield)} / ${Math.round(s.tug.maxShield)}`;
    document.getElementById('meter-shield').style.width = `${clamp((s.tug.shield / s.tug.maxShield) * 100, 0, 100)}%`;

    const heatPct = clamp((s.tug.heat / stats.heatCap) * 100, 0, 100);
    document.getElementById('hud-heat').textContent = `${Math.round(heatPct)}%`;
    const mheat = document.getElementById('meter-heat');
    mheat.style.width = `${heatPct}%`;
    mheat.classList.toggle('over', s.tug.overheated);
    document.getElementById('hud-heat-state').textContent = s.tug.overheated ? 'ПЕРЕГРЕВ! Жми Q (EMP)' : (heatPct >= 60 && this.getRelic('overclock') > 0 ? 'Форсаж +55% урона' : 'Норма');
    document.getElementById('heat-card').className = `hud-card ${s.tug.overheated ? 'accent-danger' : ''}`;

    // Multi-magnet card
    document.getElementById('hud-magnet').textContent = `${s.tetheredIds.length} / ${stats.magnetSlots}`;
    document.getElementById('hud-magnet-hint').textContent = s.tetheredIds.length > 0 ? 'Space — бросок!' : 'Отрежь лом для захвата';
    document.getElementById('magnet-card').className = `hud-card ${s.tetheredIds.length > 0 ? 'accent-amber' : ''}`;

    // EMP pill
    const empBtn = document.getElementById('btn-emp');
    const empLabel = document.getElementById('hud-emp-label');
    if (s.tug.empCd <= 0) {
      empBtn.className = 'emp-pill ready';
      empLabel.textContent = 'EMP [Q]';
    } else {
      empBtn.className = 'emp-pill cooling';
      empLabel.textContent = `EMP ${s.tug.empCd.toFixed(1)}с`;
    }

    document.getElementById('btn-extract-now').classList.toggle('hidden', !s.quotaMet);
  }

  step(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        document.getElementById('toast').classList.remove('show');
      }
    }
    if (this.mode !== 'playing' || !this.shift) {
      this.demoBlueprint.ship.angle += 0.11 * dt;
      return;
    }

    const s = this.shift;
    this.save.stats.playtimeSeconds += dt;

    if (s.hitstop > 0) {
      s.hitstop -= dt;
      return;
    }

    const stats = this.getStats();
    s.timeLeft -= dt;
    if (s.timeLeft <= 0) {
      this.finishShift('timeout');
      return;
    }

    if (s.tug.empCd > 0) s.tug.empCd = Math.max(0, s.tug.empCd - dt);
    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) s.combo = 0;
    }

    // Greed phase scaling + subtle heartbeat + bonus rare pods
    if (s.quotaMet) {
      s.greedTime += dt;
      const gSpeed = 0.024 * (1 + this.getRelic('greed_protocol') * 0.5);
      s.mult = Math.min(2.5, 1 + s.greedTime * gSpeed);

      s.greedBeatTimer -= dt;
      if (s.greedBeatTimer <= 0) {
        s.greedBeatTimer = Math.max(0.48, 0.92 - (s.mult - 1) * 0.28);
        this.sound.greedBeat();
      }

      s.greedPodTimer -= dt;
      if (s.greedPodTimer <= 0) {
        s.greedPodTimer = 13.5;
        const a = Math.random() * Math.PI * 2;
        const d = s.cfg.shipRadius + 245;
        const t = Math.random() < 0.55 ? SALVAGE_TYPES.RELIC_POD : SALVAGE_TYPES.DATA_CORE;
        s.nodes.push({
          id: Math.random(),
          type: t,
          attached: false,
          isArmor: false,
          shieldedBy: null,
          x: Math.cos(a) * d,
          y: Math.sin(a) * d,
          vx: -Math.cos(a) * 28,
          vy: -Math.sin(a) * 28,
          rot: 0,
          vrot: 1.5,
          hp: t.hp,
          maxHp: t.hp,
          flash: 0,
          countdown: 0,
          thrownTimer: 0,
          alarmTick: 0
        });
        this.toast(`Редкий сигнал в Фазе Жадности: ${t.name}!`, '');
      }
    }

    // Tug propulsion & RCS thrusters
    let ix = 0, iy = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    const mag = Math.hypot(ix, iy);
    if (mag > 0) { ix /= mag; iy /= mag; }

    const boosting = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && !s.tug.overheated;
    s.tug.thrustInput = mag > 0;
    s.tug.boosting = boosting;

    const accel = stats.thrust * (boosting ? 1.6 : 1.0);
    s.tug.vx += ix * accel * dt;
    s.tug.vy += iy * accel * dt;
    const drag = Math.pow(0.16, dt);
    s.tug.vx *= drag;
    s.tug.vy *= drag;
    s.tug.x += s.tug.vx * dt;
    s.tug.y += s.tug.vy * dt;

    const maxWorld = s.cfg.shipRadius + 580;
    const td = Math.hypot(s.tug.x, s.tug.y);
    if (td > maxWorld) {
      const k = maxWorld / td;
      s.tug.x *= k;
      s.tug.y *= k;
    }

    // RCS exhaust sparks opposite movement vector
    if (mag > 0) {
      for (let i = 0; i < (boosting ? 2 : 1); i++) {
        s.particles.push({
          x: s.tug.x - ix * 17 + rand(-4, 4),
          y: s.tug.y - iy * 17 + rand(-4, 4),
          vx: -ix * rand(90, 175) + rand(-25, 25),
          vy: -iy * rand(90, 175) + rand(-25, 25),
          color: boosting ? '#22d3ee' : '#f59e0b',
          life: 0.24,
          maxLife: 0.24,
          size: boosting ? 3.3 : 2.1
        });
      }
      if (boosting) s.tug.heat = Math.min(stats.heatCap, s.tug.heat + 14 * dt);
    }

    if (s.tug.invuln > 0) s.tug.invuln -= dt;
    if (s.tug.shieldDelay > 0) s.tug.shieldDelay -= dt;
    else if (s.tug.shield < s.tug.maxShield) {
      s.tug.shield = Math.min(s.tug.maxShield, s.tug.shield + stats.shieldRegen * dt);
    }

    // Camera tracking
    s.cam.x += (s.tug.x - s.cam.x) * Math.min(1, dt * 6.8);
    s.cam.y += (s.tug.y - s.cam.y) * Math.min(1, dt * 6.8);
    s.cam.shake = Math.max(0, s.cam.shake - dt * 30);

    this.mouse.worldX = s.cam.x + (this.mouse.x - this.width / 2);
    this.mouse.worldY = s.cam.y + (this.mouse.y - this.height / 2);
    s.tug.angle = Math.atan2(this.mouse.worldY - s.tug.y, this.mouse.worldX - s.tug.x);

    // Rotate derelict ship & update attached positions first
    s.ship.angle += s.cfg.rotSpeed * dt;
    for (const n of s.nodes) {
      if (n.attached) {
        const wa = s.ship.angle + n.localAngle;
        n.x = s.ship.x + Math.cos(wa) * n.localDist;
        n.y = s.ship.y + Math.sin(wa) * n.localDist;
        n.rot = wa;
      }
    }
    for (const tr of s.turrets) {
      const wa = s.ship.angle + tr.localAngle;
      tr.x = s.ship.x + Math.cos(wa) * tr.localDist;
      tr.y = s.ship.y + Math.sin(wa) * tr.localDist;
    }
    for (const v of s.vents) {
      const wa = s.ship.angle + v.localAngle;
      v.x = s.ship.x + Math.cos(wa) * v.localDist;
      v.y = s.ship.y + Math.sin(wa) * v.localDist;
    }

    // Plasma Cutter logic (targets outer armor, exposed nodes, ship turrets & drones)
    s.cutterBeam = null;
    let cutterHitting = false;
    const cutting = this.mouse.left && !s.tug.overheated;
    if (cutting) {
      s.tug.heat += 25 * dt;
      if (s.tug.heat >= stats.heatCap) {
        s.tug.heat = stats.heatCap;
        s.tug.overheated = true;
        this.sound.overheat();
        this.toast('ПЕРЕГРЕВ РЕЗАКА — жди или сбрось через EMP (Q)!', 'danger');
      }

      const tx = s.tug.x + Math.cos(s.tug.angle) * stats.cutterRange;
      const ty = s.tug.y + Math.sin(s.tug.angle) * stats.cutterRange;
      let hitTarget = null;
      let hitKind = null;
      let bestDist = stats.cutterRange + 24;

      for (const node of s.nodes) {
        if (!node.attached || this.isNodeShielded(node)) continue;
        const dTug = dist(s.tug.x, s.tug.y, node.x, node.y);
        if (dTug > stats.cutterRange + node.type.radius) continue;
        const segD = this.pointToSegment(node.x, node.y, s.tug.x, s.tug.y, tx, ty);
        if (segD <= node.type.radius + 14 && dTug < bestDist) {
          bestDist = dTug;
          hitTarget = node;
          hitKind = 'node';
        }
      }
      for (const tr of s.turrets) {
        const dTug = dist(s.tug.x, s.tug.y, tr.x, tr.y);
        if (dTug > stats.cutterRange + 20) continue;
        const segD = this.pointToSegment(tr.x, tr.y, s.tug.x, s.tug.y, tx, ty);
        if (segD <= 22 && dTug < bestDist) {
          bestDist = dTug;
          hitTarget = tr;
          hitKind = 'turret';
        }
      }
      for (const dr of s.drones) {
        const dTug = dist(s.tug.x, s.tug.y, dr.x, dr.y);
        if (dTug > stats.cutterRange + 22) continue;
        const segD = this.pointToSegment(dr.x, dr.y, s.tug.x, s.tug.y, tx, ty);
        if (segD <= 24 && dTug < bestDist) {
          bestDist = dTug;
          hitTarget = dr;
          hitKind = 'drone';
        }
      }

      const heatRatio = s.tug.heat / stats.heatCap;
      let dmg = stats.cutterDps * dt;
      if (this.getRelic('overclock') > 0 && heatRatio >= 0.6) {
        dmg *= 1 + 0.55 * this.getRelic('overclock');
      }
      let isCrit = false;
      if (hitTarget && Math.random() < stats.critChance * dt * 3.5) {
        dmg *= 2.2;
        isCrit = true;
      }

      if (hitTarget) {
        cutterHitting = true;
        s.cutterBeam = { x: hitTarget.x, y: hitTarget.y, crit: isCrit, hitting: true };
        const qRelic = this.getRelic('quantum_lance');
        if (hitKind === 'node') {
          const isHeavy = hitTarget.isArmor || hitTarget.type.id === 'REACTOR' || hitTarget.type.id === 'RELIC_POD';
          hitTarget.hp -= dmg * (isHeavy ? 1 + 0.38 * qRelic : 1);
          hitTarget.flash = 0.09;
          if (Math.random() < 0.65) this.spawnParticles(hitTarget.x, hitTarget.y, isCrit ? '#ffffff' : '#fbbf24', 1, 145, 0.26);
          if (hitTarget.hp <= 0) this.detachNode(hitTarget);
        } else if (hitKind === 'turret') {
          hitTarget.hp -= dmg * (1 + 0.38 * qRelic);
          hitTarget.flash = 0.09;
          if (Math.random() < 0.65) this.spawnParticles(hitTarget.x, hitTarget.y, '#fb7185', 1, 145, 0.26);
          if (hitTarget.hp <= 0) this.destroyTurret(hitTarget, false);
        } else {
          hitTarget.hp -= dmg * (1 + 0.38 * qRelic);
          hitTarget.flash = 0.09;
          if (Math.random() < 0.65) this.spawnParticles(hitTarget.x, hitTarget.y, '#fca5a5', 1, 145, 0.26);
          if (hitTarget.hp <= 0) this.killDrone(hitTarget, false);
        }

        // Chain arc relic jumps to adjacent exposed node or turret
        if (this.getRelic('chain_arc') > 0 && Math.random() < dt * 4.5) {
          const sec = s.nodes.find((n) => n !== hitTarget && n.attached && !this.isNodeShielded(n) && dist(n.x, n.y, hitTarget.x, hitTarget.y) < 145);
          if (sec) {
            sec.hp -= dmg * 0.48 * this.getRelic('chain_arc');
            sec.flash = 0.12;
            s.arcs.push({ x1: hitTarget.x, y1: hitTarget.y, x2: sec.x, y2: sec.y, life: 0.14 });
            if (sec.hp <= 0) this.detachNode(sec);
          }
        }
      } else {
        s.cutterBeam = { x: tx, y: ty, crit: false, hitting: false };
      }
      this.sound.setCutterActive(true, heatRatio, cutterHitting);
    } else {
      const cool = stats.coolRate * (s.tug.overheated ? 1.35 : 1.0);
      s.tug.heat = Math.max(0, s.tug.heat - cool * dt);
      if (s.tug.overheated && s.tug.heat <= stats.heatCap * 0.18) {
        s.tug.overheated = false;
        this.toast('Резак остыл', 'emerald');
      }
      this.sound.setCutterActive(false);
    }

    // Multi-Magnet Tractor System (holds up to stats.magnetSlots items in a bow arc)
    const manualMagnet = this.mouse.right || this.keys.has('KeyE');
    const magnetOn = manualMagnet || this.save.settings.autoTractor;
    const pullRadius = (manualMagnet ? 305 : 210) * stats.tractorMult;

    // Prune invalid/out-of-range tethered IDs
    s.tetheredIds = s.tetheredIds.filter((nid) => {
      const n = s.nodes.find((item) => item.id === nid && !item.attached);
      if (!n || n.thrownTimer > 0.25) return false;
      return dist(s.tug.x, s.tug.y, n.x, n.y) <= pullRadius * 1.25;
    });

    if (magnetOn && s.tetheredIds.length < stats.magnetSlots) {
      const candidates = s.nodes
        .filter((n) => !n.attached && n.thrownTimer <= 0.25 && !s.tetheredIds.includes(n.id))
        .map((n) => ({ n, d: dist(s.tug.x, s.tug.y, n.x, n.y) }))
        .filter((c) => c.d <= pullRadius)
        .sort((a, b) => a.d - b.d);

      for (const c of candidates) {
        if (s.tetheredIds.length >= stats.magnetSlots) break;
        s.tetheredIds.push(c.n.id);
      }
    } else if (!magnetOn) {
      s.tetheredIds = [];
    }

    // Spring-pull each tethered item into an organized arc in front of the tug
    s.tetheredIds.forEach((nid, idx) => {
      const n = s.nodes.find((item) => item.id === nid);
      if (!n) return;
      const count = s.tetheredIds.length;
      const arcAngle = s.tug.angle + (idx - (count - 1) / 2) * 0.34;
      const holdDist = 56 + (idx % 2) * 14;
      const slotX = s.tug.x + Math.cos(arcAngle) * holdDist;
      const slotY = s.tug.y + Math.sin(arcAngle) * holdDist;
      const dx = slotX - n.x;
      const dy = slotY - n.y;
      const d = Math.hypot(dx, dy) || 1;
      const force = Math.min(540, d * 9.5) * stats.tractorMult / Math.sqrt(n.type.mass);
      n.vx += (dx / d) * force * dt;
      n.vy += (dy / d) * force * dt;

      // Gently guide into drop bay when flying close
      const db = dist(n.x, n.y, s.bay.x, s.bay.y);
      if (db < s.bay.radius + 95) {
        n.vx += ((s.bay.x - n.x) / (db || 1)) * 270 * dt;
        n.vy += ((s.bay.y - n.y) / (db || 1)) * 270 * dt;
      }
    });

    // Update loose salvage nodes & kinetic slam collisions
    for (let i = s.nodes.length - 1; i >= 0; i--) {
      const n = s.nodes[i];
      if (n.flash > 0) n.flash -= dt;
      if (n.attached) continue;

      if (n.thrownTimer > 0) n.thrownTimer = Math.max(0, n.thrownTimer - dt);

      // Gravity sling gentle attraction
      if (this.getRelic('gravity_sling') > 0 && n.thrownTimer <= 0) {
        const dT = dist(n.x, n.y, s.tug.x, s.tug.y);
        if (dT > 60 && dT < 360) {
          n.vx += ((s.tug.x - n.x) / dT) * 78 * this.getRelic('gravity_sling') * dt;
          n.vy += ((s.tug.y - n.y) / dT) * 78 * this.getRelic('gravity_sling') * dt;
        }
      }

      for (const an of s.anomalies) {
        const dA = dist(n.x, n.y, an.x, an.y);
        if (dA < an.radius && dA > 18) {
          n.vx += ((an.x - n.x) / dA) * an.strength * 0.65 * dt;
          n.vy += ((an.y - n.y) / dA) * an.strength * 0.65 * dt;
        }
      }

      const damping = n.thrownTimer > 0 ? 0.84 : 0.45;
      n.vx *= Math.pow(damping, dt);
      n.vy *= Math.pow(damping, dt);
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.rot += n.vrot * dt;

      // Kinetic Slam vs Pirate Drones & Ship Turrets!
      if (n.thrownTimer > 0 && Math.hypot(n.vx, n.vy) > 155) {
        const slamMult = 1 + this.getRelic('kinetic_slam') * 0.85;
        const slamDmg = (58 + n.type.mass * 44) * slamMult;
        let slammed = false;

        for (let di = s.drones.length - 1; di >= 0; di--) {
          const dr = s.drones[di];
          if (dist(n.x, n.y, dr.x, dr.y) < n.type.radius + 18) {
            slammed = true;
            dr.hp -= slamDmg;
            dr.flash = 0.16;
            dr.vx += n.vx * 0.45;
            dr.vy += n.vy * 0.45;
            this.sound.kineticSlam();
            this.spawnParticles(dr.x, dr.y, '#fb923c', 18, 185, 0.45);
            this.spawnShockwave(dr.x, dr.y, 58, '#fb923c', 0.26, 2.5);
            if (dr.hp <= 0) this.killDrone(dr, true);
            else this.addFloat(dr.x, dr.y - 16, `ТАРАН -${Math.round(slamDmg)}`, '#fdba74', 14);
            break;
          }
        }
        if (!slammed) {
          for (let ti = s.turrets.length - 1; ti >= 0; ti--) {
            const tr = s.turrets[ti];
            if (dist(n.x, n.y, tr.x, tr.y) < n.type.radius + 16) {
              slammed = true;
              tr.hp -= slamDmg;
              tr.flash = 0.16;
              this.sound.kineticSlam();
              this.spawnParticles(tr.x, tr.y, '#fb923c', 18, 185, 0.45);
              this.spawnShockwave(tr.x, tr.y, 58, '#fb923c', 0.26, 2.5);
              if (tr.hp <= 0) this.destroyTurret(tr, true);
              else this.addFloat(tr.x, tr.y - 16, `ТАРАН -${Math.round(slamDmg)}`, '#fdba74', 14);
              break;
            }
          }
        }

        if (slammed) {
          if (n.type.id === 'REACTOR') {
            // Throwing an unstable reactor triggers massive AoE blast!
            this.spawnParticles(n.x, n.y, '#ef4444', 36, 280, 0.72);
            this.spawnShockwave(n.x, n.y, 165, '#ef4444', 0.42, 4);
            this.sound.explosion();
            s.cam.shake = 18;
            for (let di = s.drones.length - 1; di >= 0; di--) {
              if (dist(n.x, n.y, s.drones[di].x, s.drones[di].y) < 165) this.killDrone(s.drones[di], true);
            }
            for (let ti = s.turrets.length - 1; ti >= 0; ti--) {
              if (dist(n.x, n.y, s.turrets[ti].x, s.turrets[ti].y) < 165) this.destroyTurret(s.turrets[ti], true);
            }
            s.nodes.splice(i, 1);
            continue;
          } else {
            // Ricochet thrown piece slightly and consume throw boost
            n.vx *= -0.35;
            n.vy *= -0.35;
            n.thrownTimer = 0;
          }
        }
      }

      // Reactor meltdown timer
      if (n.type.id === 'REACTOR' && n.countdown > 0) {
        n.countdown -= dt;
        n.alarmTick -= dt;
        if (n.alarmTick <= 0) {
          n.alarmTick = n.countdown < 5 ? 0.35 : 0.85;
          this.sound.alarm();
        }
        if (n.countdown <= 0) {
          this.spawnParticles(n.x, n.y, '#ef4444', 32, 260, 0.72);
          this.spawnShockwave(n.x, n.y, 150, '#ef4444', 0.42, 3.5);
          this.sound.explosion();
          s.cam.shake = 16;
          if (dist(n.x, n.y, s.tug.x, s.tug.y) < 150) this.damageTug(34, n.x, n.y);
          this.addFloat(n.x, n.y, 'ДЕТОНАЦИЯ!', '#ef4444', 18);
          s.nodes.splice(i, 1);
          continue;
        }
      }

      // Delivered into Drop Bay!
      if (dist(n.x, n.y, s.bay.x, s.bay.y) <= s.bay.radius + n.type.radius * 0.5) {
        this.deliverNode(n);
        s.nodes.splice(i, 1);
      }
    }

    // Update Ship-Mounted Turrets
    for (const tr of s.turrets) {
      if (tr.flash > 0) tr.flash -= dt;
      if (tr.stunTimer > 0) {
        tr.stunTimer -= dt;
        tr.telegraph = 0;
        continue;
      }
      const dT = dist(tr.x, tr.y, s.tug.x, s.tug.y);
      const targetAngle = Math.atan2(s.tug.y - tr.y, s.tug.x - tr.x);
      // Smooth turret tracking
      let diff = targetAngle - tr.aimAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      tr.aimAngle += clamp(diff, -2.1 * dt, 2.1 * dt);

      if (dT < 380) {
        if (tr.telegraph > 0) {
          tr.telegraph -= dt;
          if (tr.telegraph <= 0) {
            tr.fireCd = s.quotaMet ? rand(1.9, 2.7) : rand(2.6, 3.6);
            this.sound.turretShot();
            s.projectiles.push({
              x: tr.x + Math.cos(tr.aimAngle) * 18,
              y: tr.y + Math.sin(tr.aimAngle) * 18,
              vx: Math.cos(tr.aimAngle) * 295,
              vy: Math.sin(tr.aimAngle) * 295,
              life: 2.0,
              dmg: 10 + s.cfg.id * 2,
              color: '#fb7185'
            });
          }
        } else {
          tr.fireCd -= dt;
          if (tr.fireCd <= 0) {
            tr.telegraph = 0.65;
          }
        }
      } else {
        tr.telegraph = 0;
      }
    }

    // Update Plasma Vents (periodic hazard cones)
    for (const v of s.vents) {
      v.cycle = (v.cycle + dt) % v.period;
      const activeStart = v.period - v.activeDuration;
      if (v.cycle >= activeStart) {
        const dir = s.ship.angle + v.localAngle;
        const dx = s.tug.x - v.x;
        const dy = s.tug.y - v.y;
        const along = dx * Math.cos(dir) + dy * Math.sin(dir);
        const perp = Math.abs(-dx * Math.sin(dir) + dy * Math.cos(dir));
        if (along > 0 && along < v.length && perp < 12 + along * 0.14) {
          s.tug.vx += Math.cos(dir) * 420 * dt;
          s.tug.vy += Math.sin(dir) * 420 * dt;
          s.tug.heat = Math.min(stats.heatCap, s.tug.heat + 28 * dt);
          this.damageTug(11, v.x, v.y);
        }
      }
    }

    // Soft collision with derelict core
    const dShip = dist(s.tug.x, s.tug.y, s.ship.x, s.ship.y);
    const minSep = s.ship.radius * 0.56 + 18;
    if (dShip < minSep) {
      const a = Math.atan2(s.tug.y - s.ship.y, s.tug.x - s.ship.x);
      s.tug.x = s.ship.x + Math.cos(a) * minSep;
      s.tug.y = s.ship.y + Math.sin(a) * minSep;
      s.tug.vx += Math.cos(a) * 70;
      s.tug.vy += Math.sin(a) * 70;
    }

    // Anomalies pull tug
    for (const an of s.anomalies) {
      an.phase += dt * 2.1;
      const dA = dist(s.tug.x, s.tug.y, an.x, an.y);
      if (dA < an.radius && dA > 18) {
        const pull = (1 - dA / an.radius) * an.strength;
        s.tug.vx += ((an.x - s.tug.x) / dA) * pull * dt;
        s.tug.vy += ((an.y - s.tug.y) / dA) * pull * dt;
      }
      if (dA < 26) this.damageTug(18, an.x, an.y);
    }

    // Update Pirate Drones (Interceptors + Looters)
    for (const dr of s.drones) {
      if (dr.flash > 0) dr.flash -= dt;
      if (dr.stunTimer > 0) {
        dr.stunTimer -= dt;
        dr.vx *= 0.92;
        dr.vy *= 0.92;
        dr.x += dr.vx * dt;
        dr.y += dr.vy * dt;
        continue;
      }

      if (dr.role === 'looter') {
        // Looter hunts highest-value loose salvage and drags it away!
        let targetNode = dr.carryingNodeId ? s.nodes.find((n) => n.id === dr.carryingNodeId && !n.attached) : null;
        if (!targetNode) {
          dr.carryingNodeId = null;
          const loose = s.nodes
            .filter((n) => !n.attached && !s.tetheredIds.includes(n.id))
            .sort((a, b) => b.type.value - a.type.value);
          targetNode = loose[0] || null;
        }
        if (targetNode) {
          const dN = dist(dr.x, dr.y, targetNode.x, targetNode.y);
          if (dN < 34) {
            dr.carryingNodeId = targetNode.id;
            // Flee away from drop bay with stolen loot!
            const fleeA = Math.atan2(dr.y - s.bay.y, dr.x - s.bay.x);
            dr.angle = fleeA;
            dr.vx += (Math.cos(fleeA) * 115 - dr.vx) * Math.min(1, dt * 2.5);
            dr.vy += (Math.sin(fleeA) * 115 - dr.vy) * Math.min(1, dt * 2.5);
            targetNode.vx += (dr.x - targetNode.x) * 4.5 * dt;
            targetNode.vy += (dr.y - targetNode.y) * 4.5 * dt;
          } else {
            const seekA = Math.atan2(targetNode.y - dr.y, targetNode.x - dr.x);
            dr.angle = seekA;
            dr.vx += (Math.cos(seekA) * 145 - dr.vx) * Math.min(1, dt * 3);
            dr.vy += (Math.sin(seekA) * 145 - dr.vy) * Math.min(1, dt * 3);
          }
        } else {
          // Orbit ship until loot appears
          const orbA = Math.atan2(dr.y, dr.x) + 1.2;
          dr.angle = orbA;
          dr.vx += (Math.cos(orbA) * 95 - dr.vx) * Math.min(1, dt * 2);
          dr.vy += (Math.sin(orbA) * 95 - dr.vy) * Math.min(1, dt * 2);
        }
        dr.x += dr.vx * dt;
        dr.y += dr.vy * dt;
        if (dist(dr.x, dr.y, s.tug.x, s.tug.y) < 28) this.damageTug(10, dr.x, dr.y);
      } else {
        const dT = dist(dr.x, dr.y, s.tug.x, s.tug.y);
        const desiredA = Math.atan2(s.tug.y - dr.y, s.tug.x - dr.x);
        dr.angle = desiredA;
        const orbitDir = dT > 225 ? 1 : dT < 145 ? -1 : 0;
        const tx = Math.cos(desiredA) * orbitDir * 108 - Math.sin(desiredA) * 74;
        const ty = Math.sin(desiredA) * orbitDir * 108 + Math.cos(desiredA) * 74;
        dr.vx += (tx - dr.vx) * Math.min(1, dt * 2.3);
        dr.vy += (ty - dr.vy) * Math.min(1, dt * 2.3);
        dr.x += dr.vx * dt;
        dr.y += dr.vy * dt;

        dr.fireCd -= dt;
        if (dr.fireCd <= 0 && dT < 440) {
          dr.fireCd = s.quotaMet ? rand(1.3, 2.0) : rand(2.1, 3.2);
          s.projectiles.push({
            x: dr.x,
            y: dr.y,
            vx: Math.cos(desiredA) * 265,
            vy: Math.sin(desiredA) * 265,
            life: 2.2,
            dmg: 11 + s.cfg.id * 2,
            color: '#fca5a5'
          });
        }
        if (dT < 30) this.damageTug(14, dr.x, dr.y);
      }
    }

    // Meteor Telegraphs -> Meteors
    const meteorRate = s.cfg.meteors * (s.quotaMet ? 1.55 : 1.0);
    s.meteorTimer -= dt * Math.max(0.2, meteorRate);
    if (s.meteorTimer <= 0) {
      s.meteorTimer = rand(1.9, 3.6);
      const a = Math.random() * Math.PI * 2;
      const distOut = 640;
      const sx = s.tug.x + Math.cos(a) * distOut;
      const sy = s.tug.y + Math.sin(a) * distOut;
      const aim = Math.atan2(s.tug.y + rand(-120, 120) - sy, s.tug.x + rand(-120, 120) - sx);
      s.meteorWarnings.push({
        sx, sy, aim,
        sp: rand(195, 295),
        r: rand(10, 17),
        timer: 0.85,
        maxTimer: 0.85
      });
    }
    for (let i = s.meteorWarnings.length - 1; i >= 0; i--) {
      const mw = s.meteorWarnings[i];
      mw.timer -= dt;
      if (mw.timer <= 0) {
        s.meteors.push({
          x: mw.sx, y: mw.sy,
          vx: Math.cos(mw.aim) * mw.sp,
          vy: Math.sin(mw.aim) * mw.sp,
          r: mw.r, life: 5.2, rot: rand(0, 6)
        });
        s.meteorWarnings.splice(i, 1);
      }
    }
    for (let i = s.meteors.length - 1; i >= 0; i--) {
      const m = s.meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.rot += dt * 2.2;
      m.life -= dt;
      if (dist(m.x, m.y, s.tug.x, s.tug.y) < m.r + 16) {
        this.damageTug(12 + m.r * 0.5, m.x, m.y);
        this.spawnParticles(m.x, m.y, '#f59e0b', 12, 130, 0.35);
        s.meteors.splice(i, 1);
      } else if (m.life <= 0) {
        s.meteors.splice(i, 1);
      }
    }

    // Projectiles
    for (let i = s.projectiles.length - 1; i >= 0; i--) {
      const p = s.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (dist(p.x, p.y, s.tug.x, s.tug.y) < 18) {
        this.damageTug(p.dmg, p.x, p.y);
        s.projectiles.splice(i, 1);
      } else if (p.life <= 0) {
        s.projectiles.splice(i, 1);
      }
    }

    // Particles / shockwaves / texts / arcs
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const p = s.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) s.particles.splice(i, 1);
    }
    for (let i = s.shockwaves.length - 1; i >= 0; i--) {
      const sw = s.shockwaves[i];
      sw.life -= dt;
      const prog = 1 - clamp(sw.life / sw.maxLife, 0, 1);
      sw.r = 8 + (sw.maxRadius - 8) * (1 - Math.pow(1 - prog, 2.5));
      if (sw.life <= 0) s.shockwaves.splice(i, 1);
    }
    for (let i = s.texts.length - 1; i >= 0; i--) {
      const t = s.texts[i];
      t.y += t.vy * dt;
      t.life -= dt;
      if (t.life <= 0) s.texts.splice(i, 1);
    }
    for (let i = s.arcs.length - 1; i >= 0; i--) {
      s.arcs[i].life -= dt;
      if (s.arcs[i].life <= 0) s.arcs.splice(i, 1);
    }

    this.hudTick += dt;
    if (this.hudTick >= 0.065) {
      this.hudTick = 0;
      this.updateHud();
    }
  }

  pointToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  render() {
    const ctx = this.ctx;
    const now = performance.now();
    const activeCfg = this.shift ? this.shift.cfg : this.demoCfg;
    const cx = this.shift ? this.shift.cam.x : Math.sin(now * 0.00018) * 110;
    const cy = this.shift ? this.shift.cam.y : Math.cos(now * 0.00014) * 70;

    renderBackdrop(ctx, this.width, this.height, cx, cy, this.stars, this.bgDebris, activeCfg, now);

    if (!this.shift) {
      // Live animated rotating derelict barge behind Title / Hangar!
      ctx.save();
      ctx.translate(this.width * 0.5, this.height * 0.52);
      ctx.scale(1.25, 1.25);
      renderDerelictShip(ctx, this.demoBlueprint.ship, this.demoCfg, now);
      ctx.restore();
      return;
    }

    const s = this.shift;
    const stats = this.getStats();
    const shX = (Math.random() - 0.5) * s.cam.shake;
    const shY = (Math.random() - 0.5) * s.cam.shake;

    ctx.save();
    ctx.translate(this.width / 2 - s.cam.x + shX, this.height / 2 - s.cam.y + shY);

    // Drop Bay / Extraction Ring
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.005);
    ctx.save();
    ctx.translate(s.bay.x, s.bay.y);
    const bg = ctx.createRadialGradient(0, 0, 10, 0, 0, s.bay.radius);
    bg.addColorStop(0, s.quotaMet ? 'rgba(16, 185, 129, 0.24)' : 'rgba(34, 211, 238, 0.16)');
    bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, s.bay.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(now * 0.00045);
    ctx.setLineDash([14, 9]);
    ctx.strokeStyle = s.quotaMet ? `rgba(52, 211, 153, ${0.65 + pulse * 0.35})` : 'rgba(34, 211, 238, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, s.bay.radius + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.save();
    ctx.translate(s.bay.x, s.bay.y);
    ctx.fillStyle = s.quotaMet ? '#6ee7b7' : '#a5f3fc';
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(s.quotaMet ? 'ШЛЮЗ / ЭВАКУАЦИЯ [F]' : 'ШЛЮЗ ПРИЁМА ЛОМА', 0, -4);
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.fillText(`×${s.mult.toFixed(2)} · Бросок +20%`, 0, 12);
    ctx.restore();

    // Anomalies
    for (const an of s.anomalies) {
      const ag = ctx.createRadialGradient(an.x, an.y, 6, an.x, an.y, an.radius);
      ag.addColorStop(0, 'rgba(168, 85, 247, 0.65)');
      ag.addColorStop(0.28, 'rgba(168, 85, 247, 0.18)');
      ag.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(an.x, an.y, an.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(an.x, an.y, 20 + Math.sin(an.phase) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Meteor Trajectory Telegraphs
    for (const mw of s.meteorWarnings) {
      const flick = 0.4 + 0.6 * Math.sin(now * 0.04);
      ctx.strokeStyle = `rgba(239, 68, 68, ${flick * 0.65})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(mw.sx, mw.sy);
      ctx.lineTo(mw.sx + Math.cos(mw.aim) * 1280, mw.sy + Math.sin(mw.aim) * 1280);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Detailed Multi-Module Derelict Ship
    renderDerelictShip(ctx, s.ship, s.cfg, now);

    // Plasma Vents on Ship
    for (const v of s.vents) {
      renderVent(ctx, s.ship, v, now);
    }

    // Structural weld struts for attached nodes
    for (const n of s.nodes) {
      if (!n.attached) continue;
      ctx.strokeStyle = n.isArmor ? 'rgba(251, 191, 36, 0.65)' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = n.isArmor ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.moveTo(s.ship.x + (n.x - s.ship.x) * 0.56, s.ship.y + (n.y - s.ship.y) * 0.56);
      ctx.lineTo(n.x, n.y);
      ctx.stroke();
    }

    // Salvage Nodes (draw inner shielded nodes first, then outer armor & loose nodes on top)
    for (const n of s.nodes) {
      if (n.attached && !n.isArmor) renderSalvageNode(ctx, n, this.isNodeShielded(n), now);
    }
    for (const n of s.nodes) {
      if (!n.attached || n.isArmor) renderSalvageNode(ctx, n, false, now);
    }

    // Ship-Mounted Turrets
    for (const tr of s.turrets) {
      renderTurret(ctx, tr, now);
    }

    // Looter Drone Steal Beams
    for (const dr of s.drones) {
      if (dr.role === 'looter' && dr.carryingNodeId) {
        const stolen = s.nodes.find((n) => n.id === dr.carryingNodeId);
        if (stolen) {
          ctx.strokeStyle = 'rgba(217, 70, 239, 0.72)';
          ctx.lineWidth = 2.6;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(dr.x, dr.y);
          ctx.lineTo(stolen.x, stolen.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // Multi-Magnet Tractor Beams
    for (const nid of s.tetheredIds) {
      const n = s.nodes.find((item) => item.id === nid);
      if (!n) continue;
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(s.tug.x, s.tug.y);
      ctx.lineTo(n.x, n.y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(s.tug.x, s.tug.y);
      ctx.lineTo(n.x, n.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Plasma Cutter Beam + Molten Contact Glow
    if (s.cutterBeam) {
      const b = s.cutterBeam;
      const sx = s.tug.x + Math.cos(s.tug.angle) * 20;
      const sy = s.tug.y + Math.sin(s.tug.angle) * 20;
      ctx.strokeStyle = b.crit ? 'rgba(255, 255, 255, 0.92)' : 'rgba(245, 158, 11, 0.42)';
      ctx.lineWidth = b.crit ? 11 : 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = b.crit ? '#ffffff' : '#fef08a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      if (b.hitting) {
        const cg = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.crit ? 22 : 14);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.45, '#fbbf24');
        cg.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.crit ? 22 : 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Chain Arcs
    for (const a of s.arcs) {
      ctx.strokeStyle = `rgba(34, 211, 238, ${clamp(a.life / 0.14, 0, 1)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      ctx.lineTo((a.x1 + a.x2) / 2 + rand(-14, 14), (a.y1 + a.y2) / 2 + rand(-14, 14));
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
    }

    // Shockwave Rings
    for (const sw of s.shockwaves) {
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Pirate Drones
    for (const dr of s.drones) {
      renderDrone(ctx, dr, now);
    }

    // Meteors
    for (const m of s.meteors) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const rr = m.r * (i % 2 === 0 ? 1 : 0.74);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Enemy Projectiles
    for (const p of s.projectiles) {
      ctx.fillStyle = p.color || '#fca5a5';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Detailed Player Salvage Tug
    renderTug(ctx, s.tug, stats, s.tug.boosting, s.tug.thrustInput, now);

    // Particles
    for (const p of s.particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating callouts
    for (const t of s.texts) {
      ctx.globalAlpha = clamp(t.life / t.maxLife, 0, 1);
      ctx.font = `800 ${t.size}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Screen-space tactical overlays: Compass + Corner Radar
    this.drawCompass(ctx, s.bay.x, s.bay.y, s.quotaMet ? '#34d399' : '#22d3ee', s.quotaMet ? 'ШЛЮЗ' : 'СБРОС');
    this.drawCompass(ctx, s.ship.x, s.ship.y, s.cfg.accent, 'КОРАБЛЬ');
    this.drawRadar(ctx, s, now);
  }

  drawRadar(ctx, s, now) {
    const size = 118;
    const rad = size / 2;
    const cx = this.width - rad - 22;
    const cy = this.height - rad - 68;
    const worldRange = s.cfg.shipRadius + 460;
    const scale = (rad - 8) / worldRange;

    ctx.save();
    ctx.translate(cx, cy);

    // Radar disc
    ctx.fillStyle = 'rgba(7, 12, 22, 0.84)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Concentric range rings & crosshairs
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.5, 0, Math.PI * 2);
    ctx.moveTo(-rad + 6, 0);
    ctx.lineTo(rad - 6, 0);
    ctx.moveTo(0, -rad + 6);
    ctx.lineTo(0, rad - 6);
    ctx.stroke();

    // Rotating scanner sweep
    const sweepA = (now * 0.0022) % (Math.PI * 2);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sweepA) * (rad - 3), Math.sin(sweepA) * (rad - 3));
    ctx.stroke();

    const plot = (wx, wy) => {
      const dx = (wx - s.tug.x) * scale;
      const dy = (wy - s.tug.y) * scale;
      const d = Math.hypot(dx, dy);
      if (d > rad - 6) {
        const k = (rad - 6) / d;
        return [dx * k, dy * k];
      }
      return [dx, dy];
    };

    // Ship silhouette circle
    const [sx, sy] = plot(s.ship.x, s.ship.y);
    ctx.fillStyle = `${s.cfg.accent}44`;
    ctx.strokeStyle = s.cfg.accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(5, s.ship.radius * scale * 0.72), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Drop bay ring
    const [bx, by] = plot(s.bay.x, s.bay.y);
    ctx.strokeStyle = s.quotaMet ? '#34d399' : '#22d3ee';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
    ctx.stroke();

    // Anomalies
    for (const an of s.anomalies) {
      const [ax, ay] = plot(an.x, an.y);
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Loose valuable loot & reactors
    for (const n of s.nodes) {
      if (n.attached) continue;
      const [nx, ny] = plot(n.x, n.y);
      ctx.fillStyle = n.type.id === 'REACTOR' ? '#ef4444' : n.type.glow;
      ctx.beginPath();
      ctx.arc(nx, ny, n.type.id === 'REACTOR' ? 3.4 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Turrets & Drones
    for (const tr of s.turrets) {
      const [tx, ty] = plot(tr.x, tr.y);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(tx - 2.2, ty - 2.2, 4.4, 4.4);
    }
    for (const dr of s.drones) {
      const [dx, dy] = plot(dr.x, dr.y);
      ctx.fillStyle = dr.role === 'looter' ? '#e879f9' : '#ef4444';
      ctx.beginPath();
      ctx.arc(dx, dy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Tug at center
    ctx.rotate(s.tug.angle);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(-3.5, -3);
    ctx.lineTo(-3.5, 3);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  drawCompass(ctx, wx, wy, color, label) {
    const s = this.shift;
    const sx = this.width / 2 + (wx - s.cam.x);
    const sy = this.height / 2 + (wy - s.cam.y);
    const pad = 62;
    if (sx > pad && sx < this.width - pad && sy > pad && sy < this.height - pad) return;
    const a = Math.atan2(sy - this.height / 2, sx - this.width / 2);
    const rx = this.width / 2 + Math.cos(a) * Math.min(this.width * 0.42, 340);
    const ry = this.height / 2 + Math.sin(a) * Math.min(this.height * 0.38, 260);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(a);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(label, rx, ry + 18);
  }

  loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.step(dt);
    this.render();
    requestAnimationFrame((t) => this.loop(t));
  }
}

new OrbitScrapGame();
