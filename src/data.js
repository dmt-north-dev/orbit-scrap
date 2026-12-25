// ORBIT SCRAP — Game Data, Sectors, Salvage Types, Upgrades, Relics & Achievements

export const SALVAGE_TYPES = {
  SCRAP: {
    id: 'SCRAP',
    name: 'Обшивка',
    short: 'ЛОМ',
    color: '#94a3b8',
    glow: '#cbd5e1',
    value: 35,
    cores: 0,
    hp: 36,
    mass: 1.0,
    radius: 13,
    shape: 'hex',
    desc: 'Базовый титановый лом.'
  },
  ALLOY: {
    id: 'ALLOY',
    name: 'Редкий сплав',
    short: 'СПЛАВ',
    color: '#f59e0b',
    glow: '#fde68a',
    value: 95,
    cores: 0,
    hp: 62,
    mass: 1.35,
    radius: 15,
    shape: 'oct',
    desc: 'Плотный промышленный сплав высокой цены.'
  },
  DATA_CORE: {
    id: 'DATA_CORE',
    name: 'Чёрный ящик',
    short: 'ЯДРО',
    color: '#22d3ee',
    glow: '#a5f3fc',
    value: 140,
    cores: 1,
    hp: 50,
    mass: 0.9,
    radius: 14,
    shape: 'diamond',
    desc: 'Даёт +1 энергоядро для ключевых апгрейдов.'
  },
  CRYO_CELL: {
    id: 'CRYO_CELL',
    name: 'Крио-ячейка',
    short: 'КРИО',
    color: '#38bdf8',
    glow: '#bae6fd',
    value: 70,
    cores: 0,
    hp: 28,
    mass: 0.8,
    radius: 12,
    shape: 'capsule',
    desc: 'При сборе мгновенно сбрасывает 50% нагрева.'
  },
  REACTOR: {
    id: 'REACTOR',
    name: 'Реакторный блок',
    short: 'РЕАКТОР',
    color: '#ef4444',
    glow: '#fca5a5',
    value: 260,
    cores: 2,
    hp: 78,
    mass: 1.65,
    radius: 18,
    shape: 'reactor',
    countdown: 18,
    desc: 'Нестабилен после отрезания: сдай за 18 с для ×2.5.'
  },
  RELIC_POD: {
    id: 'RELIC_POD',
    name: 'Капсула модуля',
    short: 'МОДУЛЬ',
    color: '#a855f7',
    glow: '#e9d5ff',
    value: 180,
    cores: 2,
    hp: 65,
    mass: 1.2,
    radius: 16,
    shape: 'pod',
    desc: 'Повышает шанс выбора редкого модуля.'
  },
  REPAIR_CELL: {
    id: 'REPAIR_CELL',
    name: 'Ремкомплект',
    short: 'РЕМ',
    color: '#10b981',
    glow: '#6ee7b7',
    value: 45,
    cores: 0,
    hp: 24,
    mass: 0.75,
    radius: 12,
    shape: 'cross',
    desc: 'Восстанавливает +22% прочности корпуса.'
  }
};

