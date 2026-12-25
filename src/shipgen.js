// ORBIT SCRAP v2.0 — Procedural Multi-Layer Ship Generator & Sci-Fi Canvas Renderer

import { SALVAGE_TYPES } from './data.js';

const rand = (min, max) => min + Math.random() * (max - min);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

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

// Transform ship-local coordinates (lx, ly) into world coordinates given ship angle
export function localToWorld(ship, lx, ly) {
  const c = Math.cos(ship.angle);
  const s = Math.sin(ship.angle);
  return {
    x: ship.x + lx * c - ly * s,
    y: ship.y + lx * s + ly * c
  };
}

// Generate recognizable sci-fi hull structural modules, armor bays, turrets & plasma vents
export function generateShipBlueprint(cfg) {
  const R = cfg.shipRadius;
  const hullClass = cfg.hullClass || 'barge';
  const decks = [];
  const thrusters = [];
  const beacons = [];
  const stripes = [];

  if (hullClass === 'barge') {
    // Heavy rectangular industrial salvage barge with bow bumper and twin engine pods
    decks.push({ kind: 'rect', x: 0, y: 0, w: R * 1.48, h: R * 0.78, fill: '#172233', stroke: '#475569' });
    decks.push({ kind: 'rect', x: R * 0.54, y: 0, w: R * 0.34, h: R * 0.92, fill: '#1e293b', stroke: cfg.accent });
    decks.push({ kind: 'rect', x: -R * 0.64, y: -R * 0.34, w: R * 0.42, h: R * 0.24, fill: '#1e293b', stroke: '#64748b' });
    decks.push({ kind: 'rect', x: -R * 0.64, y: R * 0.34, w: R * 0.42, h: R * 0.24, fill: '#1e293b', stroke: '#64748b' });
    decks.push({ kind: 'rect', x: 0, y: 0, w: R * 0.72, h: R * 0.36, fill: '#0f172a', stroke: 'rgba(148,163,184,0.4)' });
    thrusters.push({ x: -R * 0.86, y: -R * 0.34, r: 10 }, { x: -R * 0.86, y: R * 0.34, r: 10 });
    stripes.push({ x: R * 0.54, y: -R * 0.36, w: 28, h: 7 }, { x: R * 0.54, y: R * 0.36, w: 28, h: 7 });
    beacons.push({ x: R * 0.7, y: -R * 0.42, phase: 0 }, { x: R * 0.7, y: R * 0.42, phase: 2.1 }, { x: -R * 0.72, y: 0, phase: 4.0 });
  } else if (hullClass === 'frigate') {
    // Sleek twin-wing scientific frigate with long bow sensor spine and cryo wings
    decks.push({
      kind: 'poly',
      pts: [
        [R * 0.98, 0], [R * 0.36, -R * 0.34], [-R * 0.68, -R * 0.46],
        [-R * 0.88, -R * 0.22], [-R * 0.88, R * 0.22], [-R * 0.68, R * 0.46], [R * 0.36, R * 0.34]
      ],
      fill: '#132436',
      stroke: '#38bdf8'
    });
    decks.push({ kind: 'rect', x: -R * 0.1, y: -R * 0.68, w: R * 0.58, h: R * 0.22, fill: '#163047', stroke: '#22d3ee' });
    decks.push({ kind: 'rect', x: -R * 0.1, y: R * 0.68, w: R * 0.58, h: R * 0.22, fill: '#163047', stroke: '#22d3ee' });
    decks.push({ kind: 'circle', x: R * 0.18, y: 0, r: R * 0.22, fill: '#0b1929', stroke: '#22d3ee' });
    thrusters.push({ x: -R * 0.9, y: -R * 0.18, r: 11 }, { x: -R * 0.9, y: R * 0.18, r: 11 });
    beacons.push({ x: R * 0.9, y: 0, phase: 0.4 }, { x: -R * 0.1, y: -R * 0.76, phase: 1.8 }, { x: -R * 0.1, y: R * 0.76, phase: 3.3 });
  } else if (hullClass === 'dreadnought') {
    // Heavy brutalist mining dreadnought with forward mandible jaws and ore drums
    decks.push({ kind: 'rect', x: -R * 0.08, y: 0, w: R * 1.4, h: R * 0.96, fill: '#261d17', stroke: '#f97316' });
    decks.push({ kind: 'rect', x: R * 0.64, y: -R * 0.36, w: R * 0.54, h: R * 0.26, fill: '#33241a', stroke: '#fb923c' });
    decks.push({ kind: 'rect', x: R * 0.64, y: R * 0.36, w: R * 0.54, h: R * 0.26, fill: '#33241a', stroke: '#fb923c' });
    decks.push({ kind: 'circle', x: -R * 0.28, y: -R * 0.56, r: R * 0.2, fill: '#1c1512', stroke: '#9a3412' });
    decks.push({ kind: 'circle', x: -R * 0.28, y: R * 0.56, r: R * 0.2, fill: '#1c1512', stroke: '#9a3412' });
    decks.push({ kind: 'rect', x: 0, y: 0, w: R * 0.65, h: R * 0.48, fill: '#18110e', stroke: 'rgba(249,115,22,0.5)' });
    thrusters.push({ x: -R * 0.82, y: -R * 0.32, r: 13 }, { x: -R * 0.82, y: 0, r: 14 }, { x: -R * 0.82, y: R * 0.32, r: 13 });
    stripes.push({ x: R * 0.72, y: -R * 0.36, w: 36, h: 7 }, { x: R * 0.72, y: R * 0.36, w: 36, h: 7 });
    beacons.push({ x: R * 0.9, y: -R * 0.36, phase: 0 }, { x: R * 0.9, y: R * 0.36, phase: 2.5 }, { x: -R * 0.76, y: -R * 0.46, phase: 4.1 });
  } else if (hullClass === 'carrier') {
    // Broad flight-deck assault carrier with twin sponsons and runway stripe
    decks.push({ kind: 'rect', x: 0, y: 0, w: R * 1.66, h: R * 0.84, fill: '#201730', stroke: '#a855f7' });
    decks.push({ kind: 'rect', x: -R * 0.14, y: -R * 0.64, w: R * 0.84, h: R * 0.32, fill: '#2b1e42', stroke: '#c084fc' });
    decks.push({ kind: 'rect', x: -R * 0.14, y: R * 0.64, w: R * 0.84, h: R * 0.32, fill: '#2b1e42', stroke: '#c084fc' });
    decks.push({ kind: 'rect', x: R * 0.05, y: 0, w: R * 1.38, h: R * 0.28, fill: '#120d1d', stroke: 'rgba(192,132,252,0.45)' });
    thrusters.push({ x: -R * 0.86, y: -R * 0.28, r: 12 }, { x: -R * 0.86, y: R * 0.28, r: 12 }, { x: -R * 0.58, y: -R * 0.64, r: 10 }, { x: -R * 0.58, y: R * 0.64, r: 10 });
    stripes.push({ x: R * 0.68, y: 0, w: 46, h: 6 }, { x: -R * 0.58, y: 0, w: 46, h: 6 });
    beacons.push({ x: R * 0.82, y: -R * 0.38, phase: 0 }, { x: R * 0.82, y: R * 0.38, phase: 1.5 }, { x: -R * 0.82, y: -R * 0.38, phase: 3.1 }, { x: -R * 0.82, y: R * 0.38, phase: 4.7 });
  } else {
    // Colossal Citadel / Abyss ringed flagship with radial armored bastions & fusion ring
    decks.push({ kind: 'circle', x: 0, y: 0, r: R * 0.72, fill: '#241218', stroke: cfg.accent });
    decks.push({ kind: 'circle', x: 0, y: 0, r: R * 0.36, fill: '#12090d', stroke: '#fb7185' });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      decks.push({ kind: 'arm', angle: a, dist: R * 0.62, w: R * 0.44, h: R * 0.22, fill: '#2d161f', stroke: cfg.accent });
      beacons.push({ x: Math.cos(a) * R * 0.82, y: Math.sin(a) * R * 0.82, phase: i * 1.05 });
    }
  }

  // Generate salvage nodes: Two-layer architecture!
  // Layer A (Shielded Inner Bays) + Armor Plates covering them
  const nodes = [];
  const armorCount = cfg.armorPlates || 4;
  const highValuePool = cfg.id === 1
    ? ['DATA_CORE', 'ALLOY', 'ALLOY', 'CRYO_CELL']
    : cfg.id === 2
      ? ['DATA_CORE', 'REACTOR', 'ALLOY', 'RELIC_POD', 'CRYO_CELL']
      : ['REACTOR', 'DATA_CORE', 'RELIC_POD', 'ALLOY'];

  let nextId = 1;
  for (let i = 0; i < armorCount; i++) {
    const a = (i / armorCount) * Math.PI * 2 + 0.35;
    const bayDist = R * 0.64;
    const plateDist = R * 0.86;
    const innerKey = highValuePool[i % highValuePool.length];
    const innerType = SALVAGE_TYPES[innerKey];
    const plateType = SALVAGE_TYPES.ARMOR_PLATE;

    const plateId = nextId++;
    const innerId = nextId++;

    // Outer armor plate (must be cut first to expose the inner vault loot!)
    nodes.push({
      id: plateId,
      type: plateType,
      attached: true,
      isArmor: true,
      shieldsNodeId: innerId,
      shieldedBy: null,
      localAngle: a,
      localDist: plateDist,
      x: Math.cos(a) * plateDist,
      y: Math.sin(a) * plateDist,
      vx: 0,
      vy: 0,
      rot: a,
      vrot: 0,
      hp: plateType.hp * (1 + (cfg.id - 1) * 0.14),
      maxHp: plateType.hp * (1 + (cfg.id - 1) * 0.14),
      flash: 0,
      countdown: 0,
      thrownTimer: 0,
      alarmTick: 0
    });

    // Shielded inner high-value node sitting inside the bay
    nodes.push({
      id: innerId,
      type: innerType,
      attached: true,
      isArmor: false,
      shieldsNodeId: null,
      shieldedBy: plateId,
      localAngle: a,
      localDist: bayDist,
      x: Math.cos(a) * bayDist,
      y: Math.sin(a) * bayDist,
      vx: 0,
      vy: 0,
      rot: a,
      vrot: 0,
      hp: innerType.hp * (1 + (cfg.id - 1) * 0.12),
      maxHp: innerType.hp * (1 + (cfg.id - 1) * 0.12),
      flash: 0,
      countdown: innerType.countdown || 0,
      thrownTimer: 0,
      alarmTick: 0
    });
  }

  // Layer B: Exterior accessible salvage nodes mounted along hull periphery
  const outerCount = Math.max(6, cfg.nodeCount - armorCount);
  for (let i = 0; i < outerCount; i++) {
    const typeKey = pickWeighted(cfg.weights);
    const t = SALVAGE_TYPES[typeKey];
    const a = (i / outerCount) * Math.PI * 2 + rand(-0.1, 0.1);
    const localDist = R * (i % 2 === 0 ? 1.02 : 0.9) + rand(-6, 12);
    nodes.push({
      id: nextId++,
      type: t,
      attached: true,
      isArmor: false,
      shieldsNodeId: null,
      shieldedBy: null,
      localAngle: a,
      localDist,
      x: Math.cos(a) * localDist,
      y: Math.sin(a) * localDist,
      vx: 0,
      vy: 0,
      rot: a,
      vrot: rand(-1.2, 1.2),
      hp: t.hp * (1 + (cfg.id - 1) * 0.12),
      maxHp: t.hp * (1 + (cfg.id - 1) * 0.12),
      flash: 0,
      countdown: t.countdown || 0,
      thrownTimer: 0,
      alarmTick: 0
    });
  }

  // Ship-mounted automated defense turrets (can be sliced off for TURRET_CORE!)
  const turrets = [];
  const turretCount = cfg.turrets || 0;
  for (let i = 0; i < turretCount; i++) {
    const a = (i / Math.max(1, turretCount)) * Math.PI * 2 + 0.9;
    const localDist = R * 0.88;
    turrets.push({
      id: i + 1,
      localAngle: a,
      localDist,
      x: Math.cos(a) * localDist,
      y: Math.sin(a) * localDist,
      aimAngle: a,
      hp: 68 * (1 + (cfg.id - 1) * 0.2),
      maxHp: 68 * (1 + (cfg.id - 1) * 0.2),
      fireCd: rand(2.2, 3.6),
      telegraph: 0,
      stunTimer: 0,
      flash: 0
    });
  }

  // Ruptured plasma vents (periodic directional flame jets)
  const vents = [];
  const ventCount = cfg.vents || 0;
  for (let i = 0; i < ventCount; i++) {
    const a = (i / Math.max(1, ventCount)) * Math.PI * 2 + 1.55;
    const localDist = R * 0.78;
    vents.push({
      localAngle: a,
      localDist,
      x: Math.cos(a) * localDist,
      y: Math.sin(a) * localDist,
      cycle: rand(0, 6.5),
      period: 6.4,
      warnDuration: 1.2,
      activeDuration: 1.7,
      length: 125
    });
  }

  return {
    ship: {
      x: 0,
      y: 0,
      angle: 0,
      radius: R,
      hullClass,
      decks,
      thrusters,
      beacons,
      stripes
    },
    nodes,
    turrets,
    vents
  };
}

