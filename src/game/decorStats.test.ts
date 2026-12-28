import test from 'node:test';
import assert from 'node:assert/strict';
import { DECOR_CATALOG, DEFAULT_CAFE_LAYOUT, STARTER_DECOR_IDS } from '../data/decorCatalog';
import {
  DRINK_TYPES,
  DRINKS,
  GOLDEN_BEAN_SVG,
  ICE_ICON_DATA_URI,
  ICE_ICON_SVG,
} from '../data/drinks';
import {
  DRINK_SETS,
  getDrinkMetaForLevel,
  getDrinkSetIdForLevel,
  getTargetIconDataUriForLevel,
  type DrinkSetId,
} from '../data/drinkSets';
import { LEVELS } from '../data/levels';
import {
  createDefaultSave,
  LeaderboardService,
  sanitizeSave,
} from '../services/LeaderboardService';
import { computeCustomerTipReward, createCustomerOrder } from './customerOrders';
import {
  AUTO_BREW_TIERS,
  BARISTA_ABILITIES,
  computeActiveCafeStats,
  computeBrewChargeGain,
  DECOR_STATS_BY_ID,
  formatDecorStatChips,
  getAutoBrewTotalCost,
  shouldTriggerAutoBrew,
} from './decorStats';

test('every DECOR_CATALOG item is mapped in DECOR_STATS_BY_ID and starter items have zero bonus', () => {
  for (const item of DECOR_CATALOG) {
    assert.ok(
      Object.prototype.hasOwnProperty.call(DECOR_STATS_BY_ID, item.id),
      `Missing stats mapping for ${item.id}`
    );
  }
  const starterStats = computeActiveCafeStats(
    DEFAULT_CAFE_LAYOUT,
    [...STARTER_DECOR_IDS],
    0
  );
  assert.deepEqual(starterStats, {
    scoreBonusPct: 0,
    tipBonusPct: 0,
    brewChargePct: 0,
    patienceBonusSec: 0,
    bonusMoves: 0,
  });
});

test('computeActiveCafeStats aggregates equipped items, collection bonus, autoBrew bonus, and caps bonusMoves', () => {
  const layout = {
    flooring: 'floor-terrazzo', // +12 score, +12 tip, +1 move
    espressoBar: 'bar-roastery', // +35 brew, +10 score, +2 moves
    seating: 'seat-midcentury', // +9 patience, +20 tip, +1 move
    wallDecor: 'wall-roastery', // +12 score, +20 tip, +18 brew
    seatingArrangement: 'lounge' as const,
  };
  const owned = [
    ...STARTER_DECOR_IDS,
    'floor-terrazzo',
    'bar-roastery',
    'seat-midcentury',
    'wall-roastery',
    'floor-bistro', // 5th non-starter owned item -> collection bonus +5 score, +10 tip
  ];
  const stats = computeActiveCafeStats(layout, owned, 2); // +10 brew from Lv 2 Auto-Brew

  assert.equal(stats.scoreBonusPct, 12 + 10 + 12 + 5);
  assert.equal(stats.tipBonusPct, 12 + 20 + 20 + 10);
  assert.equal(stats.brewChargePct, 35 + 18 + 10);
  assert.equal(stats.patienceBonusSec, 9);
  assert.equal(stats.bonusMoves, 4);
  const chips = formatDecorStatChips(stats);
  assert.deepEqual(chips, [
    'Higher Score',
    'Bigger Tips',
    'Faster Pot',
    'Longer Patience',
    '+4 Moves',
  ]);
  for (const chip of chips) {
    assert.equal(chip.includes('%'), false, `Unexpected % character in chip: ${chip}`);
  }
  assert.deepEqual(formatDecorStatChips({ bonusMoves: 1 }), ['+1 Move']);
});

test('AUTO_BREW_TIERS and shouldTriggerAutoBrew follow Lv 0-3 progression', () => {
  assert.deepEqual(
    AUTO_BREW_TIERS.map((t) => ({
      level: t.level,
      starCost: t.starCost,
      intervalMoves: t.intervalMoves,
      cupsPoured: t.cupsPoured,
      zapsIce: t.zapsIce,
    })),
    [
      { level: 0, starCost: 0, intervalMoves: 0, cupsPoured: 0, zapsIce: false },
      { level: 1, starCost: 2, intervalMoves: 5, cupsPoured: 1, zapsIce: false },
      { level: 2, starCost: 4, intervalMoves: 4, cupsPoured: 2, zapsIce: false },
      { level: 3, starCost: 6, intervalMoves: 3, cupsPoured: 2, zapsIce: true },
    ]
  );

  assert.equal(getAutoBrewTotalCost(0), 0);
  assert.equal(getAutoBrewTotalCost(1), 2);
  assert.equal(getAutoBrewTotalCost(2), 6);
  assert.equal(getAutoBrewTotalCost(3), 12);

  assert.equal(shouldTriggerAutoBrew(5, 0), false);
  assert.equal(shouldTriggerAutoBrew(4, 1), false);
  assert.equal(shouldTriggerAutoBrew(5, 1), true);
  assert.equal(shouldTriggerAutoBrew(4, 2), true);
  assert.equal(shouldTriggerAutoBrew(3, 3), true);
});

test('BARISTA_ABILITIES and computeBrewChargeGain compute valid charge gains', () => {
  assert.equal(BARISTA_ABILITIES.length, 3);
  const gainBase = computeBrewChargeGain(3, 1, 0);
  const gainBoosted = computeBrewChargeGain(3, 2, 50);
  assert.equal(gainBase, 9);
  assert.ok(gainBoosted > gainBase);
});

