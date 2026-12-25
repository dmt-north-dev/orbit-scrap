// ORBIT SCRAP v2.0 — Game Data, Sectors, Salvage Types, Upgrades, Relics & Achievements

export const SALVAGE_TYPES = {
  SCRAP: {
    id: 'SCRAP',
    name: 'Обшивка',
    short: 'ЛОМ',
    color: '#94a3b8',
    glow: '#cbd5e1',
    value: 35,
    cores: 0,
    hp: 34,
    mass: 0.95,
    radius: 13,
    shape: 'girder',
    desc: 'Базовый титановый силовой набор корпуса.'
  },
  ARMOR_PLATE: {
    id: 'ARMOR_PLATE',
    name: 'Бронеплита',
    short: 'БРОНЯ',
    color: '#64748b',
    glow: '#fbbf24',
    value: 65,
    cores: 0,
    hp: 48,
    mass: 1.55,
    radius: 19,
    shape: 'armor',
    desc: 'Закрывает внутренний отсек. Срежь крепления — отлетит и откроет ценный груз. Отличный снаряд для тарана!'
  },
  ALLOY: {
    id: 'ALLOY',
    name: 'Редкий сплав',
    short: 'СПЛАВ',
    color: '#f59e0b',
    glow: '#fde68a',
    value: 105,
    cores: 0,
    hp: 58,
    mass: 1.3,
    radius: 15,
    shape: 'ingot',
    desc: 'Плотный промышленный сплав высокой цены.'
  },
  DATA_CORE: {
    id: 'DATA_CORE',
    name: 'Чёрный ящик',
    short: 'ЯДРО',
    color: '#22d3ee',
    glow: '#a5f3fc',
    value: 155,
    cores: 1,
    hp: 46,
    mass: 0.85,
    radius: 14,
    shape: 'datacore',
    desc: 'Защищённый накопитель. Даёт +1 энергоядро для ключевых апгрейдов.'
  },
  CRYO_CELL: {
    id: 'CRYO_CELL',
    name: 'Крио-ячейка',
    short: 'КРИО',
    color: '#38bdf8',
    glow: '#bae6fd',
    value: 75,
    cores: 0,
    hp: 26,
    mass: 0.75,
    radius: 13,
    shape: 'cryo',
    desc: 'При сборе мгновенно сбрасывает 55% нагрева и ускоряет откат EMP.'
  },
  REACTOR: {
    id: 'REACTOR',
    name: 'Реакторный блок',
    short: 'РЕАКТОР',
    color: '#ef4444',
    glow: '#fca5a5',
    value: 280,
    cores: 2,
    hp: 72,
    mass: 1.55,
    radius: 18,
    shape: 'reactor',
    countdown: 20,
    desc: 'Нестабилен после отрезания: сдай за 20 с для ×2.5 или швырни в дрона!'
  },
  RELIC_POD: {
    id: 'RELIC_POD',
    name: 'Капсула модуля',
    short: 'МОДУЛЬ',
    color: '#a855f7',
    glow: '#e9d5ff',
    value: 195,
    cores: 2,
    hp: 62,
    mass: 1.15,
    radius: 16,
    shape: 'pod',
    desc: 'Ценный контейнер прототипа: высокие кредиты и +2 энергоядра.'
  },
  REPAIR_CELL: {
    id: 'REPAIR_CELL',
    name: 'Ремкомплект',
    short: 'РЕМ',
    color: '#10b981',
    glow: '#6ee7b7',
    value: 50,
    cores: 0,
    hp: 24,
    mass: 0.75,
    radius: 13,
    shape: 'repair',
    desc: 'Восстанавливает +25% прочности корпуса.'
  },
  TURRET_CORE: {
    id: 'TURRET_CORE',
    name: 'Блок турели',
    short: 'ТУРЕЛЬ',
    color: '#fb7185',
    glow: '#fecdd3',
    value: 150,
    cores: 1,
    hp: 40,
    mass: 1.25,
    radius: 15,
    shape: 'turret',
    desc: 'Срезанная охранная турель корабля — дорогой военный трофей (+1 ядро).'
  }
};