// ---------- SCI-FI CANVAS RENDERERS ----------

export function renderBackdrop(ctx, width, height, camX, camY, stars, bgDebris, cfg, now) {
  // Deep orbital void gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#04070e');
  bgGrad.addColorStop(0.55, '#070d19');
  bgGrad.addColorStop(1, '#091120');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle colored nebula clouds (parallax 0.08)
  const nebX = width * 0.28 - camX * 0.06;
  const nebY = height * 0.3 - camY * 0.06;
  const ng = ctx.createRadialGradient(nebX, nebY, 30, nebX, nebY, width * 0.55);
  ng.addColorStop(0, `${cfg.accent}18`);
  ng.addColorStop(0.5, 'rgba(15, 23, 42, 0.18)');
  ng.addColorStop(1, 'rgba(6, 9, 15, 0)');
  ctx.fillStyle = ng;
  ctx.fillRect(0, 0, width, height);

  // Distant orbital planet limb on bottom-right (parallax 0.05)
  const px = width * 0.84 - camX * 0.04;
  const py = height * 0.86 - camY * 0.04;
  const pr = Math.max(width, height) * 0.36;
  ctx.save();
  const atm = ctx.createRadialGradient(px - pr * 0.25, py - pr * 0.25, pr * 0.72, px, py, pr * 1.14);
  atm.addColorStop(0, 'rgba(0,0,0,0)');
  atm.addColorStop(0.76, `${cfg.planetRim || '#38bdf8'}38`);
  atm.addColorStop(0.92, `${cfg.planetRim || '#38bdf8'}14`);
  atm.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = atm;
  ctx.beginPath();
  ctx.arc(px, py, pr * 1.14, 0, Math.PI * 2);
  ctx.fill();

  const pGrad = ctx.createRadialGradient(px - pr * 0.42, py - pr * 0.42, pr * 0.08, px, py, pr);
  pGrad.addColorStop(0, `${cfg.planetColor || '#1e3a8a'}b0`);
  pGrad.addColorStop(0.55, '#091122');
  pGrad.addColorStop(1, '#03060c');
  ctx.fillStyle = pGrad;
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Multi-layer parallax stars
  for (const st of stars) {
    const sx = ((st.x - camX * st.depth) % width + width) % width;
    const sy = ((st.y - camY * st.depth) % height + height) % height;
    const tw = st.twinkle ? 0.75 + 0.25 * Math.sin(now * 0.003 + st.phase) : 1;
    ctx.globalAlpha = st.alpha * tw;
    ctx.fillStyle = st.tint;
    ctx.beginPath();
    ctx.arc(sx, sy, st.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Distant drifting hull wreckage silhouettes (parallax 0.22)
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.14)';
  ctx.lineWidth = 1;
  for (const d of bgDebris) {
    const dx = ((d.x - camX * 0.22) % (width + 260) + (width + 260)) % (width + 260) - 130;
    const dy = ((d.y - camY * 0.22) % (height + 260) + (height + 260)) % (height + 260) - 130;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(d.rot + now * 0.00012 * d.spin);
    ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
    ctx.strokeRect(-d.w / 2, -d.h / 2, d.w, d.h);
    ctx.restore();
  }
  ctx.restore();

  // Subtle tactical orbital grid in world space
  const gridSize = 140;
  const offsetX = ((-camX % gridSize) + gridSize) % gridSize;
  const offsetY = ((-camY % gridSize) + gridSize) % gridSize;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.038)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = offsetX; x < width; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = offsetY; y < height; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();
}