test('brew_crush_save_v2 backward compatibility preserves legacy saves and tracks Star spending', () => {
  const legacySaveRaw = {
    version: 2,
    playerName: 'Maya',
    unlockAll: false,
    levelProgress: {
      1: { bestScore: 5500, stars: 3, completed: true },
      2: { bestScore: 6600, stars: 3, completed: true },
      3: { bestScore: 8400, stars: 3, completed: true },
    },
    ownedDecorIds: [...STARTER_DECOR_IDS, 'floor-bistro'], // 1 Star spent
    cafeLayout: { ...DEFAULT_CAFE_LAYOUT, flooring: 'floor-bistro' },
  };

  const sanitized = sanitizeSave(legacySaveRaw);
  assert.equal(sanitized.playerName, 'Maya');
  assert.equal(sanitized.autoBrewLevel, 0);
  assert.deepEqual(sanitized.unlockedAbilityIds, []);
  assert.equal(LeaderboardService.getTotalStarsEarned(sanitized), 9);
  assert.equal(LeaderboardService.getSpentStars(sanitized), 1);
  assert.equal(LeaderboardService.getAvailableStars(sanitized), 8);

  const abRes = LeaderboardService.purchaseAutoBrewUpgrade(sanitized);
  assert.equal(abRes.ok, true);
  assert.equal(abRes.nextSave.autoBrewLevel, 1);
  assert.equal(LeaderboardService.getAvailableStars(abRes.nextSave), 6);

  const abilityRes = LeaderboardService.purchaseAbility(abRes.nextSave, 'espresso-surge');
  assert.equal(abilityRes.ok, true);
  assert.deepEqual(abilityRes.nextSave.unlockedAbilityIds, ['espresso-surge']);
  assert.equal(LeaderboardService.getSpentStars(abilityRes.nextSave), 5);
  assert.equal(LeaderboardService.getAvailableStars(abilityRes.nextSave), 4);

  const refunded = LeaderboardService.resetDecor(abilityRes.nextSave);
  assert.equal(refunded.autoBrewLevel, 0);
  assert.deepEqual(refunded.unlockedAbilityIds, []);
  assert.equal(LeaderboardService.getSpentStars(refunded), 0);
  assert.equal(LeaderboardService.getAvailableStars(refunded), 9);

  const def = createDefaultSave();
  assert.equal(def.autoBrewLevel, 0);
  assert.deepEqual(def.unlockedAbilityIds, []);
});

test('parameterized customerOrders support patienceBonusSec, tipBonusPct, and goldenMultiplier', () => {
  const order = createCustomerOrder(0, 1, [], () => 0.5, { patienceBonusSec: 6 });
  assert.equal(order.maxPatience, 39);
  assert.equal(order.patience, 39);

  const boostedTip = computeCustomerTipReward(1, {
    tipBonusPct: 20,
    goldenMultiplier: 2,
  });
  assert.equal(boostedTip.bonusScore, 1200);
});

test('getDrinkMetaForLevel returns classic DRINKS across levels 1-20 while DRINK_SETS keeps globally unique SVG IDs', () => {
  const erasSeen = new Set<DrinkSetId>();
  for (const lvl of LEVELS) {
    const era = getDrinkSetIdForLevel(lvl.id, lvl.drinkSet);
    erasSeen.add(era);
    assert.equal(getTargetIconDataUriForLevel(lvl.id, 'ice', lvl.drinkSet), ICE_ICON_DATA_URI);
    for (const drink of DRINK_TYPES) {
      const meta = getDrinkMetaForLevel(lvl.id, drink, lvl.drinkSet);
      assert.equal(meta, DRINKS[drink]);
      assert.equal(meta.dataUri, DRINKS[drink].dataUri);
      assert.equal(
        getTargetIconDataUriForLevel(lvl.id, drink, lvl.drinkSet),
        DRINKS[drink].dataUri
      );
      assert.equal(getDrinkMetaForLevel(lvl.id, drink, 'midnight'), DRINKS[drink]);
      assert.equal(
        getTargetIconDataUriForLevel(lvl.id, drink, 'midnight'),
        DRINKS[drink].dataUri
      );
    }
  }
  assert.equal(erasSeen.size, 5);

  // Fallback to DRINKS[drinkType] for unknown level
  assert.equal(getDrinkMetaForLevel(999, 'matcha').dataUri, DRINKS.matcha.dataUri);

  // Globally unique SVG <defs> IDs across all non-morning sets + base DRINKS + GOLDEN_BEAN + ICE
  const seenIds = new Set<string>();
  const idRegex = /\bid="([^"]+)"/g;
  const allSvgs = [
    ...DRINK_TYPES.map((t) => DRINKS[t].svg),
    ...(['iced', 'seasonal', 'artisan', 'midnight'] as DrinkSetId[]).flatMap((era) =>
      DRINK_TYPES.map((t) => DRINK_SETS[era][t].svg)
    ),
    GOLDEN_BEAN_SVG,
    ICE_ICON_SVG,
  ];
  for (const svg of allSvgs) {
    let match: RegExpExecArray | null;
    while ((match = idRegex.exec(svg)) !== null) {
      const id = match[1];
      assert.equal(seenIds.has(id), false, `Duplicate SVG id found across sets: ${id}`);
      seenIds.add(id);
    }
  }
});
