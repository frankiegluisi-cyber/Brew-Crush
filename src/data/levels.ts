import type { DrinkType, LevelConfig, ThemeName } from '../types/game';

/**
 * 20 Handcrafted Brew Crush levels across 5 Café Chapters:
 *  - Chapter 1 (1-4): Morning Classics
 *  - Chapter 2 (5-8): Iced Patio
 *  - Chapter 3 (9-12): Autumn Spice
 *  - Chapter 4 (13-16): Artisan Roastery
 *  - Chapter 5 (17-20): Midnight Espresso Bar
 */
export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    tier: 1,
    chapter: 'Morning Classics',
    drinkSet: 'morning',
    name: 'Morning Sunbeams',
    subtitle: 'First Pour of the Day',
    theme: 'sunbeams',
    moves: 18,
    targets: { matcha: 10 },
    iceCoords: [],
    starThresholds: [1800, 3400, 5200],
    tip: 'Match 4 in a row to brew an Espresso Line Blaster, or 5 in a line for a Golden Roast Bean.',
    accentHex: '#E09F3E',
  },
  {
    id: 2,
    tier: 1,
    chapter: 'Morning Classics',
    drinkSet: 'morning',
    name: 'Rainy Café Window',
    subtitle: 'Cozy Twilight Drizzle',
    theme: 'rain',
    moves: 18,
    targets: { caramel: 14 },
    iceCoords: [],
    starThresholds: [2200, 4200, 6400],
    tip: 'Match 5 in an L or T shape to brew a Whipped Cream Bomb that blasts 3×3 twice!',
    accentHex: '#6CA6CD',
  },
  {
    id: 3,
    tier: 1,
    chapter: 'Morning Classics',
    drinkSet: 'morning',
    name: 'Berry Patio',
    subtitle: 'Sunlit Courtyard Refreshers',
    theme: 'petals',
    moves: 20,
    targets: { berry: 12, coldbrew: 12 },
    iceCoords: [],
    starThresholds: [3200, 5600, 8200],
    tip: 'Swap any two Special Drinks together to trigger massive café combo waves.',
    accentHex: '#E05A84',
  },
  {
    id: 4,
    tier: 1,
    chapter: 'Morning Classics',
    drinkSet: 'morning',
    name: 'Autumn Harvest',
    subtitle: 'Cinnamon & Maple Rush',
    theme: 'leaves',
    moves: 20,
    targets: { pumpkin: 18 },
    iceCoords: [],
    starThresholds: [3600, 6200, 9000],
    tip: 'Chain cascades from the bottom of the tray to maximize your score multiplier.',
    accentHex: '#E56717',
  },
  {
    id: 5,
    tier: 2,
    chapter: 'Iced Patio',
    drinkSet: 'iced',
    name: 'Morning Rush',
    subtitle: 'Tier 2 · Frosted Ice Debut',
    theme: 'snow',
    moves: 20,
    targets: { vanilla: 16, ice: 6 },
    iceCoords: [
      [2, 2],
      [2, 5],
      [3, 3],
      [3, 4],
      [5, 2],
      [5, 5],
    ],
    starThresholds: [4000, 6800, 9800],
    tip: 'Frosted Ice Cubes melt when you make a match right next to them—or blast them with specials!',
    accentHex: '#5DA9E9',
  },
  {
    id: 6,
    tier: 2,
    chapter: 'Iced Patio',
    drinkSet: 'iced',
    name: 'Neon Espresso Bar',
    subtitle: 'Tier 2 · After-Hours Roast',
    theme: 'neon',
    moves: 22,
    targets: { coldbrew: 15, berry: 15, ice: 8 },
    iceCoords: [
      [1, 3],
      [1, 4],
      [3, 1],
      [3, 6],
      [4, 1],
      [4, 6],
      [6, 3],
      [6, 4],
    ],
    starThresholds: [5000, 8400, 12000],
    tip: 'Combine a Line Blaster with a Whipped Cream Bomb to sweep 3 rows and 3 columns of ice at once.',
    accentHex: '#D946EF',
  },
  {
    id: 7,
    tier: 2,
    chapter: 'Iced Patio',
    drinkSet: 'iced',
    name: 'Golden Hour Roastery',
    subtitle: 'Master Barista Finale',
    theme: 'sunset',
    moves: 24,
    targets: { caramel: 14, matcha: 14, pumpkin: 14, ice: 10 },
    iceCoords: [
      [1, 1],
      [1, 6],
      [2, 3],
      [2, 4],
      [3, 2],
      [3, 5],
      [4, 2],
      [4, 5],
      [5, 3],
      [5, 4],
    ],
    starThresholds: [6500, 10500, 15000],
    tip: 'Swap a Golden Roast Bean with a Line Blaster to electrify the entire roastery floor!',
    accentHex: '#F59E0B',
  },
  {
    id: 8,
    tier: 2,
    chapter: 'Iced Patio',
    drinkSet: 'iced',
    twist: 'none',
    name: 'Glacier Cold Brew',
    subtitle: 'Iced Patio · Crystal Chill',
    theme: 'snow',
    moves: 22,
    targets: { coldbrew: 18, vanilla: 16, ice: 8 },
    iceCoords: [
      [1, 2],
      [1, 5],
      [2, 2],
      [2, 5],
      [5, 2],
      [5, 5],
      [6, 2],
      [6, 5],
    ],
    starThresholds: [7000, 11400, 16200],
    tip: 'Clear the upper frost columns early so fresh Nitro Cold Brews cascade into combos.',
    accentHex: '#38BDF8',
  },
  {
    id: 9,
    tier: 2,
    chapter: 'Autumn Spice',
    drinkSet: 'seasonal',
    twist: 'none',
    name: 'Cinnamon Courtyard',
    subtitle: 'Autumn Spice · Warm Ceramic Rush',
    theme: 'leaves',
    moves: 22,
    targets: { pumpkin: 18, caramel: 16, ice: 6 },
    iceCoords: [
      [2, 3],
      [2, 4],
      [3, 2],
      [3, 5],
      [4, 3],
      [4, 4],
    ],
    starThresholds: [7500, 12200, 17400],
    tip: 'Keep a Whipped Cream Bomb near the center ring to clear clustered frost in two blasts.',
    accentHex: '#EA580C',
  },
  {
    id: 10,
    tier: 2,
    chapter: 'Autumn Spice',
    drinkSet: 'seasonal',
    twist: 'double-frost',
    name: 'Frosted Maple Lattes',
    subtitle: 'Autumn Spice · Double Frost',
    theme: 'leaves',
    moves: 23,
    targets: { pumpkin: 16, matcha: 16, ice: 8 },
    iceCoords: [
      [1, 3],
      [1, 4],
      [3, 1],
      [3, 3],
      [3, 4],
      [3, 6],
      [5, 3],
      [5, 4],
    ],
    doubleIceCoords: [
      [3, 3],
      [3, 4],
      [1, 3],
      [1, 4],
    ],
    starThresholds: [8200, 13200, 18600],
    tip: 'Double-Frosted tiles take two adjacent hits or blasts to melt completely.',
    accentHex: '#D97706',
  },
  {
    id: 11,
    tier: 2,
    chapter: 'Autumn Spice',
    drinkSet: 'seasonal',
    twist: 'coffee-spill',
    name: 'Spiced Cider Spill',
    subtitle: 'Autumn Spice · Espresso Spill',
    theme: 'rain',
    moves: 23,
    targets: { berry: 18, coldbrew: 16, ice: 6 },
    iceCoords: [
      [1, 2],
      [1, 5],
      [3, 3],
      [3, 4],
      [6, 2],
      [6, 5],
    ],
    coffeeSpillCoords: [
      [2, 1],
      [2, 6],
      [5, 1],
      [5, 6],
    ],
    starThresholds: [8800, 14000, 19800],
    tip: 'Wipe away sticky coffee spills with adjacent matches before they box in your tray.',
    accentHex: '#B45309',
  },
  {
    id: 12,
    tier: 2,
    chapter: 'Autumn Spice',
    drinkSet: 'seasonal',
    twist: 'vip-golden',
    name: 'Harvest VIP Tasting',
    subtitle: 'Autumn Spice · Golden Cup Order',
    theme: 'sunset',
    moves: 24,
    targets: { pumpkin: 16, caramel: 16, berry: 14, ice: 8 },
    iceCoords: [
      [1, 1],
      [1, 6],
      [2, 4],
      [3, 2],
      [4, 5],
      [5, 3],
      [6, 1],
      [6, 6],
    ],
    starThresholds: [9400, 15000, 21200],
    tip: 'VIP Golden Cup guests pay double tips—prioritize their glowing orders!',
    accentHex: '#F59E0B',
  },
  {
    id: 13,
    tier: 2,
    chapter: 'Artisan Roastery',
    drinkSet: 'artisan',
    twist: 'none',
    name: 'Gold-Leaf Pour Over',
    subtitle: 'Artisan Roastery · Reserve Debut',
    theme: 'sunbeams',
    moves: 24,
    targets: { caramel: 18, matcha: 18, ice: 8 },
    iceCoords: [
      [2, 1],
      [2, 3],
      [2, 4],
      [2, 6],
      [5, 1],
      [5, 3],
      [5, 4],
      [5, 6],
    ],
    starThresholds: [10000, 16000, 22400],
    tip: 'Horizontal Line Blasters along rows 2 and 5 can crack four frost blocks in a single move.',
    accentHex: '#EAB308',
  },
  {
    id: 14,
    tier: 2,
    chapter: 'Artisan Roastery',
    drinkSet: 'artisan',
    twist: 'double-frost',
    name: 'Velvet Siphon Vault',
    subtitle: 'Artisan Roastery · Double Frost',
    theme: 'petals',
    moves: 25,
    targets: { berry: 18, coldbrew: 18, vanilla: 14, ice: 10 },
    iceCoords: [
      [1, 2],
      [1, 5],
      [2, 3],
      [2, 4],
      [3, 2],
      [3, 5],
      [4, 3],
      [4, 4],
      [5, 2],
      [5, 5],
    ],
    doubleIceCoords: [
      [2, 3],
      [2, 4],
      [4, 3],
      [4, 4],
    ],
    starThresholds: [10600, 17000, 23800],
    tip: 'Focus combos on the reinforced center frost diamond to open up gravity lanes.',
    accentHex: '#EC4899',
  },
  {
    id: 15,
    tier: 2,
    chapter: 'Artisan Roastery',
    drinkSet: 'artisan',
    twist: 'coffee-spill',
    name: 'Copper Lab Overflow',
    subtitle: 'Artisan Roastery · Espresso Spill',
    theme: 'rain',
    moves: 25,
    targets: { coldbrew: 20, caramel: 18, ice: 8 },
    iceCoords: [
      [1, 3],
      [1, 4],
      [3, 1],
      [3, 6],
      [4, 1],
      [4, 6],
      [6, 3],
      [6, 4],
    ],
    coffeeSpillCoords: [
      [2, 2],
      [2, 5],
      [3, 3],
      [4, 4],
      [5, 2],
      [5, 5],
    ],
    starThresholds: [11200, 17800, 25000],
    tip: 'Use Auto-Brew assists and Whipped Cream Bombs to clear both spills and perimeter frost.',
    accentHex: '#F97316',
  },
  {
    id: 16,
    tier: 2,
    chapter: 'Artisan Roastery',
    drinkSet: 'artisan',
    twist: 'vip-golden',
    name: 'Roastery Critic Gala',
    subtitle: 'Artisan Roastery · Golden Cup Order',
    theme: 'sunset',
    moves: 26,
    targets: { matcha: 18, berry: 18, pumpkin: 16, ice: 10 },
    iceCoords: [
      [0, 3],
      [0, 4],
      [2, 2],
      [2, 5],
      [3, 3],
      [3, 4],
      [5, 2],
      [5, 5],
      [7, 3],
      [7, 4],
    ],
    starThresholds: [11800, 18800, 26400],
    tip: 'Serve VIP Golden Cup orders quickly for extra moves and massive tip multipliers.',
    accentHex: '#F59E0B',
  },
  {
    id: 17,
    tier: 2,
    chapter: 'Midnight Espresso Bar',
    drinkSet: 'midnight',
    twist: 'none',
    name: 'After-Hours Neon',
    subtitle: 'Midnight Espresso Bar · Late Shift',
    theme: 'neon',
    moves: 26,
    targets: { coldbrew: 20, matcha: 18, ice: 10 },
    iceCoords: [
      [1, 1],
      [1, 6],
      [2, 2],
      [2, 5],
      [3, 3],
      [4, 4],
      [5, 2],
      [5, 5],
      [6, 1],
      [6, 6],
    ],
    starThresholds: [12400, 19600, 27600],
    tip: 'Diagonal frost lanes reward Whipped Cream Bombs placed near the X-axis center.',
    accentHex: '#C084FC',
  },
  {
    id: 18,
    tier: 2,
    chapter: 'Midnight Espresso Bar',
    drinkSet: 'midnight',
    twist: 'double-frost',
    name: 'Obsidian Ice Vault',
    subtitle: 'Midnight Espresso Bar · Double Frost',
    theme: 'snow',
    moves: 26,
    targets: { vanilla: 20, berry: 18, caramel: 16, ice: 12 },
    iceCoords: [
      [1, 2],
      [1, 5],
      [2, 1],
      [2, 3],
      [2, 4],
      [2, 6],
      [5, 1],
      [5, 3],
      [5, 4],
      [5, 6],
      [6, 2],
      [6, 5],
    ],
    doubleIceCoords: [
      [2, 3],
      [2, 4],
      [5, 3],
      [5, 4],
      [1, 2],
      [6, 5],
    ],
    starThresholds: [13000, 20600, 29000],
    tip: 'Pair a Golden Roast Bean with any special to shatter Double-Frosted rows in one wave.',
    accentHex: '#818CF8',
  },
  {
    id: 19,
    tier: 2,
    chapter: 'Midnight Espresso Bar',
    drinkSet: 'midnight',
    twist: 'coffee-spill',
    name: 'Velvet Midnight Spill',
    subtitle: 'Midnight Espresso Bar · Espresso Spill',
    theme: 'neon',
    moves: 27,
    targets: { coldbrew: 22, pumpkin: 18, vanilla: 16, ice: 10 },
    iceCoords: [
      [1, 3],
      [1, 4],
      [2, 2],
      [2, 5],
      [3, 1],
      [3, 6],
      [4, 1],
      [4, 6],
      [5, 3],
      [5, 4],
    ],
    coffeeSpillCoords: [
      [2, 3],
      [2, 4],
      [3, 2],
      [3, 5],
      [4, 3],
      [4, 4],
    ],
    starThresholds: [13600, 21600, 30400],
    tip: 'Crack the inner spill pocket first so new drinks can drop into the lower ice ring.',
    accentHex: '#A855F7',
  },
  {
    id: 20,
    tier: 2,
    chapter: 'Midnight Espresso Bar',
    drinkSet: 'midnight',
    twist: 'vip-golden',
    name: 'Grand Midnight Encore',
    subtitle: 'Boss Finale · Master Roaster',
    theme: 'sunset',
    moves: 28,
    targets: { caramel: 18, matcha: 18, coldbrew: 18, berry: 16, ice: 12 },
    iceCoords: [
      [1, 1],
      [1, 3],
      [1, 4],
      [1, 6],
      [3, 2],
      [3, 5],
      [4, 2],
      [4, 5],
      [6, 1],
      [6, 3],
      [6, 4],
      [6, 6],
    ],
    doubleIceCoords: [
      [1, 3],
      [1, 4],
      [6, 3],
      [6, 4],
    ],
    starThresholds: [14500, 22800, 32000],
    tip: 'Combine your Café Decor, Pet Companion, and VIP Golden Cups to conquer the grand finale!',
    accentHex: '#FBBF24',
  },
];