export const SECTORS = [
  {
    id: 1,
    code: 'SEC-01',
    name: 'Баржа-04',
    subtitle: 'Внешнее кольцо утилизации',
    shipRadius: 118,
    rotSpeed: 0.14,
    quota: 320,
    duration: 95,
    nodeCount: 14,
    drones: 0,
    meteors: 0.25,
    anomalies: 0,
    rewardCores: 2,
    valueMult: 1.0,
    accent: '#f59e0b',
    hullColor: '#1e293b',
    weights: { SCRAP: 52, ALLOY: 24, CRYO_CELL: 12, REPAIR_CELL: 8, DATA_CORE: 4 }
  },
  {
    id: 2,
    code: 'SEC-02',
    name: 'Фрегат Гелиос',
    subtitle: 'Научный сектор с криоконтейнерами',
    shipRadius: 138,
    rotSpeed: -0.19,
    quota: 780,
    duration: 105,
    nodeCount: 18,
    drones: 2,
    meteors: 0.45,
    anomalies: 0,
    rewardCores: 3,
    valueMult: 1.35,
    accent: '#22d3ee',
    hullColor: '#172538',
    weights: { SCRAP: 36, ALLOY: 24, DATA_CORE: 14, CRYO_CELL: 12, REPAIR_CELL: 8, REACTOR: 6 }
  },
  {
    id: 3,
    code: 'SEC-03',
    name: 'Дредноут Крот-9',
    subtitle: 'Тяжёлый рудовоз в поясе астероидов',
    shipRadius: 158,
    rotSpeed: 0.22,
    quota: 1550,
    duration: 115,
    nodeCount: 22,
    drones: 3,
    meteors: 0.72,
    anomalies: 1,
    rewardCores: 4,
    valueMult: 1.75,
    accent: '#f97316',
    hullColor: '#29201a',
    weights: { SCRAP: 26, ALLOY: 28, DATA_CORE: 16, REACTOR: 12, CRYO_CELL: 8, REPAIR_CELL: 6, RELIC_POD: 4 }
  },
  {
    id: 4,
    code: 'SEC-04',
    name: 'Призрак-М',
    subtitle: 'Аварийный авианосец под огнём дронов',
    shipRadius: 175,
    rotSpeed: -0.26,
    quota: 2900,
    duration: 120,
    nodeCount: 26,
    drones: 5,
    meteors: 0.95,
    anomalies: 2,
    rewardCores: 6,
    valueMult: 2.35,
    accent: '#a855f7',
    hullColor: '#231932',
    weights: { SCRAP: 18, ALLOY: 26, DATA_CORE: 18, REACTOR: 16, CRYO_CELL: 8, REPAIR_CELL: 6, RELIC_POD: 8 }
  },
  {
    id: 5,
    code: 'SEC-05',
    name: 'Цитадель Омега',
    subtitle: 'Флагман корпорации — максимальный риск',
    shipRadius: 194,
    rotSpeed: 0.30,
    quota: 5200,
    duration: 130,
    nodeCount: 30,
    drones: 7,
    meteors: 1.25,
    anomalies: 2,
    rewardCores: 9,
    valueMult: 3.1,
    accent: '#ef4444',
    hullColor: '#2e161b',
    weights: { SCRAP: 12, ALLOY: 24, DATA_CORE: 20, REACTOR: 20, CRYO_CELL: 8, REPAIR_CELL: 6, RELIC_POD: 10 }
  }
];

export function getSectorConfig(sectorNumber) {
  if (sectorNumber <= SECTORS.length) {
    return SECTORS[sectorNumber - 1];
  }
  const extra = sectorNumber - SECTORS.length;
  const base = SECTORS[SECTORS.length - 1];
  return {
    id: sectorNumber,
    code: `ABYSS-${String(extra).padStart(2, '0')}`,
    name: `Разлом Омега-${extra}`,
    subtitle: 'Бесконечный сектор повышенной опасности',
    shipRadius: Math.min(228, base.shipRadius + extra * 5),
    rotSpeed: (extra % 2 === 0 ? 1 : -1) * Math.min(0.46, 0.31 + extra * 0.02),
    quota: Math.round(base.quota * Math.pow(1.52, extra)),
    duration: 135,
    nodeCount: Math.min(40, base.nodeCount + extra * 2),
    drones: Math.min(14, base.drones + extra),
    meteors: Math.min(2.4, base.meteors + extra * 0.18),
    anomalies: Math.min(4, 2 + Math.floor(extra / 2)),
    rewardCores: 9 + extra * 2,
    valueMult: Number((base.valueMult * Math.pow(1.32, extra)).toFixed(2)),
    accent: '#f43f5e',
    hullColor: '#1b1124',
    weights: { SCRAP: 8, ALLOY: 22, DATA_CORE: 22, REACTOR: 22, CRYO_CELL: 8, REPAIR_CELL: 6, RELIC_POD: 12 }
  };
}