export const SECTORS = [
  {
    id: 1,
    code: 'SEC-01',
    name: 'Баржа-04',
    subtitle: 'Транспортная баржа с 1 охранной турелью',
    hullClass: 'barge',
    shipRadius: 126,
    rotSpeed: 0.13,
    quota: 340,
    duration: 100,
    nodeCount: 15,
    armorPlates: 4,
    turrets: 1,
    vents: 1,
    drones: 0,
    looterChance: 0,
    meteors: 0.3,
    anomalies: 0,
    rewardCores: 2,
    valueMult: 1.0,
    accent: '#f59e0b',
    hullColor: '#1a2434',
    planetColor: '#1d4ed8',
    planetRim: '#38bdf8',
    weights: { SCRAP: 44, ALLOY: 24, CRYO_CELL: 12, REPAIR_CELL: 8, DATA_CORE: 12 }
  },
  {
    id: 2,
    code: 'SEC-02',
    name: 'Фрегат Гелиос',
    subtitle: 'Научный фрегат с криоотсеками и дронами',
    hullClass: 'frigate',
    shipRadius: 146,
    rotSpeed: -0.17,
    quota: 820,
    duration: 110,
    nodeCount: 18,
    armorPlates: 5,
    turrets: 2,
    vents: 2,
    drones: 2,
    looterChance: 0.45,
    meteors: 0.48,
    anomalies: 0,
    rewardCores: 3,
    valueMult: 1.38,
    accent: '#22d3ee',
    hullColor: '#152538',
    planetColor: '#0f766e',
    planetRim: '#2dd4bf',
    weights: { SCRAP: 30, ALLOY: 24, DATA_CORE: 16, CRYO_CELL: 12, REPAIR_CELL: 8, REACTOR: 10 }
  },
  {
    id: 3,
    code: 'SEC-03',
    name: 'Дредноут Крот-9',
    subtitle: 'Тяжёлый рудовоз в поясе астероидов',
    hullClass: 'dreadnought',
    shipRadius: 168,
    rotSpeed: 0.2,
    quota: 1620,
    duration: 120,
    nodeCount: 22,
    armorPlates: 6,
    turrets: 3,
    vents: 2,
    drones: 3,
    looterChance: 0.5,
    meteors: 0.72,
    anomalies: 1,
    rewardCores: 4,
    valueMult: 1.8,
    accent: '#f97316',
    hullColor: '#291f18',
    planetColor: '#9a3412',
    planetRim: '#fb923c',
    weights: { SCRAP: 22, ALLOY: 26, DATA_CORE: 18, REACTOR: 14, CRYO_CELL: 8, REPAIR_CELL: 6, RELIC_POD: 6 }
  },
  {
    id: 4,
    code: 'SEC-04',
    name: 'Призрак-М',
    subtitle: 'Аварийный авианосец под огнём эскадрильи',
    hullClass: 'carrier',
    shipRadius: 184,
    rotSpeed: -0.23,
    quota: 3000,
    duration: 125,
    nodeCount: 25,
    armorPlates: 7,
    turrets: 4,
    vents: 3,
    drones: 5,
    looterChance: 0.55,
    meteors: 0.95,
    anomalies: 2,
    rewardCores: 6,
    valueMult: 2.4,
    accent: '#a855f7',
    hullColor: '#221733',
    planetColor: '#581c87',
    planetRim: '#c084fc',
    weights: { SCRAP: 15, ALLOY: 25, DATA_CORE: 18, REACTOR: 18, CRYO_CELL: 8, REPAIR_CELL: 6, RELIC_POD: 10 }
  },
  {
    id: 5,
    code: 'SEC-05',
    name: 'Цитадель Омега',
    subtitle: 'Кольцевой флагман корпорации — максимум риска',
    hullClass: 'citadel',
    shipRadius: 202,
    rotSpeed: 0.26,
    quota: 5400,
    duration: 135,
    nodeCount: 28,
    armorPlates: 8,
    turrets: 5,
    vents: 4,
    drones: 6,
    looterChance: 0.6,
    meteors: 1.2,
    anomalies: 2,
    rewardCores: 9,
    valueMult: 3.15,
    accent: '#ef4444',
    hullColor: '#2d151b',
    planetColor: '#7f1d1d',
    planetRim: '#f87171',
    weights: { SCRAP: 10, ALLOY: 22, DATA_CORE: 20, REACTOR: 22, CRYO_CELL: 8, REPAIR_CELL: 6, RELIC_POD: 12 }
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
    hullClass: 'citadel',
    shipRadius: Math.min(234, base.shipRadius + extra * 5),
    rotSpeed: (extra % 2 === 0 ? 1 : -1) * Math.min(0.42, 0.27 + extra * 0.02),
    quota: Math.round(base.quota * Math.pow(1.52, extra)),
    duration: 140,
    nodeCount: Math.min(38, base.nodeCount + extra * 2),
    armorPlates: Math.min(10, base.armorPlates + Math.floor(extra / 2)),
    turrets: Math.min(8, base.turrets + Math.floor((extra + 1) / 2)),
    vents: Math.min(6, base.vents + Math.floor(extra / 2)),
    drones: Math.min(13, base.drones + extra),
    looterChance: 0.65,
    meteors: Math.min(2.3, base.meteors + extra * 0.18),
    anomalies: Math.min(4, 2 + Math.floor(extra / 2)),
    rewardCores: 9 + extra * 2,
    valueMult: Number((base.valueMult * Math.pow(1.32, extra)).toFixed(2)),
    accent: '#f43f5e',
    hullColor: '#1b1124',
    planetColor: '#4c0519',
    planetRim: '#fb7185',
    weights: { SCRAP: 8, ALLOY: 20, DATA_CORE: 22, REACTOR: 24, CRYO_CELL: 8, REPAIR_CELL: 6, RELIC_POD: 12 }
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
        desc: '+28% к урону резки, по броне и турелям.',
        maxLevel: 10,
        baseCost: 135,
        costScale: 1.58,
        coreFrom: 5,
        coreStep: 1,
        fmt: (lvl) => `${Math.round(58 * Math.pow(1.28, lvl))} МВт`
      },
      {
        id: 'cutter_range',
        name: 'Дальность фокуса',
        desc: '+24 м к длине луча плазмореза.',
        maxLevel: 8,
        baseCost: 155,
        costScale: 1.62,
        coreFrom: 4,
        coreStep: 1,
        fmt: (lvl) => `${225 + lvl * 24} м`
      },
      {
        id: 'cutter_crit',
        name: 'Резонансный срез',
        desc: '+7% шанс крит-среза (×2.2 урона).',
        maxLevel: 8,
        baseCost: 210,
        costScale: 1.68,
        coreFrom: 3,
        coreStep: 1,
        fmt: (lvl) => `${8 + lvl * 7}%`
      }
    ]
  },
  {
    id: 'tractor',
    title: 'Мульти-магнит и Трюм',
    color: '#22d3ee',
    upgrades: [
      {
        id: 'tractor_power',
        name: 'Мульти-захват',
        desc: '+1 слот каждые 2 ур., +20% силы тяги и броска.',
        maxLevel: 10,
        baseCost: 125,
        costScale: 1.54,
        coreFrom: 5,
        coreStep: 1,
        fmt: (lvl) => `${2 + Math.floor(lvl / 2)} слот · ${Math.round(100 * (1 + lvl * 0.2))}%`
      },
      {
        id: 'value_mult',
        name: 'Сканер оценки',
        desc: '+18% кредитов за каждую единицу лома.',
        maxLevel: 10,
        baseCost: 175,
        costScale: 1.63,
        coreFrom: 4,
        coreStep: 1,
        fmt: (lvl) => `×${(1 + lvl * 0.18).toFixed(2)}`
      },
      {
        id: 'bay_radius',
        name: 'Шлюз сброса',
        desc: '+18 м к радиусу приёма и бонусу броска.',
        maxLevel: 6,
        baseCost: 230,
        costScale: 1.72,
        coreFrom: 3,
        coreStep: 2,
        fmt: (lvl) => `${92 + lvl * 18} м`
      }
    ]
  },
  {
    id: 'mobility',
    title: 'Маневр и EMP',
    color: '#38bdf8',
    upgrades: [
      {
        id: 'thrust',
        name: 'Тяга дюз и RCS',
        desc: '+12% к скорости и манёвренности буксира.',
        maxLevel: 8,
        baseCost: 145,
        costScale: 1.58,
        coreFrom: 4,
        coreStep: 1,
        fmt: (lvl) => `${Math.round(270 * (1 + lvl * 0.12))} м/с`
      },
      {
        id: 'cooling',
        name: 'Радиаторы',
        desc: '+22% к охлаждению и +15 ёмкости тепла.',
        maxLevel: 10,
        baseCost: 150,
        costScale: 1.56,
        coreFrom: 5,
        coreStep: 1,
        fmt: (lvl) => `${Math.round(100 + lvl * 15)} ед.`
      },
      {
        id: 'emp_pulse',
        name: 'EMP-конденсатор (Q)',
        desc: '+34 м радиуса EMP, -1 с отката и +0.6 с оглушения.',
        maxLevel: 6,
        baseCost: 210,
        costScale: 1.68,
        coreFrom: 3,
        coreStep: 1,
        fmt: (lvl) => `${230 + lvl * 34} м · ${(14 - lvl).toFixed(0)}с`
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
        baseCost: 140,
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
        baseCost: 220,
        costScale: 1.66,
        coreFrom: 3,
        coreStep: 1,
        fmt: (lvl) => `${45 + lvl * 20} ед.`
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
    desc: 'Луч плазмореза бьёт соседний узел, броню или турель на 48% урона.'
  },
  {
    id: 'cryo_vent',
    name: 'Крио-клапан',
    rarity: 'COMMON',
    color: '#38bdf8',
    desc: 'Отрезание любого узла сбрасывает 15% нагрева.'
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
    desc: '-22% к получаемому урону от метеоритов, турелей и дронов.'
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
    desc: '+1 слот мульти-магнита и авто-притяжение ближайшего лома.'
  },
  {
    id: 'kinetic_slam',
    name: 'Кинетическая катапульта',
    rarity: 'RARE',
    color: '#fb923c',
    desc: 'Грави-бросок (Space) наносит +85% таранного урона и даёт +35% за меткий сброс.'
  },
  {
    id: 'emp_overcharge',
    name: 'Перегрузка EMP',
    rarity: 'EPIC',
    color: '#38bdf8',
    desc: 'EMP-разряд (Q) наносит 65 урона всем дронам/турелям и сбрасывает 85% нагрева.'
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
    desc: '+38% урона по бронеплитам, реакторам, турелям и дронам.'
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
    desc: 'При сдаче реактора охлаждает буксир и даёт +30% щита.'
  }
];

export const ACHIEVEMENTS = [
  { id: 'first_cut', name: 'Первый разрез', desc: 'Отрезать первый узел обшивки.' },
  { id: 'armor_breach', name: 'Вскрытие отсека', desc: 'Сорвать бронеплиту и открыть внутренний отсек.' },
  { id: 'kinetic_kill', name: 'Орбитальный бильярд', desc: 'Уничтожить дрона или турель брошенным обломком.' },
  { id: 'quota_met', name: 'План выполнен', desc: 'Закрыть квоту смены.' },
  { id: 'greed_runner', name: 'Жадный буксир', desc: 'Эвакуироваться с множителем ≥ ×1.6.' },
  { id: 'reactor_hero', name: 'Сапёр орбиты', desc: 'Сдать нестабильный реактор до взрыва.' },
  { id: 'drone_hunter', name: 'Охотник за охраной', desc: 'Уничтожить 5 дронов или бортовых турелей.' },
  { id: 'relic_collector', name: 'Инженер модулей', desc: 'Установить 3 модуля в одном прохождении.' },
  { id: 'sector_3', name: 'Глубокий космос', desc: 'Открыть Сектор 3 — Дредноут Крот-9.' },
  { id: 'sector_5', name: 'Цитадель падёт', desc: 'Открыть Сектор 5 — Цитадель Омега.' },
  { id: 'big_haul', name: 'Золотая смена', desc: 'Заработать 2 500 ₵ за одну смену.' },
  { id: 'master_salvager', name: 'Легенда утилизации', desc: 'Суммарно сдать 100 объектов.' }
];

export function createInitialSave() {
  return {
    version: 2,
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
      turretsCut: 0,
      kineticKills: 0,
      armorBreached: 0,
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
