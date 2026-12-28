import { getDecorById, STARTER_DECOR_IDS } from '../data/decorCatalog';
import type { CafeLayout } from '../types/game';

export interface DecorStats {
  scoreBonusPct: number;
  tipBonusPct: number;
  brewChargePct: number;
  patienceBonusSec: number;
  bonusMoves: number;
}

export const EMPTY_DECOR_STATS: DecorStats = {
  scoreBonusPct: 0,
  tipBonusPct: 0,
  brewChargePct: 0,
  patienceBonusSec: 0,
  bonusMoves: 0,
};

/**
 * Per-item gameplay stats for all 16 items in DECOR_CATALOG.
 * Starter items (cost 0) are baseline (no bonus), while Star-unlocked upgrades
 * grant tangible score, customer tip, brew charge, patience, and move bonuses.
 */
export const DECOR_STATS_BY_ID: Record<string, Partial<DecorStats>> = {
  // Flooring
  'floor-oak': {},
  'floor-bistro': { scoreBonusPct: 4, tipBonusPct: 5 },
  'floor-terracotta': { scoreBonusPct: 7, patienceBonusSec: 2 },
  'floor-terrazzo': { scoreBonusPct: 12, tipBonusPct: 12, bonusMoves: 1 },

  // Espresso Bar
  'bar-pourover': {},
  'bar-brass': { brewChargePct: 15, scoreBonusPct: 4 },
  'bar-italian': { brewChargePct: 25, bonusMoves: 1 },
  'bar-roastery': { brewChargePct: 35, scoreBonusPct: 10, bonusMoves: 2 },

  // Seating & Furniture
  'seat-stools': {},
  'seat-velvet': { patienceBonusSec: 4, tipBonusPct: 10 },
  'seat-wicker': { patienceBonusSec: 6, tipBonusPct: 15, brewChargePct: 8 },
  'seat-midcentury': { patienceBonusSec: 9, tipBonusPct: 20, bonusMoves: 1 },

  // Wall Decor & Lighting
  'wall-chalkboard': {},
  'wall-botanical': { patienceBonusSec: 3, brewChargePct: 8 },
  'wall-vinyl': { tipBonusPct: 15, scoreBonusPct: 6, brewChargePct: 12 },
  'wall-roastery': { scoreBonusPct: 12, tipBonusPct: 20, brewChargePct: 18 },
};

export function getDecorStats(id: string): DecorStats {
  const s = DECOR_STATS_BY_ID[id];
  return {
    scoreBonusPct: s?.scoreBonusPct ?? 0,
    tipBonusPct: s?.tipBonusPct ?? 0,
    brewChargePct: s?.brewChargePct ?? 0,
    patienceBonusSec: s?.patienceBonusSec ?? 0,
    bonusMoves: s?.bonusMoves ?? 0,
  };
}

export function formatDecorStatChips(stats: Partial<DecorStats>): string[] {
  const chips: string[] = [];
  if (stats.scoreBonusPct) chips.push(`+${stats.scoreBonusPct}% Score`);
  if (stats.tipBonusPct) chips.push(`+${stats.tipBonusPct}% Tips`);
  if (stats.brewChargePct) chips.push(`+${stats.brewChargePct}% Brew`);
  if (stats.patienceBonusSec) chips.push(`+${stats.patienceBonusSec}s Patience`);
  if (stats.bonusMoves) {
    chips.push(`+${stats.bonusMoves} Move${stats.bonusMoves === 1 ? '' : 's'}`);
  }
  return chips;
}

// ==================== AUTO-BREW STATION ====================

export interface AutoBrewTier {
  level: number;
  name: string;
  description: string;
  starCost: number;
  intervalMoves: number;
  cupsPoured: number;
  zapsIce: boolean;
}

export const AUTO_BREW_TIERS: AutoBrewTier[] = [
  {
    level: 0,
    name: 'Manual Pour',
    description: 'Upgrade to automatically pour bonus objective cups every few moves.',
    starCost: 0,
    intervalMoves: 0,
    cupsPoured: 0,
    zapsIce: false,
  },
  {
    level: 1,
    name: 'Dripper Assist',
    description: 'Every 5 moves, auto-pours +1 objective cup and +90 pts.',
    starCost: 2,
    intervalMoves: 5,
    cupsPoured: 1,
    zapsIce: false,
  },
  {
    level: 2,
    name: 'Twin Boiler',
    description: 'Every 4 moves, auto-pours +2 objective cups and +180 pts.',
    starCost: 4,
    intervalMoves: 4,
    cupsPoured: 2,
    zapsIce: false,
  },
  {
    level: 3,
    name: 'Master Roastery',
    description: 'Every 3 moves, auto-pours +2 cups and zaps 1 Frosted Ice.',
    starCost: 6,
    intervalMoves: 3,
    cupsPoured: 2,
    zapsIce: true,
  },
];

export const MAX_AUTO_BREW_LEVEL = AUTO_BREW_TIERS.length - 1;

