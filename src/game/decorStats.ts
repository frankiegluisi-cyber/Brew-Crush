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
  if (stats.scoreBonusPct) chips.push('Higher Score');
  if (stats.tipBonusPct) chips.push('Bigger Tips');
  if (stats.brewChargePct) chips.push('Faster Pot');
  if (stats.patienceBonusSec) chips.push('Longer Patience');
  if (stats.bonusMoves) {
    chips.push(`+${stats.bonusMoves} Move${stats.bonusMoves === 1 ? '' : 's'}`);
  }
  return chips;
}

export type PerkStrength = 'Small' | 'Big' | 'Huge';

export interface DecorStatDetail {
  key: keyof DecorStats;
  label: string;
  strength: PerkStrength | null;
  pips: 1 | 2 | 3;
}

export interface UpgradeComparison {
  gains: string[];
  swapsOut: string[];
  summary: string;
  isUpgrade: boolean;
}

function classifyStrength(
  value: number,
  bigAt: number,
  hugeAt: number
): { strength: PerkStrength; pips: 1 | 2 | 3 } {
  if (value >= hugeAt) return { strength: 'Huge', pips: 3 };
  if (value >= bigAt) return { strength: 'Big', pips: 2 };
  return { strength: 'Small', pips: 1 };
}

/**
 * Plain-English perk breakdown with cozy tier strength labels (zero `%` signs).
 */
export function formatDecorStatDetails(stats: Partial<DecorStats>): DecorStatDetail[] {
  const details: DecorStatDetail[] = [];

  if ((stats.scoreBonusPct ?? 0) > 0) {
    const tier = classifyStrength(stats.scoreBonusPct ?? 0, 7, 15);
    details.push({ key: 'scoreBonusPct', label: 'Higher Score', ...tier });
  }
  if ((stats.tipBonusPct ?? 0) > 0) {
    const tier = classifyStrength(stats.tipBonusPct ?? 0, 12, 24);
    details.push({ key: 'tipBonusPct', label: 'Bigger Tips', ...tier });
  }
  if ((stats.brewChargePct ?? 0) > 0) {
    const tier = classifyStrength(stats.brewChargePct ?? 0, 15, 28);
    details.push({ key: 'brewChargePct', label: 'Faster Pot', ...tier });
  }
  if ((stats.patienceBonusSec ?? 0) > 0) {
    const tier = classifyStrength(stats.patienceBonusSec ?? 0, 4, 8);
    details.push({ key: 'patienceBonusSec', label: 'Longer Patience', ...tier });
  }
  if ((stats.bonusMoves ?? 0) > 0) {
    const moves = stats.bonusMoves ?? 0;
    details.push({
      key: 'bonusMoves',
      label: `+${moves} Move${moves === 1 ? '' : 's'}`,
      strength: null,
      pips: moves >= 3 ? 3 : moves >= 2 ? 2 : 1,
    });
  }

  return details;
}

/**
 * Plain-English comparison between a shop item and what is currently equipped in that slot.
 * Zero `%` signs or technical formulas — tells players exactly what they gain or swap out.
 */
export function formatUpgradeComparison(
  candidate: Partial<DecorStats>,
  equipped: Partial<DecorStats>
): UpgradeComparison {
  const gains: string[] = [];
  const swapsOut: string[] = [];

  const checkNumeric = (
    cVal: number,
    eVal: number,
    gainLabel: string,
    lossLabel: string
  ) => {
    if (cVal > eVal) gains.push(gainLabel);
    else if (cVal < eVal) swapsOut.push(lossLabel);
  };

  checkNumeric(
    candidate.scoreBonusPct ?? 0,
    equipped.scoreBonusPct ?? 0,
    (equipped.scoreBonusPct ?? 0) > 0 ? 'Even Higher Score' : 'Higher Score',
    'Higher Score'
  );
  checkNumeric(
    candidate.tipBonusPct ?? 0,
    equipped.tipBonusPct ?? 0,
    (equipped.tipBonusPct ?? 0) > 0 ? 'Even Bigger Tips' : 'Bigger Tips',
    'Bigger Tips'
  );
  checkNumeric(
    candidate.brewChargePct ?? 0,
    equipped.brewChargePct ?? 0,
    (equipped.brewChargePct ?? 0) > 0 ? 'Even Faster Pot' : 'Faster Pot',
    'Faster Pot'
  );
  checkNumeric(
    candidate.patienceBonusSec ?? 0,
    equipped.patienceBonusSec ?? 0,
    (equipped.patienceBonusSec ?? 0) > 0 ? 'Even Longer Patience' : 'Longer Patience',
    'Longer Patience'
  );

  const moveDiff = (candidate.bonusMoves ?? 0) - (equipped.bonusMoves ?? 0);
  if (moveDiff > 0) {
    gains.push(`+${moveDiff} Move${moveDiff === 1 ? '' : 's'}`);
  } else if (moveDiff < 0) {
    const lost = Math.abs(moveDiff);
    swapsOut.push(`+${lost} Move${lost === 1 ? '' : 's'}`);
  }

  let summary = 'Same perks as equipped';
  if (gains.length > 0 && swapsOut.length === 0) {
    summary = `Upgrade: ${gains.join(' · ')}`;
  } else if (gains.length > 0 && swapsOut.length > 0) {
    summary = `Adds ${gains.join(' · ')} · Swaps out ${swapsOut.join(', ')}`;
  } else if (swapsOut.length > 0) {
    summary = `Swaps out ${swapsOut.join(' · ')}`;
  }

  return {
    gains,
    swapsOut,
    summary,
    isUpgrade: gains.length > 0 && swapsOut.length === 0,
  };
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
    description: 'Upgrade to auto-pour bonus goal cups while you match.',
    starCost: 0,
    intervalMoves: 0,
    cupsPoured: 0,
    zapsIce: false,
  },
  {
    level: 1,
    name: 'Dripper Assist',
    description: 'Auto-pours 1 goal cup every 5 moves.',
    starCost: 2,
    intervalMoves: 5,
    cupsPoured: 1,
    zapsIce: false,
  },
  {
    level: 2,
    name: 'Twin Boiler',
    description: 'Auto-pours 2 goal cups every 4 moves.',
    starCost: 4,
    intervalMoves: 4,
    cupsPoured: 2,
    zapsIce: false,
  },
  {
    level: 3,
    name: 'Master Roastery',
    description: 'Auto-pours 2 goal cups & melts 1 Ice every 3 moves.',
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
    description: 'Turns a random cup on your tray into a Line Blaster.',
    starCost: 2,
    chargeCost: 60,
  },
  {
    id: 'golden-tip',
    name: 'Golden Tip',
    shortName: '2× Tip',
    description: 'Doubles your next guest tip & adds bonus score.',
    starCost: 3,
    chargeCost: 75,
  },
  {
    id: 'free-shuffle',
    name: 'Free Shuffle',
    shortName: 'Shuffle',
    description: 'Refreshes your tray with no move lost.',
    starCost: 2,
    chargeCost: 45,
  },
];

export function formatAbilityChargePace(chargeCost: number): string {
  if (chargeCost <= 50) return 'Quick Pot';
  if (chargeCost <= 65) return 'Medium Pot';
  return 'Full Pot';
}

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