export const UPGRADE_BRANCHES = [
  {
    id: 'cutter',
    title: 'Плазморез',
    color: '#f59e0b',
    upgrades: [
      {
        id: 'cutter_dmg',
        name: 'Мощность луча',
        desc: '+28% к урону резки и по дронам.',
        maxLevel: 10,
        baseCost: 140,
        costScale: 1.58,
        coreFrom: 5,
        coreStep: 1,
        fmt: (lvl) => `${Math.round(52 * Math.pow(1.28, lvl))} МВт`
      },
      {
        id: 'cutter_range',
        name: 'Дальность фокуса',
        desc: '+24 px к длине луча плазмореза.',
        maxLevel: 8,
        baseCost: 160,
        costScale: 1.62,
        coreFrom: 4,
        coreStep: 1,
        fmt: (lvl) => `${210 + lvl * 24} м`
      },
      {
        id: 'cutter_crit',
        name: 'Резонансный срез',
        desc: '+7% шанс крит-среза (×2.2 урона).',
        maxLevel: 8,
        baseCost: 220,
        costScale: 1.68,
        coreFrom: 3,
        coreStep: 1,
        fmt: (lvl) => `${6 + lvl * 7}%`
      }
    ]
  },
  {
    id: 'tractor',
    title: 'Магнит и Трюм',
    color: '#22d3ee',
    upgrades: [
      {
        id: 'tractor_power',
        name: 'Сила захвата',
        desc: '+22% тяги и радиуса автозахвата.',
        maxLevel: 10,
        baseCost: 130,
        costScale: 1.55,
        coreFrom: 5,
        coreStep: 1,
        fmt: (lvl) => `${Math.round(100 * (1 + lvl * 0.22))}%`
      },
      {
        id: 'value_mult',
        name: 'Сканер оценки',
        desc: '+18% кредитов за каждую единицу лома.',
        maxLevel: 10,
        baseCost: 180,
        costScale: 1.64,
        coreFrom: 4,
        coreStep: 1,
        fmt: (lvl) => `×${(1 + lvl * 0.18).toFixed(2)}`
      },
      {
        id: 'bay_radius',
        name: 'Шлюз сброса',
        desc: '+18 px к радиусу приёма и бонусу комбо.',
        maxLevel: 6,
        baseCost: 240,
        costScale: 1.72,
        coreFrom: 3,
        coreStep: 2,
        fmt: (lvl) => `${86 + lvl * 18} м`
      }
    ]
  },
  {
    id: 'mobility',
    title: 'Маневр и Охлаждение',
    color: '#38bdf8',
    upgrades: [
      {
        id: 'thrust',
        name: 'Тяга дюз',
        desc: '+12% к скорости и ускорению буксира.',
        maxLevel: 8,
        baseCost: 150,
        costScale: 1.58,
        coreFrom: 4,
        coreStep: 1,
        fmt: (lvl) => `${Math.round(255 * (1 + lvl * 0.12))} м/с`
      },
      {
        id: 'cooling',
        name: 'Радиаторы',
        desc: '+22% к охлаждению и +15 ёмкости тепла.',
        maxLevel: 10,
        baseCost: 155,
        costScale: 1.56,
        coreFrom: 5,
        coreStep: 1,
        fmt: (lvl) => `${Math.round(100 + lvl * 15)} ед.`
      }
    ]
  },
  {
    id: 'defense',
    title: 'Корпус и Щит',
    color: '#10b981',
    upgrades: [
      {
        id: 'hull',
        name: 'Композитный корпус',
        desc: '+28 макс. прочности корпуса.',
        maxLevel: 10,
        baseCost: 145,
        costScale: 1.56,
        coreFrom: 5,
        coreStep: 1,
        fmt: (lvl) => `${100 + lvl * 28} ед.`
      },
      {
        id: 'shield',
        name: 'Дефлектор',
        desc: '+20 макс. щита и +18% скорость заряда.',
        maxLevel: 8,
        baseCost: 230,
        costScale: 1.66,
        coreFrom: 3,
        coreStep: 1,
        fmt: (lvl) => `${40 + lvl * 20} ед.`
      }
    ]
  }
];

export const ALL_UPGRADES = UPGRADE_BRANCHES.flatMap((b) => b.upgrades);

export function getUpgradeCost(upgradeId, currentLevel) {
  const up = ALL_UPGRADES.find((u) => u.id === upgradeId);
  if (!up || currentLevel >= up.maxLevel) return null;
  const credits = Math.round(up.baseCost * Math.pow(up.costScale, currentLevel) / 5) * 5;
  const cores = currentLevel + 1 >= up.coreFrom ? Math.max(1, Math.floor((currentLevel + 1 - up.coreFrom) / up.coreStep) + 1) : 0;
  return { credits, cores };
}