export const DAILY_RUSH_LEVEL_ID = 99;

const DAILY_DRINK_POOL: DrinkType[] = [
  'matcha',
  'caramel',
  'berry',
  'coldbrew',
  'pumpkin',
  'vanilla',
];

const DAILY_SET_POOL = ['morning', 'iced', 'seasonal', 'artisan', 'midnight'] as const;

const DAILY_THEME_POOL: Array<Exclude<ThemeName, 'lobby'>> = [
  'sunbeams',
  'rain',
  'petals',
  'leaves',
  'snow',
  'neon',
  'sunset',
];

const DAILY_TWIST_POOL: Array<NonNullable<LevelConfig['twist']>> = [
  'none',
  'double-frost',
  'coffee-spill',
  'vip-golden',
];

const DAILY_ICE_PRESETS: Array<Array<[number, number]>> = [
  [
    [2, 2],
    [2, 5],
    [3, 3],
    [3, 4],
    [5, 2],
    [5, 5],
  ],
  [
    [1, 3],
    [1, 4],
    [3, 1],
    [3, 6],
    [4, 1],
    [4, 6],
    [6, 3],
    [6, 4],
  ],
  [
    [1, 2],
    [1, 5],
    [2, 3],
    [2, 4],
    [5, 3],
    [5, 4],
    [6, 2],
    [6, 5],
  ],
  [
    [1, 1],
    [1, 6],
    [2, 3],
    [2, 4],
    [3, 2],
    [3, 5],
    [4, 2],
    [4, 5],
    [5, 3],
    [5, 4],
  ],
];