export function getAutoBrewTier(level: number): AutoBrewTier {
  const clamped = Math.max(0, Math.min(MAX_AUTO_BREW_LEVEL, Math.floor(level || 0)));
  return AUTO_BREW_TIERS[clamped]!;
}

export function getAutoBrewTotalCost(level: number): number {
  const clamped = Math.max(0, Math.min(MAX_AUTO_BREW_LEVEL, Math.floor(level || 0)));
  let total = 0;
  for (let i = 1; i <= clamped; i++) {
    total += AUTO_BREW_TIERS[i]!.starCost;
  }
  return total;
}

export function shouldTriggerAutoBrew(
  movesSincePour: number,
  autoBrewLevel: number
): boolean {
  const tier = getAutoBrewTier(autoBrewLevel);
  if (tier.level <= 0 || tier.intervalMoves <= 0) return false;
  return movesSincePour >= tier.intervalMoves;
}

// ==================== BARISTA ABILITIES ====================

export type BaristaAbilityId = 'espresso-surge' | 'golden-tip' | 'free-shuffle';

export interface BaristaAbility {
  id: BaristaAbilityId;
  name: string;
  shortName: string;
  description: string;
  starCost: number;
  chargeCost: number;
}

export const MAX_BREW_CHARGE = 100;

export const BARISTA_ABILITIES: BaristaAbility[] = [
  {
    id: 'espresso-surge',
    name: 'Espresso Surge',
    shortName: 'Surge',
    description: 'Forges a random Line Blaster on the board.',
    starCost: 2,
    chargeCost: 60,
  },
  {
    id: 'golden-tip',
    name: 'Golden Tip',
    shortName: '2× Tip',
    description: 'Doubles your next customer tip & grants +250 score.',
    starCost: 3,
    chargeCost: 75,
  },
  {
    id: 'free-shuffle',
    name: 'Free Shuffle',
    shortName: 'Shuffle',
    description: 'Refreshes the board layout without spending a move.',
    starCost: 2,
    chargeCost: 45,
  },
];

export function getAbilityById(id: string): BaristaAbility | undefined {
  return BARISTA_ABILITIES.find((a) => a.id === id);
}

export function isValidAbilityId(id: string): id is BaristaAbilityId {
  return BARISTA_ABILITIES.some((a) => a.id === id);
}

export function computeBrewChargeGain(
  clearedCount: number,
  comboMultiplier: number,
  brewChargePct = 0
): number {
  if (clearedCount <= 0) return 0;
  const base = clearedCount * 3 + Math.max(0, comboMultiplier - 1) * 4;
  const mult = 1 + Math.max(0, brewChargePct) / 100;
  return Math.max(1, Math.round(base * mult));
}

// ==================== ACTIVE CAFÉ STATS AGGREGATION ====================

/**
 * Combines equipped item stats across all 4 café slots plus a modest collection
 * bonus for each owned non-starter decor upgrade (+1% score, +2% tips per item)
 * and passive +5% Brew Charge per Auto-Brew level.
 */
export function computeActiveCafeStats(
  layout: CafeLayout,
  ownedDecorIds: string[],
  autoBrewLevel = 0,
  petBonus?: Partial<DecorStats>
): DecorStats {
  const equippedIds = [
    layout.flooring,
    layout.espressoBar,
    layout.seating,
    layout.wallDecor,
  ];

  const total: DecorStats = { ...EMPTY_DECOR_STATS };

  for (const id of equippedIds) {
    const s = getDecorStats(id);
    total.scoreBonusPct += s.scoreBonusPct;
    total.tipBonusPct += s.tipBonusPct;
    total.brewChargePct += s.brewChargePct;
    total.patienceBonusSec += s.patienceBonusSec;
    total.bonusMoves += s.bonusMoves;
  }

  const starterSet = new Set(STARTER_DECOR_IDS);
  const uniqueOwnedUpgrades = new Set(
    ownedDecorIds.filter((id) => !starterSet.has(id) && Boolean(getDecorById(id)))
  );
  total.scoreBonusPct += uniqueOwnedUpgrades.size * 1;
  total.tipBonusPct += uniqueOwnedUpgrades.size * 2;

  const clampedAutoBrew = Math.max(0, Math.min(MAX_AUTO_BREW_LEVEL, Math.floor(autoBrewLevel || 0)));
  total.brewChargePct += clampedAutoBrew * 5;

  if (petBonus) {
    total.scoreBonusPct += Math.max(0, petBonus.scoreBonusPct ?? 0);
    total.tipBonusPct += Math.max(0, petBonus.tipBonusPct ?? 0);
    total.brewChargePct += Math.max(0, petBonus.brewChargePct ?? 0);
    total.patienceBonusSec += Math.max(0, petBonus.patienceBonusSec ?? 0);
    total.bonusMoves += Math.max(0, petBonus.bonusMoves ?? 0);
  }

  total.bonusMoves = Math.min(4, total.bonusMoves);

  return total;
}
