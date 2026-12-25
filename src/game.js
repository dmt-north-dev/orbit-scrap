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
import { SoundEngine } from './audio.js';

const SAVE_KEY = 'orbit_scrap_save_v1';

// Clamp helper
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const rand = (min, max) => min + Math.random() * (max - min);

function pickWeighted(weights) {
  const entries = Object.entries(weights);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = Math.random() * total;
  for (const [key, w] of entries) {
    r -= w;
    if (r <= 0) return key;
  }
  return entries[0][0];
}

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

    this.mode = 'title'; // title | hangar | playing | paused | relic | summary
    this.activeTab = 'upgrades';
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.keys = new Set();
    this.mouse = { x: this.width / 2, y: this.height / 2, worldX: 0, worldY: 0, left: false, right: false };
    this.stars = this.createStarfield(190);
    this.toastTimer = 0;

    // Active shift state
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
        x: Math.random() * 2400 - 1200,
        y: Math.random() * 1600 - 800,
        size: Math.random() < 0.8 ? rand(0.8, 1.8) : rand(1.9, 2.9),
        depth: rand(0.15, 0.72),
        alpha: rand(0.28, 0.92),
        tint: Math.random() < 0.2 ? '#a5f3fc' : Math.random() < 0.12 ? '#fde68a' : '#e2e8f0'
      });
    }
    return arr;
  }

  persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // Ignore storage quota errors in restricted incognito modes
    }
  }

  getUp(id) {
    return this.save.upgrades[id] || 0;
  }

  getRelic(id) {
    return this.save.relics[id] || 0;
  }

  getStats() {
    const cutterDps = 52 * Math.pow(1.28, this.getUp('cutter_dmg'));
    const cutterRange = 210 + this.getUp('cutter_range') * 24;
    const critChance = 0.06 + this.getUp('cutter_crit') * 0.07;
    const tractorMult = 1 + this.getUp('tractor_power') * 0.22;
    const valueMult = (1 + this.getUp('value_mult') * 0.18) * (1 + this.getRelic('gold_magnet') * 0.25);
    const bayRadius = 86 + this.getUp('bay_radius') * 18;
    const thrust = 255 * (1 + this.getUp('thrust') * 0.12);
    const heatCap = 100 + this.getUp('cooling') * 15;
    const coolRate = 30 * (1 + this.getUp('cooling') * 0.22);
    const maxHull = 100 + this.getUp('hull') * 28;
    const maxShield = 40 + this.getUp('shield') * 20;
    const shieldRegen = 6.5 * (1 + this.getUp('shield') * 0.18);
    return {
      cutterDps, cutterRange, critChance, tractorMult, valueMult,
      bayRadius, thrust, heatCap, coolRate, maxHull, maxShield, shieldRegen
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
      this.keys.add(code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code) && this.mode === 'playing') {
        e.preventDefault();
      }
      if (code === 'Escape' || code === 'KeyP') {
        if (this.mode === 'playing') this.setPaused(true);
        else if (this.mode === 'paused') this.setPaused(false);
      } else if (code === 'KeyM') {
        this.toggleMute();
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
      if (e.button === 2) this.mouse.right = false;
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
      this.save.credits += 150;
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

    // Build ship plates and salvage nodes
    const plates = [];
    const plateCount = 6 + Math.min(6, cfg.id);
    for (let i = 0; i < plateCount; i++) {
      const a = (i / plateCount) * Math.PI * 2;
      plates.push({
        angle: a,
        dist: cfg.shipRadius * rand(0.45, 0.72),
        w: rand(44, 78),
        h: rand(22, 34),
        rot: a + rand(-0.2, 0.2)
      });
    }

    const nodes = [];
    for (let i = 0; i < cfg.nodeCount; i++) {
      const typeKey = pickWeighted(cfg.weights);
      const t = SALVAGE_TYPES[typeKey];
      const ring = i % 2 === 0 ? 1.0 : 0.76;
      const angle = (i / cfg.nodeCount) * Math.PI * 2 + rand(-0.14, 0.14);
      const localDist = cfg.shipRadius * ring + rand(-10, 18);
      nodes.push({
        id: i + 1,
        type: t,
        attached: true,
        localAngle: angle,
        localDist,
        x: Math.cos(angle) * localDist,
        y: Math.sin(angle) * localDist,
        vx: 0,
        vy: 0,
        rot: rand(0, Math.PI * 2),
        vrot: rand(-1.2, 1.2),
        hp: t.hp * (1 + (cfg.id - 1) * 0.12),
        maxHp: t.hp * (1 + (cfg.id - 1) * 0.12),
        flash: 0,
        countdown: t.countdown || 0,
        alarmTick: 0
      });
    }

    const drones = [];
    for (let i = 0; i < cfg.drones; i++) {
      const a = (i / Math.max(1, cfg.drones)) * Math.PI * 2;
      const r = cfg.shipRadius + rand(230, 340);
      drones.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        vx: 0,
        vy: 0,
        angle: a + Math.PI,
        hp: 70 * (1 + (cfg.id - 1) * 0.22),
        maxHp: 70 * (1 + (cfg.id - 1) * 0.22),
        fireCd: rand(1.4, 3.2),
        flash: 0
      });
    }

    const anomalies = [];
    for (let i = 0; i < cfg.anomalies; i++) {
      const a = rand(0, Math.PI * 2);
      const d = rand(cfg.shipRadius + 165, cfg.shipRadius + 290);
      anomalies.push({
        x: Math.cos(a) * d,
        y: Math.sin(a) * d,
        radius: 145,
        strength: 115 + cfg.id * 12,
        phase: rand(0, Math.PI * 2)
      });
    }

    this.shift = {
      cfg,
      timeLeft: cfg.duration,
      greedTime: 0,
      quotaMet: false,
      quotaAnnounced: false,
      mult: 1.0,
      earnedCredits: 0,
      earnedCores: 0,
      deliveredCount: 0,
      dronesKilled: 0,
      reactorsSaved: 0,
      combo: 0,
      comboTimer: 0,
      blackMarketCounter: 0,
      echoCounter: 0,
      bay: { x: 0, y: cfg.shipRadius + 250, radius: stats.bayRadius },
      ship: { x: 0, y: 0, angle: 0, radius: cfg.shipRadius, plates },
      tug: {
        x: 0,
        y: cfg.shipRadius + 145,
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
        invuln: 0
      },
      cam: { x: 0, y: 120, shake: 0 },
      hitstop: 0,
      nodes,
      drones,
      anomalies,
      meteors: [],
      projectiles: [],
      particles: [],
      texts: [],
      arcs: [],
      meteorTimer: rand(1.4, 2.8),
      greedPodTimer: 11,
      cutterBeam: null,
      tractorTarget: null,
      alarmBeep: 0
    };

    this.mode = 'playing';
    this.showOnlyScreen(null);
    this.renderHudRelics();
    this.updateHud();
    this.toast(`${cfg.code}: ${cfg.name} — квота ${cfg.quota} ₵`, '');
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

  spawnParticles(x, y, color, count = 10, speed = 130, life = 0.45) {
    if (!this.shift) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(speed * 0.3, speed);
      this.shift.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        color,
        life: rand(life * 0.55, life),
        maxLife: life,
        size: rand(1.6, 3.8)
      });
    }
  }

  addFloat(x, y, text, color = '#fde68a', size = 14) {
    if (!this.shift) return;
    this.shift.texts.push({ x, y, vy: -46, text, color, size, life: 1.05, maxLife: 1.05 });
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
    node.vx = Math.cos(pushA) * rand(48, 86);
    node.vy = Math.sin(pushA) * rand(48, 86);
    node.vrot = rand(-2.2, 2.2);
    s.hitstop = 0.032;
    s.cam.shake = Math.min(14, s.cam.shake + 4.5);
    this.spawnParticles(node.x, node.y, node.type.glow, 18, 165, 0.52);
    this.sound.cutSnap();
    this.unlockAch('first_cut');

    if (this.getRelic('cryo_vent') > 0) {
      const cool = 0.14 * this.getRelic('cryo_vent') * this.getStats().heatCap;
      s.tug.heat = Math.max(0, s.tug.heat - cool);
    }
    if (node.type.id === 'REACTOR') {
      this.toast('ВНИМАНИЕ: реактор нестабилен — доставь в шлюз!', 'danger');
    }
  }

  deliverNode(node) {
    const s = this.shift;
    const stats = this.getStats();
    s.combo = s.comboTimer > 0 ? s.combo + 1 : 1;
    s.comboTimer = 6.5;

    let comboBonus = 1 + Math.min(0.8, (s.combo - 1) * 0.1);
    let echoBonus = 1;
    if (this.getRelic('echo_scanner') > 0) {
      s.echoCounter += 1;
      if (s.echoCounter % 4 === 0) {
        echoBonus = 1 + 0.6 * this.getRelic('echo_scanner');
        this.addFloat(s.bay.x, s.bay.y - 46, 'ЭХО-БОНУС!', '#a5b4fc', 13);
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
        s.tug.shield = Math.min(s.tug.maxShield, s.tug.shield + s.tug.maxShield * 0.25);
      }
    }

    const credits = Math.round(node.type.value * s.cfg.valueMult * stats.valueMult * s.mult * comboBonus * echoBonus * reactorMult);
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
      s.tug.heat = Math.max(0, s.tug.heat - stats.heatCap * 0.5);
      s.tug.overheated = false;
      this.addFloat(s.tug.x, s.tug.y - 26, 'ОХЛАЖДЕНИЕ -50%', '#38bdf8', 13);
    }
    if (node.type.id === 'REPAIR_CELL') {
      const heal = s.tug.maxHull * 0.22;
      s.tug.hull = Math.min(s.tug.maxHull, s.tug.hull + heal);
      this.addFloat(s.tug.x, s.tug.y - 26, `+${Math.round(heal)} HP`, '#34d399', 13);
    }
    if (this.getRelic('nano_welder') > 0) {
      s.tug.hull = Math.min(s.tug.maxHull, s.tug.hull + 3 * this.getRelic('nano_welder'));
    }

    this.spawnParticles(s.bay.x, s.bay.y, node.type.glow, 16, 150, 0.46);
    const label = cores > 0 ? `+${credits} ₵  +${cores} яд.` : `+${credits} ₵`;
    this.addFloat(node.x, node.y - 10, label, cores > 0 ? '#67e8f9' : '#fde68a', cores > 0 ? 17 : 15);
    this.sound.deliver(s.combo >= 3, cores > 0 || reactorMult > 1);

    if (this.save.stats.totalDelivered >= 100) this.unlockAch('master_salvager');

    if (!s.quotaMet && s.earnedCredits >= s.cfg.quota) {
      s.quotaMet = true;
      s.quotaAnnounced = true;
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
      desc = 'Корпус пробит. Дрон-спасатель вытащил экипаж и 55% собранных кредитов и ядер. Усиливай корпус, щит или режь осторожнее.';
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
      <div class="summary-box"><div class="sb-val">${s.dronesKilled}</div><div class="sb-lbl">Сбито дронов</div></div>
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

    // Sectors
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
        <div class="sector-meta">Квота ${cfg.quota} ₵ · ×${cfg.valueMult}</div>
      `;
      btn.addEventListener('click', () => {
        this.sound.click();
        this.save.selectedSector = i;
        this.persist();
        this.renderHangar();
      });
      sectorBar.appendChild(btn);
    }

    // Upgrades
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

    // Relics tab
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

    // Codex tab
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
    document.getElementById('hud-phase').textContent = s.quotaMet ? 'Фаза Жадности — риск/бонус' : 'Сбор до квоты';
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
    document.getElementById('hud-heat-state').textContent = s.tug.overheated ? 'ПЕРЕГРЕВ! Остывание' : (heatPct >= 60 && this.getRelic('overclock') > 0 ? 'Форсаж +55% урона' : 'Норма');
    document.getElementById('heat-card').className = `hud-card ${s.tug.overheated ? 'accent-danger' : ''}`;
    document.getElementById('btn-extract-now').classList.toggle('hidden', !s.quotaMet);
  }

  step(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        document.getElementById('toast').classList.remove('show');
      }
    }
    if (this.mode !== 'playing' || !this.shift) return;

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

    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) s.combo = 0;
    }

    if (s.quotaMet) {
      s.greedTime += dt;
      const gSpeed = 0.022 * (1 + this.getRelic('greed_protocol') * 0.5);
      s.mult = Math.min(2.5, 1 + s.greedTime * gSpeed);
      s.greedPodTimer -= dt;
      if (s.greedPodTimer <= 0) {
        s.greedPodTimer = 14;
        const a = Math.random() * Math.PI * 2;
        const d = s.cfg.shipRadius + 240;
        const t = Math.random() < 0.55 ? SALVAGE_TYPES.RELIC_POD : SALVAGE_TYPES.DATA_CORE;
        s.nodes.push({
          id: Math.random(),
          type: t,
          attached: false,
          x: Math.cos(a) * d,
          y: Math.sin(a) * d,
          vx: -Math.cos(a) * 26,
          vy: -Math.sin(a) * 26,
          rot: 0,
          vrot: 1.5,
          hp: t.hp,
          maxHp: t.hp,
          flash: 0,
          countdown: 0
        });
        this.toast(`Редкий сигнал: ${t.name}!`, '');
      }
    }

    // Tug controls
    let ix = 0, iy = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    const mag = Math.hypot(ix, iy);
    if (mag > 0) { ix /= mag; iy /= mag; }

    const boosting = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('Space')) && !s.tug.overheated;
    const accel = stats.thrust * (boosting ? 1.58 : 1.0);
    s.tug.vx += ix * accel * dt;
    s.tug.vy += iy * accel * dt;
    const drag = Math.pow(0.18, dt);
    s.tug.vx *= drag;
    s.tug.vy *= drag;
    s.tug.x += s.tug.vx * dt;
    s.tug.y += s.tug.vy * dt;

    // Soft world boundary
    const maxWorld = s.cfg.shipRadius + 560;
    const td = Math.hypot(s.tug.x, s.tug.y);
    if (td > maxWorld) {
      const k = maxWorld / td;
      s.tug.x *= k;
      s.tug.y *= k;
    }

    if (mag > 0) {
      for (let i = 0; i < (boosting ? 2 : 1); i++) {
        s.particles.push({
          x: s.tug.x - ix * 16 + rand(-4, 4),
          y: s.tug.y - iy * 16 + rand(-4, 4),
          vx: -ix * rand(80, 150) + rand(-25, 25),
          vy: -iy * rand(80, 150) + rand(-25, 25),
          color: boosting ? '#22d3ee' : '#f59e0b',
          life: 0.22,
          maxLife: 0.22,
          size: boosting ? 3.2 : 2.1
        });
      }
      if (boosting) s.tug.heat = Math.min(stats.heatCap, s.tug.heat + 16 * dt);
    }

    // Shield regen & invuln
    if (s.tug.invuln > 0) s.tug.invuln -= dt;
    if (s.tug.shieldDelay > 0) s.tug.shieldDelay -= dt;
    else if (s.tug.shield < s.tug.maxShield) {
      s.tug.shield = Math.min(s.tug.maxShield, s.tug.shield + stats.shieldRegen * dt);
    }

    // Camera follow smoothly
    s.cam.x += (s.tug.x - s.cam.x) * Math.min(1, dt * 6.5);
    s.cam.y += (s.tug.y - s.cam.y) * Math.min(1, dt * 6.5);
    s.cam.shake = Math.max(0, s.cam.shake - dt * 28);

    this.mouse.worldX = s.cam.x + (this.mouse.x - this.width / 2);
    this.mouse.worldY = s.cam.y + (this.mouse.y - this.height / 2);
    s.tug.angle = Math.atan2(this.mouse.worldY - s.tug.y, this.mouse.worldX - s.tug.x);

    // Rotate derelict ship
    s.ship.angle += s.cfg.rotSpeed * dt;

    // Plasma Cutter logic
    s.cutterBeam = null;
    let cutterHitting = false;
    const cutting = this.mouse.left && !s.tug.overheated;
    if (cutting) {
      s.tug.heat += 26 * dt;
      if (s.tug.heat >= stats.heatCap) {
        s.tug.heat = stats.heatCap;
        s.tug.overheated = true;
        this.sound.overheat();
        this.toast('ПЕРЕГРЕВ РЕЗАКА — жди охлаждения!', 'danger');
      }

      const tx = s.tug.x + Math.cos(s.tug.angle) * stats.cutterRange;
      const ty = s.tug.y + Math.sin(s.tug.angle) * stats.cutterRange;
      let hitTarget = null;
      let hitKind = null;
      let bestDist = stats.cutterRange;

      // Check attached nodes and drones along aim ray / near mouse
      for (const node of s.nodes) {
        if (!node.attached) continue;
        const dTug = dist(s.tug.x, s.tug.y, node.x, node.y);
        if (dTug > stats.cutterRange + node.type.radius) continue;
        const segD = this.pointToSegment(node.x, node.y, s.tug.x, s.tug.y, tx, ty);
        if (segD <= node.type.radius + 14 && dTug < bestDist) {
          bestDist = dTug;
          hitTarget = node;
          hitKind = 'node';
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
        s.cutterBeam = { x: hitTarget.x, y: hitTarget.y, crit: isCrit };
        if (hitKind === 'node') {
          const qBonus = (hitTarget.type.id === 'REACTOR' || hitTarget.type.id === 'RELIC_POD') ? (1 + 0.35 * this.getRelic('quantum_lance')) : 1;
          hitTarget.hp -= dmg * qBonus;
          hitTarget.flash = 0.1;
          if (Math.random() < 0.45) this.spawnParticles(hitTarget.x, hitTarget.y, isCrit ? '#ffffff' : '#fde68a', 1, 120, 0.25);
          if (hitTarget.hp <= 0) this.detachNode(hitTarget);
        } else {
          const qBonus = 1 + 0.35 * this.getRelic('quantum_lance');
          hitTarget.hp -= dmg * qBonus;
          hitTarget.flash = 0.1;
          if (Math.random() < 0.45) this.spawnParticles(hitTarget.x, hitTarget.y, '#fca5a5', 1, 120, 0.25);
          if (hitTarget.hp <= 0) this.killDrone(hitTarget);
        }

        // Chain arc relic
        if (this.getRelic('chain_arc') > 0 && Math.random() < dt * 4.2) {
          const sec = s.nodes.find((n) => n !== hitTarget && n.attached && dist(n.x, n.y, hitTarget.x, hitTarget.y) < 130);
          if (sec) {
            sec.hp -= dmg * 0.45 * this.getRelic('chain_arc');
            sec.flash = 0.12;
            s.arcs.push({ x1: hitTarget.x, y1: hitTarget.y, x2: sec.x, y2: sec.y, life: 0.14 });
            if (sec.hp <= 0) this.detachNode(sec);
          }
        }
      } else {
        s.cutterBeam = { x: tx, y: ty, crit: false };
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

    // Tractor beam (manual RMB/E or smart auto-tractor for nearest loose loot)
    const tractorActive = this.mouse.right || this.keys.has('KeyE') || this.save.settings.autoTractor;
    s.tractorTarget = null;
    if (tractorActive) {
      let best = null;
      const pullRadius = (this.mouse.right || this.keys.has('KeyE') ? 280 : 185) * stats.tractorMult;
      let bestD = pullRadius;
      for (const n of s.nodes) {
        if (n.attached) continue;
        const d = dist(s.tug.x, s.tug.y, n.x, n.y);
        if (d < bestD) { bestD = d; best = n; }
      }
      if (best) {
        s.tractorTarget = best;
        const targetDist = 48;
        const dx = s.tug.x - best.x;
        const dy = s.tug.y - best.y;
        const d = Math.hypot(dx, dy) || 1;
        const force = (d > targetDist ? 370 : 90) * stats.tractorMult / best.type.mass;
        best.vx += (dx / d) * force * dt;
        best.vy += (dy / d) * force * dt;
        // Also gently fling toward bay when near bay
        const db = dist(best.x, best.y, s.bay.x, s.bay.y);
        if (db < s.bay.radius + 95) {
          best.vx += ((s.bay.x - best.x) / (db || 1)) * 220 * dt;
          best.vy += ((s.bay.y - best.y) / (db || 1)) * 220 * dt;
        }
      }
    }

    // Update salvage nodes
    for (let i = s.nodes.length - 1; i >= 0; i--) {
      const n = s.nodes[i];
      if (n.flash > 0) n.flash -= dt;
      if (n.attached) {
        const wa = s.ship.angle + n.localAngle;
        n.x = s.ship.x + Math.cos(wa) * n.localDist;
        n.y = s.ship.y + Math.sin(wa) * n.localDist;
        n.rot = wa;
      } else {
        // Gravity sling relic
        if (this.getRelic('gravity_sling') > 0) {
          const dT = dist(n.x, n.y, s.tug.x, s.tug.y);
          if (dT > 45 && dT < 340) {
            n.vx += ((s.tug.x - n.x) / dT) * 75 * this.getRelic('gravity_sling') * dt;
            n.vy += ((s.tug.y - n.y) / dT) * 75 * this.getRelic('gravity_sling') * dt;
          }
        }
        // Anomalies pull loose loot too
        for (const an of s.anomalies) {
          const dA = dist(n.x, n.y, an.x, an.y);
          if (dA < an.radius && dA > 18) {
            n.vx += ((an.x - n.x) / dA) * an.strength * 0.65 * dt;
            n.vy += ((an.y - n.y) / dA) * an.strength * 0.65 * dt;
          }
        }
        n.vx *= Math.pow(0.48, dt);
        n.vy *= Math.pow(0.48, dt);
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.rot += n.vrot * dt;

        // Reactor meltdown countdown
        if (n.type.id === 'REACTOR' && n.countdown > 0) {
          n.countdown -= dt;
          n.alarmTick -= dt;
          if (n.alarmTick <= 0) {
            n.alarmTick = n.countdown < 5 ? 0.35 : 0.85;
            this.sound.alarm();
          }
          if (n.countdown <= 0) {
            this.spawnParticles(n.x, n.y, '#ef4444', 32, 260, 0.72);
            this.sound.explosion();
            s.cam.shake = 16;
            if (dist(n.x, n.y, s.tug.x, s.tug.y) < 150) this.damageTug(34, n.x, n.y);
            this.addFloat(n.x, n.y, 'ДЕТОНАЦИЯ!', '#ef4444', 18);
            s.nodes.splice(i, 1);
            continue;
          }
        }

        // Delivered into drop bay!
        if (dist(n.x, n.y, s.bay.x, s.bay.y) <= s.bay.radius + n.type.radius * 0.5) {
          this.deliverNode(n);
          s.nodes.splice(i, 1);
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
      s.tug.vx += Math.cos(a) * 65;
      s.tug.vy += Math.sin(a) * 65;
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

    // Update drones
    for (const dr of s.drones) {
      if (dr.flash > 0) dr.flash -= dt;
      const dT = dist(dr.x, dr.y, s.tug.x, s.tug.y);
      const desiredA = Math.atan2(s.tug.y - dr.y, s.tug.x - dr.x);
      dr.angle = desiredA;
      const orbitDir = dT > 220 ? 1 : dT < 140 ? -1 : 0;
      const tx = Math.cos(desiredA) * orbitDir * 100 - Math.sin(desiredA) * 70;
      const ty = Math.sin(desiredA) * orbitDir * 100 + Math.cos(desiredA) * 70;
      dr.vx += (tx - dr.vx) * Math.min(1, dt * 2.2);
      dr.vy += (ty - dr.vy) * Math.min(1, dt * 2.2);
      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;

      dr.fireCd -= dt;
      if (dr.fireCd <= 0 && dT < 440) {
        dr.fireCd = s.quotaMet ? rand(1.3, 2.0) : rand(2.1, 3.2);
        s.projectiles.push({
          x: dr.x, y: dr.y,
          vx: Math.cos(desiredA) * 260,
          vy: Math.sin(desiredA) * 260,
          life: 2.3,
          dmg: 11 + s.cfg.id * 2
        });
      }
      if (dT < 30) this.damageTug(14, dr.x, dr.y);
    }

    // Meteors
    const meteorRate = s.cfg.meteors * (s.quotaMet ? 1.55 : 1.0);
    s.meteorTimer -= dt * Math.max(0.2, meteorRate);
    if (s.meteorTimer <= 0) {
      s.meteorTimer = rand(1.6, 3.4);
      const a = Math.random() * Math.PI * 2;
      const distOut = 640;
      const sx = s.tug.x + Math.cos(a) * distOut;
      const sy = s.tug.y + Math.sin(a) * distOut;
      const aim = Math.atan2(s.tug.y + rand(-140, 140) - sy, s.tug.x + rand(-140, 140) - sx);
      const sp = rand(170, 275);
      s.meteors.push({ x: sx, y: sy, vx: Math.cos(aim) * sp, vy: Math.sin(aim) * sp, r: rand(9, 17), life: 5.5, rot: rand(0, 6) });
    }
    for (let i = s.meteors.length - 1; i >= 0; i--) {
      const m = s.meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.rot += dt * 2.2;
      m.life -= dt;
      if (dist(m.x, m.y, s.tug.x, s.tug.y) < m.r + 16) {
        this.damageTug(12 + m.r * 0.5, m.x, m.y);
        this.spawnParticles(m.x, m.y, '#f59e0b', 10, 120, 0.35);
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

    // Particles / texts / arcs
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const p = s.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) s.particles.splice(i, 1);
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
    if (this.hudTick >= 0.07) {
      this.hudTick = 0;
      this.updateHud();
    }
  }

  killDrone(dr) {
    const s = this.shift;
    const idx = s.drones.indexOf(dr);
    if (idx === -1) return;
    s.drones.splice(idx, 1);
    s.dronesKilled += 1;
    this.save.stats.dronesKilled += 1;
    if (this.save.stats.dronesKilled >= 5) this.unlockAch('drone_hunter');
    this.sound.explosion();
    s.cam.shake = Math.min(16, s.cam.shake + 7);
    this.spawnParticles(dr.x, dr.y, '#ef4444', 22, 190, 0.55);
    // Drop alloy scrap
    s.nodes.push({
      id: Math.random(),
      type: Math.random() < 0.35 ? SALVAGE_TYPES.DATA_CORE : SALVAGE_TYPES.ALLOY,
      attached: false,
      x: dr.x, y: dr.y, vx: rand(-30, 30), vy: rand(-30, 30),
      rot: 0, vrot: 2, hp: 10, maxHp: 10, flash: 0, countdown: 0
    });
    this.addFloat(dr.x, dr.y - 14, 'ДРОН УНИЧТОЖЕН', '#fca5a5', 14);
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
    ctx.fillStyle = '#06090f';
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle nebula glow
    const g = ctx.createRadialGradient(this.width * 0.5, this.height * 0.4, 40, this.width * 0.5, this.height * 0.4, this.width * 0.72);
    g.addColorStop(0, 'rgba(30, 41, 59, 0.32)');
    g.addColorStop(1, 'rgba(6, 9, 15, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.width, this.height);

    const cx = this.shift ? this.shift.cam.x : Math.sin(performance.now() * 0.00018) * 140;
    const cy = this.shift ? this.shift.cam.y : Math.cos(performance.now() * 0.00014) * 90;

    // Parallax stars
    for (const st of this.stars) {
      let sx = ((st.x - cx * st.depth) % this.width + this.width) % this.width;
      let sy = ((st.y - cy * st.depth) % this.height + this.height) % this.height;
      ctx.globalAlpha = st.alpha;
      ctx.fillStyle = st.tint;
      ctx.beginPath();
      ctx.arc(sx, sy, st.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (!this.shift) {
      this.renderTitleBackdrop(ctx);
      return;
    }

    const s = this.shift;
    const shX = (Math.random() - 0.5) * s.cam.shake;
    const shY = (Math.random() - 0.5) * s.cam.shake;

    ctx.save();
    ctx.translate(this.width / 2 - s.cam.x + shX, this.height / 2 - s.cam.y + shY);

    // Drop bay / Extraction ring
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.005);
    ctx.save();
    ctx.translate(s.bay.x, s.bay.y);
    ctx.fillStyle = s.quotaMet ? 'rgba(16, 185, 129, 0.14)' : 'rgba(34, 211, 238, 0.09)';
    ctx.beginPath();
    ctx.arc(0, 0, s.bay.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.setLineDash([12, 8]);
    ctx.strokeStyle = s.quotaMet ? `rgba(52, 211, 153, ${0.65 + pulse * 0.35})` : 'rgba(34, 211, 238, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, s.bay.radius + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = s.quotaMet ? '#6ee7b7' : '#a5f3fc';
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(s.quotaMet ? 'ШЛЮЗ / ЭВАКУАЦИЯ [F]' : 'ШЛЮЗ ПРИЁМА ЛОМА', 0, -4);
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.68)';
    ctx.fillText(`×${s.mult.toFixed(2)}`, 0, 12);
    ctx.restore();

    // Anomalies
    for (const an of s.anomalies) {
      const ag = ctx.createRadialGradient(an.x, an.y, 6, an.x, an.y, an.radius);
      ag.addColorStop(0, 'rgba(168, 85, 247, 0.6)');
      ag.addColorStop(0.28, 'rgba(168, 85, 247, 0.16)');
      ag.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(an.x, an.y, an.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(an.x, an.y, 20 + Math.sin(an.phase) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Derelict ship hull
    ctx.save();
    ctx.translate(s.ship.x, s.ship.y);
    ctx.rotate(s.ship.angle);
    ctx.fillStyle = s.cfg.hullColor;
    ctx.strokeStyle = s.cfg.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, s.ship.radius * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const pl of s.ship.plates) {
      ctx.save();
      ctx.rotate(pl.angle);
      ctx.translate(pl.dist, 0);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-pl.w / 2, -pl.h / 2, pl.w, pl.h);
      ctx.strokeRect(-pl.w / 2, -pl.h / 2, pl.w, pl.h);
      ctx.fillStyle = s.cfg.accent;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(-pl.w * 0.3, -2, pl.w * 0.6, 4);
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    // Core reactor silhouette
    ctx.strokeStyle = s.cfg.accent;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, s.ship.radius * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();

    // Tether beams for attached nodes
    for (const n of s.nodes) {
      if (!n.attached) continue;
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s.ship.x + (n.x - s.ship.x) * 0.52, s.ship.y + (n.y - s.ship.y) * 0.52);
      ctx.lineTo(n.x, n.y);
      ctx.stroke();
    }

    // Salvage nodes
    for (const n of s.nodes) {
      this.drawNode(ctx, n);
    }

    // Tractor beam
    if (s.tractorTarget) {
      const n = s.tractorTarget;
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.62)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(s.tug.x, s.tug.y);
      ctx.lineTo(n.x, n.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Cutter beam
    if (s.cutterBeam) {
      const b = s.cutterBeam;
      ctx.strokeStyle = b.crit ? 'rgba(255, 255, 255, 0.95)' : 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = b.crit ? 9 : 7;
      ctx.beginPath();
      ctx.moveTo(s.tug.x + Math.cos(s.tug.angle) * 18, s.tug.y + Math.sin(s.tug.angle) * 18);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.strokeStyle = b.crit ? '#fde68a' : '#fef08a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(s.tug.x + Math.cos(s.tug.angle) * 18, s.tug.y + Math.sin(s.tug.angle) * 18);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Chain arcs
    for (const a of s.arcs) {
      ctx.strokeStyle = `rgba(34, 211, 238, ${clamp(a.life / 0.14, 0, 1)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      ctx.lineTo((a.x1 + a.x2) / 2 + rand(-14, 14), (a.y1 + a.y2) / 2 + rand(-14, 14));
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
    }

    // Drones
    for (const dr of s.drones) {
      ctx.save();
      ctx.translate(dr.x, dr.y);
      ctx.rotate(dr.angle);
      ctx.fillStyle = dr.flash > 0 ? '#ffffff' : '#3b1016';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-10, -12);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-10, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      const hpRatio = clamp(dr.hp / dr.maxHp, 0, 1);
      if (hpRatio < 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(dr.x - 16, dr.y - 24, 32, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(dr.x - 16, dr.y - 24, 32 * hpRatio, 4);
      }
    }

    // Meteors
    for (const m of s.meteors) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const rr = m.r * (i % 2 === 0 ? 1 : 0.78);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Projectiles
    for (const p of s.projectiles) {
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Tug
    ctx.save();
    ctx.translate(s.tug.x, s.tug.y);
    if (s.tug.shield > 1) {
      ctx.strokeStyle = `rgba(34, 211, 238, ${0.18 + (s.tug.shield / s.tug.maxShield) * 0.28})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.rotate(s.tug.angle);
    ctx.fillStyle = s.tug.invuln > 0 && Math.floor(performance.now() / 60) % 2 === 0 ? '#fecaca' : '#0f172a';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-10, -14);
    ctx.lineTo(-16, -7);
    ctx.lineTo(-16, 7);
    ctx.lineTo(-10, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cockpit visor
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(5, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Particles
    for (const p of s.particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating numbers
    for (const t of s.texts) {
      ctx.globalAlpha = clamp(t.life / t.maxLife, 0, 1);
      ctx.font = `700 ${t.size}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Off-screen compass arrow to Drop Bay
    this.drawCompass(ctx, s.bay.x, s.bay.y, s.quotaMet ? '#34d399' : '#22d3ee', s.quotaMet ? 'ШЛЮЗ' : 'СБРОС');
    // Compass arrow to ship if far
    this.drawCompass(ctx, s.ship.x, s.ship.y, s.cfg.accent, 'КОРАБЛЬ');
  }

  drawNode(ctx, n) {
    const t = n.type;
    const r = t.radius;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.rot);
    ctx.fillStyle = n.flash > 0 ? '#ffffff' : `${t.color}33`;
    ctx.strokeStyle = n.flash > 0 ? '#ffffff' : t.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const sides = t.shape === 'diamond' ? 4 : t.shape === 'oct' ? 8 : 6;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = t.glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Attached HP bar
    if (n.attached && n.hp < n.maxHp) {
      const pct = clamp(n.hp / n.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.fillRect(n.x - 16, n.y - r - 9, 32, 4);
      ctx.fillStyle = t.color;
      ctx.fillRect(n.x - 16, n.y - r - 9, 32 * pct, 4);
    }
    // Reactor meltdown timer
    if (!n.attached && t.id === 'REACTOR' && n.countdown > 0) {
      ctx.font = '800 12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = n.countdown < 6 ? '#ef4444' : '#fca5a5';
      ctx.fillText(`${n.countdown.toFixed(1)}s`, n.x, n.y - r - 8);
    }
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

  renderTitleBackdrop(ctx) {
    const t = performance.now() * 0.0005;
    ctx.save();
    ctx.translate(this.width * 0.5, this.height * 0.5);
    ctx.rotate(t);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 210, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 290, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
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