const DAILY_SPILL_CANDIDATES: Array<[number, number]> = [
  [0, 2],
  [0, 5],
  [2, 0],
  [2, 7],
  [4, 0],
  [4, 7],
  [7, 2],
  [7, 5],
];

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyRushLevel(dateKey: string): LevelConfig {
  const normalizedKey = dateKey.trim() || '2026-01-01';
  const rng = createSeededRng(hashDateKey(normalizedKey));

  const drinkSet = DAILY_SET_POOL[Math.floor(rng() * DAILY_SET_POOL.length)]!;
  const theme = DAILY_THEME_POOL[Math.floor(rng() * DAILY_THEME_POOL.length)]!;
  const twist = DAILY_TWIST_POOL[Math.floor(rng() * DAILY_TWIST_POOL.length)]!;
  const moves = 22 + Math.floor(rng() * 5); // 22..26

  const pool = [...DAILY_DRINK_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }

  const drinkCount = rng() > 0.45 ? 3 : 2;
  const iceCoords = DAILY_ICE_PRESETS[Math.floor(rng() * DAILY_ICE_PRESETS.length)]!.map(
    ([r, c]) => [r, c] as [number, number]
  );

  const targets: LevelConfig['targets'] = {
    ice: iceCoords.length,
  };
  for (let i = 0; i < drinkCount; i++) {
    const drink = pool[i]!;
    targets[drink] = 14 + Math.floor(rng() * 5); // 14..18
  }

  const doubleIceCoords =
    twist === 'double-frost' ? iceCoords.slice(0, Math.min(4, iceCoords.length)) : undefined;

  let coffeeSpillCoords: Array<[number, number]> | undefined;
  if (twist === 'coffee-spill') {
    const iceSet = new Set(iceCoords.map(([r, c]) => `${r},${c}`));
    coffeeSpillCoords = DAILY_SPILL_CANDIDATES.filter(([r, c]) => !iceSet.has(`${r},${c}`)).slice(
      0,
      4
    );
  }

  return {
    id: DAILY_RUSH_LEVEL_ID,
    tier: 2,
    chapter: 'Daily Rush',
    drinkSet,
    twist,
    isDailyRush: true,
    name: 'Daily Rush Shift',
    subtitle: `Daily Challenge · ${normalizedKey}`,
    theme,
    moves,
    targets,
    iceCoords,
    ...(doubleIceCoords ? { doubleIceCoords } : {}),
    ...(coffeeSpillCoords ? { coffeeSpillCoords } : {}),
    starThresholds: [9500, 15000, 21500],
    tip: 'Daily Rush rotates every day after Level 20—chain specials and pet perks for a top score!',
    accentHex: '#F59E0B',
  };
}

export function getLevelById(id: number): LevelConfig {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