export const RELICS = [
  {
    id: 'chain_arc',
    name: 'Цепная дуга',
    rarity: 'RARE',
    color: '#22d3ee',
    desc: 'Луч плазмореза бьёт соседний узел или дрон на 45% урона.'
  },
  {
    id: 'cryo_vent',
    name: 'Крио-клапан',
    rarity: 'COMMON',
    color: '#38bdf8',
    desc: 'Отрезание любого узла сбрасывает 14% нагрева.'
  },
  {
    id: 'gold_magnet',
    name: 'Золотой магнит',
    rarity: 'COMMON',
    color: '#f59e0b',
    desc: '+25% к стоимости всего сдаваемого лома.'
  },
  {
    id: 'overclock',
    name: 'Форсажный конденсатор',
    rarity: 'RARE',
    color: '#f97316',
    desc: 'Нагрев выше 60% даёт +55% к урону плазмореза.'
  },
  {
    id: 'reactive_armor',
    name: 'Реактивная броня',
    rarity: 'COMMON',
    color: '#10b981',
    desc: '-22% к получаемому урону от метеоритов и дронов.'
  },
  {
    id: 'black_market',
    name: 'Чёрный транспондер',
    rarity: 'EPIC',
    color: '#a855f7',
    desc: '+1 энергоядро за каждые 8 сданных объектов в смене.'
  },
  {
    id: 'gravity_sling',
    name: 'Грави-петля',
    rarity: 'COMMON',
    color: '#06b6d4',
    desc: 'Отрезанный лом сам мягко притягивается к буксиру.'
  },
  {
    id: 'nano_welder',
    name: 'Нано-сварщик',
    rarity: 'RARE',
    color: '#34d399',
    desc: 'Восстанавливает 3 HP за каждый сданный объект.'
  },
  {
    id: 'quantum_lance',
    name: 'Квантовый бур',
    rarity: 'EPIC',
    color: '#fb7185',
    desc: '+35% урона по реакторам, капсулам и дронам.'
  },
  {
    id: 'greed_protocol',
    name: 'Протокол жадности',
    rarity: 'RARE',
    color: '#eab308',
    desc: 'В Фазе Жадности множитель награды растёт на +50% быстрее.'
  },
  {
    id: 'echo_scanner',
    name: 'Эхо-сканер',
    rarity: 'COMMON',
    color: '#818cf8',
    desc: 'Каждая 4-я сдача даёт +60% бонус серии.'
  },
  {
    id: 'thermo_yield',
    name: 'Термо-генератор',
    rarity: 'RARE',
    color: '#f97316',
    desc: 'При сдаче реактора охлаждает буксир и даёт +25% щита.'
  }
];

export const ACHIEVEMENTS = [
  { id: 'first_cut', name: 'Первый разрез', desc: 'Отрезать первый узел обшивки.' },
  { id: 'quota_met', name: 'План выполнен', desc: 'Закрыть квоту смены.' },
  { id: 'greed_runner', name: 'Жадный буксир', desc: 'Эвакуироваться с множителем ≥ ×1.6.' },
  { id: 'reactor_hero', name: 'Сапёр орбиты', desc: 'Сдать нестабильный реактор до взрыва.' },
  { id: 'drone_hunter', name: 'Охотник на дронов', desc: 'Разрезать 5 пиратских дронов.' },
  { id: 'relic_collector', name: 'Инженер модулей', desc: 'Установить 3 модуля в одном прохождении.' },
  { id: 'sector_3', name: 'Глубокий космос', desc: 'Открыть Сектор 3 — Дредноут Крот-9.' },
  { id: 'sector_5', name: 'Цитадель падет', desc: 'Открыть Сектор 5 — Цитадель Омега.' },
  { id: 'big_haul', name: 'Золотая смена', desc: 'Заработать 2 500 ₵ за одну смену.' },
  { id: 'master_salvager', name: 'Легенда утилизации', desc: 'Суммарно сдать 100 объектов.' }
];

export function createInitialSave() {
  return {
    version: 1,
    credits: 0,
    cores: 0,
    unlockedSector: 1,
    selectedSector: 1,
    upgrades: {},
    relics: {},
    achievements: {},
    stats: {
      totalDelivered: 0,
      totalCredits: 0,
      dronesKilled: 0,
      reactorsSaved: 0,
      shiftsCompleted: 0,
      playtimeSeconds: 0,
      bestShiftCredits: 0
    },
    settings: {
      muted: false,
      autoTractor: true
    }
  };
}