export function renderDerelictShip(ctx, ship, cfg, now) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  // Subtle ambient shadow halo behind hulk
  const sg = ctx.createRadialGradient(0, 0, ship.radius * 0.2, 0, 0, ship.radius * 1.12);
  sg.addColorStop(0, `${cfg.accent}18`);
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(0, 0, ship.radius * 1.12, 0, Math.PI * 2);
  ctx.fill();

  // Structural girder spokes
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.38)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * ship.radius * 0.78, Math.sin(a) * ship.radius * 0.78);
    ctx.stroke();
  }

  // Decks / Hull modules
  for (const d of ship.decks) {
    ctx.save();
    ctx.fillStyle = d.fill;
    ctx.strokeStyle = d.stroke;
    ctx.lineWidth = 1.8;
    if (d.kind === 'rect') {
      ctx.beginPath();
      ctx.roundRect(d.x - d.w / 2, d.y - d.h / 2, d.w, d.h, 6);
      ctx.fill();
      ctx.stroke();
      // Panel seam lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(d.x - d.w * 0.42, d.y);
      ctx.lineTo(d.x + d.w * 0.42, d.y);
      ctx.moveTo(d.x, d.y - d.h * 0.42);
      ctx.lineTo(d.x, d.y + d.h * 0.42);
      ctx.stroke();
    } else if (d.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (d.kind === 'poly') {
      ctx.beginPath();
      d.pts.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (d.kind === 'arm') {
      ctx.rotate(d.angle);
      ctx.beginPath();
      ctx.roundRect(d.dist - d.w / 2, -d.h / 2, d.w, d.h, 5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hazard stripes
  for (const st of ship.stripes) {
    ctx.fillStyle = cfg.accent;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(st.x - st.w / 2, st.y - st.h / 2, st.w, st.h);
    ctx.fillStyle = '#090d16';
    for (let sx = -st.w / 2; sx < st.w / 2; sx += 8) {
      ctx.fillRect(st.x + sx, st.y - st.h / 2, 3, st.h);
    }
    ctx.globalAlpha = 1;
  }

  // Dead / flickering engine bells
  for (const th of ship.thrusters) {
    ctx.fillStyle = '#0b1120';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(th.x, th.y, th.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const ember = 0.2 + 0.2 * Math.sin(now * 0.008 + th.y);
    ctx.fillStyle = `rgba(249, 115, 22, ${ember})`;
    ctx.beginPath();
    ctx.arc(th.x, th.y, th.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central reactor/core silhouette
  const corePulse = 0.55 + 0.45 * Math.sin(now * 0.004);
  ctx.strokeStyle = cfg.accent;
  ctx.globalAlpha = 0.38 + corePulse * 0.25;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, ship.radius * 0.21, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `${cfg.accent}26`;
  ctx.beginPath();
  ctx.arc(0, 0, ship.radius * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Hull designation stencil
  ctx.fillStyle = 'rgba(226, 232, 240, 0.26)';
  ctx.font = '800 11px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.code, 0, 4);

  // Blinking emergency nav strobes
  for (const b of ship.beacons) {
    const on = Math.sin(now * 0.0055 + b.phase) > 0.55;
    if (!on) continue;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderVent(ctx, ship, v, now) {
  const dir = ship.angle + v.localAngle;
  const t = v.cycle;
  const activeStart = v.period - v.activeDuration;
  const warnStart = activeStart - v.warnDuration;

  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.rotate(dir);

  // Vent nozzle
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = t >= activeStart ? '#f97316' : t >= warnStart ? '#fbbf24' : '#64748b';
  ctx.lineWidth = 1.8;
  ctx.fillRect(-5, -6, 12, 12);
  ctx.strokeRect(-5, -6, 12, 12);

  if (t >= warnStart && t < activeStart) {
    // Warning flicker telegraph
    const flick = 0.45 + 0.55 * Math.sin(now * 0.045);
    ctx.strokeStyle = `rgba(251, 191, 36, ${flick * 0.7})`;
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(v.length, 0);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (t >= activeStart) {
    // Active roaring plasma jet cone
    const jitter = Math.sin(now * 0.08) * 4;
    const grad = ctx.createLinearGradient(6, 0, v.length, 0);
    grad.addColorStop(0, 'rgba(255, 247, 237, 0.95)');
    grad.addColorStop(0.28, 'rgba(249, 115, 22, 0.82)');
    grad.addColorStop(0.75, 'rgba(239, 68, 68, 0.42)');
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(6, -5);
    ctx.lineTo(v.length, -20 + jitter);
    ctx.lineTo(v.length, 20 + jitter);
    ctx.lineTo(6, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function renderTurret(ctx, tr, now) {
  ctx.save();
  ctx.translate(tr.x, tr.y);

  // Telegraph laser sightline before firing
  if (tr.telegraph > 0 && tr.stunTimer <= 0) {
    const pct = clamp(1 - tr.telegraph / 0.65, 0, 1);
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.3 + pct * 0.7})`;
    ctx.lineWidth = 1.2 + pct * 1.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(tr.aimAngle) * 340, Math.sin(tr.aimAngle) * 340);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Base pedestal
  ctx.fillStyle = '#1f2937';
  ctx.strokeStyle = tr.stunTimer > 0 ? '#38bdf8' : '#ef4444';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rotating gun head
  ctx.rotate(tr.aimAngle);
  ctx.fillStyle = tr.flash > 0 ? '#ffffff' : '#3b1016';
  ctx.strokeStyle = tr.stunTimer > 0 ? '#38bdf8' : '#fb7185';
  ctx.lineWidth = 1.8;
  // Twin barrels
  ctx.fillRect(6, -6, 13, 3.6);
  ctx.fillRect(6, 2.4, 13, 3.6);
  ctx.beginPath();
  ctx.roundRect(-8, -8, 17, 16, 4);
  ctx.fill();
  ctx.stroke();
  // Optical sensor dot
  ctx.fillStyle = tr.stunTimer > 0 ? '#38bdf8' : (tr.telegraph > 0 ? '#fef08a' : '#ef4444');
  ctx.beginPath();
  ctx.arc(2, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Stun sparks indicator
  if (tr.stunTimer > 0) {
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.5 + 0.4 * Math.sin(now * 0.025)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, 18, 0, Math.PI * 2);
    ctx.stroke();
  }

  // HP bar
  if (tr.hp < tr.maxHp) {
    const pct = clamp(tr.hp / tr.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(tr.x - 16, tr.y - 22, 32, 4);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(tr.x - 16, tr.y - 22, 32 * pct, 4);
  }
}

export function renderSalvageNode(ctx, n, isShielded, now) {
  const t = n.type;
  const r = t.radius;

  // Kinetic throw motion trail
  if (!n.attached && n.thrownTimer > 0) {
    const speed = Math.hypot(n.vx, n.vy);
    if (speed > 120) {
      const ang = Math.atan2(n.vy, n.vx);
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
      ctx.lineWidth = r * 0.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(n.x, n.y);
      ctx.lineTo(n.x - Math.cos(ang) * Math.min(46, speed * 0.08), n.y - Math.sin(ang) * Math.min(46, speed * 0.08));
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.rotate(n.rot);
  if (isShielded) ctx.globalAlpha = 0.58;

  const stroke = n.flash > 0 ? '#ffffff' : t.color;
  const fill = n.flash > 0 ? '#ffffff' : `${t.color}2b`;
  ctx.lineWidth = 2;

  if (t.shape === 'armor') {
    // Heavy beveled sci-fi armor slab with cut-bolt indicators & hazard trim
    ctx.fillStyle = n.flash > 0 ? '#ffffff' : '#1e293b';
    ctx.strokeStyle = n.flash > 0 ? '#ffffff' : '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(-10, -r * 1.15);
    ctx.lineTo(9, -r * 0.9);
    ctx.lineTo(9, r * 0.9);
    ctx.lineTo(-10, r * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Warning stripe along outer edge
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(3, -r * 0.65, 3.5, r * 1.3);
    // Glowing cut bolts (when attached)
    if (n.attached) {
      const bp = 0.6 + 0.4 * Math.sin(now * 0.01);
      ctx.fillStyle = `rgba(251, 191, 36, ${bp})`;
      ctx.beginPath();
      ctx.arc(-6, -r * 0.65, 3, 0, Math.PI * 2);
      ctx.arc(-6, r * 0.65, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (t.shape === 'girder') {
    // Industrial titanium hull girder
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.roundRect(-r * 0.95, -r * 0.65, r * 1.9, r * 1.3, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, -r * 0.45);
    ctx.lineTo(r * 0.65, r * 0.45);
    ctx.moveTo(-r * 0.65, r * 0.45);
    ctx.lineTo(r * 0.65, -r * 0.45);
    ctx.stroke();
  } else if (t.shape === 'ingot') {
    // Golden chamfered rare alloy bar
    ctx.fillStyle = n.flash > 0 ? '#ffffff' : '#451a03';
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.72);
    ctx.lineTo(r * 0.85, -r * 0.72);
    ctx.lineTo(r * 1.05, 0);
    ctx.lineTo(r * 0.85, r * 0.72);
    ctx.lineTo(-r * 0.85, r * 0.72);
    ctx.lineTo(-r * 1.05, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-r * 0.48, -3, r * 0.96, 6);
  } else if (t.shape === 'datacore') {
    // Armored cyan black box with blinking telemetry LEDs
    ctx.fillStyle = n.flash > 0 ? '#ffffff' : '#082f49';
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.roundRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9);
    ctx.fillStyle = Math.sin(now * 0.012 + n.id) > 0 ? '#a5f3fc' : '#0284c7';
    ctx.beginPath();
    ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (t.shape === 'cryo') {
    // Twin pressurized cryo cylinder
    ctx.fillStyle = n.flash > 0 ? '#ffffff' : '#0c4a6e';
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.roundRect(-r * 0.95, -r * 0.58, r * 1.9, r * 1.16, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(-r * 0.4, -r * 0.42, r * 0.8, r * 0.84);
  } else if (t.shape === 'reactor') {
    // Pulsing unstable containment reactor
    const pulse = 0.65 + 0.35 * Math.sin(now * (!n.attached ? 0.025 : 0.008));
    ctx.fillStyle = n.flash > 0 ? '#ffffff' : '#450a0a';
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 3 containment fins
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + now * 0.003;
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, a, a + 0.9);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(248, 113, 113, ${pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
  } else if (t.shape === 'pod') {
    // Violet hexagonal relic pod with rotating inner ring
    ctx.fillStyle = n.flash > 0 ? '#ffffff' : '#2e1065';
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else if (t.shape === 'repair') {
    // Emerald repair kit with crisp cross
    ctx.fillStyle = n.flash > 0 ? '#ffffff' : '#064e3b';
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.roundRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6ee7b7';
    ctx.fillRect(-2.5, -r * 0.52, 5, r * 1.04);
    ctx.fillRect(-r * 0.52, -2.5, r * 1.04, 5);
  } else {
    // Turret salvage module
    ctx.fillStyle = n.flash > 0 ? '#ffffff' : '#4c0519';
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.roundRect(-r * 0.8, -r * 0.72, r * 1.6, r * 1.44, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fecdd3';
    ctx.fillRect(r * 0.3, -4, r * 0.7, 2.8);
    ctx.fillRect(r * 0.3, 1.2, r * 0.7, 2.8);
  }

  ctx.restore();

  // Shielded lock indicator over protected inner bay item
  if (isShielded && n.attached) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Attached HP bar
  if (n.attached && n.hp < n.maxHp) {
    const pct = clamp(n.hp / n.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(n.x - 16, n.y - r - 9, 32, 4);
    ctx.fillStyle = t.glow;
    ctx.fillRect(n.x - 16, n.y - r - 9, 32 * pct, 4);
  }

  // Reactor meltdown arc & countdown
  if (!n.attached && t.id === 'REACTOR' && n.countdown > 0) {
    const ratio = clamp(n.countdown / (t.countdown || 20), 0, 1);
    ctx.strokeStyle = n.countdown < 6 ? '#ef4444' : '#fca5a5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();
    ctx.font = '800 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = n.countdown < 6 ? '#ef4444' : '#fca5a5';
    ctx.fillText(`${n.countdown.toFixed(1)}s`, n.x, n.y - r - 11);
  }
}

export function renderTug(ctx, tug, stats, boosting, thrustInput, now) {
  ctx.save();
  ctx.translate(tug.x, tug.y);

  // Shield hex/circle aura
  if (tug.shield > 1) {
    const sRatio = tug.shield / tug.maxShield;
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.16 + sRatio * 0.3})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.rotate(tug.angle);

  // Main rear engine plumes when thrusting
  if (thrustInput) {
    const flameLen = (boosting ? 24 : 13) + Math.sin(now * 0.05) * 4;
    const fCol = boosting ? '#22d3ee' : '#f59e0b';
    for (const ey of [-8, 8]) {
      const fg = ctx.createLinearGradient(-16, ey, -16 - flameLen, ey);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.35, fCol);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-16, ey - 3.5);
      ctx.lineTo(-16 - flameLen, ey);
      ctx.lineTo(-16, ey + 3.5);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Twin manipulator claw arms at bow
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(14, -9);
  ctx.lineTo(23, -11);
  ctx.lineTo(26, -6);
  ctx.moveTo(14, 9);
  ctx.lineTo(23, 11);
  ctx.lineTo(26, 6);
  ctx.stroke();

  // Engine pods
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  ctx.fillRect(-17, -13, 11, 7);
  ctx.strokeRect(-17, -13, 11, 7);
  ctx.fillRect(-17, 6, 11, 7);
  ctx.strokeRect(-17, 6, 11, 7);

  // Main tug chassis
  const hitFlash = tug.invuln > 0 && Math.floor(now / 55) % 2 === 0;
  ctx.fillStyle = hitFlash ? '#fecaca' : '#0f172a';
  ctx.strokeStyle = tug.overheated ? '#ef4444' : '#f59e0b';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(21, -5);
  ctx.lineTo(21, 5);
  ctx.lineTo(8, 13);
  ctx.lineTo(-12, 13);
  ctx.lineTo(-15, 6);
  ctx.lineTo(-15, -6);
  ctx.lineTo(-12, -13);
  ctx.lineTo(8, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Thermal radiator glow on hull proportional to cutter heat
  const heatRatio = clamp(tug.heat / stats.heatCap, 0, 1);
  if (heatRatio > 0.15) {
    ctx.fillStyle = `rgba(249, 115, 22, ${heatRatio * 0.85})`;
    ctx.fillRect(-9, -8, 10, 3);
    ctx.fillRect(-9, 5, 10, 3);
  }

  // Cockpit visor
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.ellipse(7, 0, 6.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.ellipse(9, -1.3, 2.5, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function renderDrone(ctx, dr, now) {
  ctx.save();
  ctx.translate(dr.x, dr.y);
  ctx.rotate(dr.angle);

  const isLooter = dr.role === 'looter';
  const accent = dr.stunTimer > 0 ? '#38bdf8' : isLooter ? '#d946ef' : '#ef4444';

  ctx.fillStyle = dr.flash > 0 ? '#ffffff' : isLooter ? '#3b0764' : '#3b1016';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;

  if (isLooter) {
    // Looter drone with wide grabbing mandibles
    ctx.beginPath();
    ctx.moveTo(15, -9);
    ctx.lineTo(4, -13);
    ctx.lineTo(-12, -8);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-12, 8);
    ctx.lineTo(4, 13);
    ctx.lineTo(15, 9);
    ctx.lineTo(9, 4);
    ctx.lineTo(9, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Combat interceptor drone
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-9, -13);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-9, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Eye sensor
  ctx.fillStyle = dr.stunTimer > 0 ? '#38bdf8' : '#fde047';
  ctx.beginPath();
  ctx.arc(4, 0, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (dr.stunTimer > 0) {
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.5 + 0.4 * Math.sin(now * 0.025)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(dr.x, dr.y, 19, 0, Math.PI * 2);
    ctx.stroke();
  }

  const hpRatio = clamp(dr.hp / dr.maxHp, 0, 1);
  if (hpRatio < 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    ctx.fillRect(dr.x - 16, dr.y - 24, 32, 4);
    ctx.fillStyle = accent;
    ctx.fillRect(dr.x - 16, dr.y - 24, 32 * hpRatio, 4);
  }
}
