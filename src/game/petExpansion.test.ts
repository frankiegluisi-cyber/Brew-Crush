import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CAFE_LAYOUT, STARTER_DECOR_IDS } from '../data/decorCatalog';
import { DRINK_TYPES } from '../data/drinks';
import { DRINK_SETS, getDrinkSetIdForLevel } from '../data/drinkSets';
import { DAILY_RUSH_LEVEL_ID, getDailyRushLevel, LEVELS } from '../data/levels';
import {
  DEFAULT_PET_ACCESSORY_ID,
  DEFAULT_PET_BED_ID,
  DEFAULT_PET_OUTFIT_ID,
  EXTRA_PET_STAR_COST,
  PET_SPECIES,
} from '../data/petCatalog';
import {
  createDefaultSave,
  LeaderboardService,
  sanitizeSave,
} from '../services/LeaderboardService';
import { computeActiveCafeStats } from './decorStats';
import {
  computePetBonusStats,
  getPetSpeciesUnlockCost,
  getPetSpentStars,
  PET_MOOD_BONUS,
} from './petStats';

test('computePetBonusStats computes species perks, bed/outfit/accessory stacking, and mood boost', () => {
  const noPet = computePetBonusStats({
    activePetId: null,
    petOutfitId: 'outfit-apron',
    petAccessoryId: 'acc-chefhat',
    petBedId: 'bed-throne',
    petMoodShift: 2,
  });
  assert.equal(noPet.petMoodActive, false);
  assert.equal(noPet.scoreBonusPct, 0);
  assert.equal(noPet.bonusMoves, 0);

  const catWithMood = computePetBonusStats({
    activePetId: 'cat',
    petOutfitId: 'outfit-sweater', // +2s patience
    petAccessoryId: 'acc-sprout', // +2s patience
    petBedId: 'bed-latte', // +3s patience, +3% score
    petMoodShift: 1,
  });
  assert.equal(catWithMood.petMoodActive, true);
  assert.equal(
    catWithMood.patienceBonusSec,
    5 + 2 + 2 + 3 + (PET_MOOD_BONUS.patienceBonusSec ?? 0)
  );
  assert.equal(catWithMood.scoreBonusPct, 2 + 3 + (PET_MOOD_BONUS.scoreBonusPct ?? 0));

  const dogStats = computePetBonusStats({
    activePetId: 'dog',
    petOutfitId: 'outfit-bandana', // +5% tip
    petAccessoryId: 'acc-bowtie', // +5% tip
    petBedId: 'bed-throne', // +6% score, +12% tip, +4s patience, +1 move
    petMoodShift: 0,
  });
  assert.equal(dogStats.petMoodActive, false);
  assert.equal(dogStats.tipBonusPct, 15 + 5 + 5 + 12);
  assert.equal(dogStats.bonusMoves, 1);

  const monkeyStats = computePetBonusStats({
    activePetId: 'monkey',
    petOutfitId: 'outfit-none',
    petAccessoryId: 'acc-glasses', // +5% brew
    petBedId: 'bed-box', // +10% brew, +8% tip
    petMoodShift: 0,
  });
  assert.equal(monkeyStats.brewChargePct, 18 + 5 + 10);
  assert.equal(monkeyStats.tipBonusPct, 8);
});

test('computeActiveCafeStats merges optional 4th petBonus arg and caps bonusMoves at 4', () => {
  const layout = {
    flooring: 'floor-terrazzo', // +12 score, +12 tip, +1 move
    espressoBar: 'bar-roastery', // +35 brew, +10 score, +2 moves
    seating: 'seat-midcentury', // +9 patience, +20 tip, +1 move
    wallDecor: 'wall-chalkboard',
    seatingArrangement: 'cozy' as const,
  };
  const owned = [...STARTER_DECOR_IDS, 'floor-terrazzo', 'bar-roastery', 'seat-midcentury'];

  const petBonus = computePetBonusStats({
    activePetId: 'dog',
    petOutfitId: 'outfit-apron',
    petAccessoryId: 'acc-bowtie',
    petBedId: 'bed-throne', // +1 move (would exceed 4 without cap)
    petMoodShift: 1,
  });

  const merged = computeActiveCafeStats(layout, owned, 1, petBonus);
  assert.equal(merged.bonusMoves, 4);
  assert.equal(merged.patienceBonusSec, 9 + petBonus.patienceBonusSec);
  assert.equal(merged.scoreBonusPct, 12 + 10 + 3 + petBonus.scoreBonusPct);
  assert.equal(merged.tipBonusPct, 12 + 20 + 6 + petBonus.tipBonusPct);
  assert.equal(merged.brewChargePct, 35 + 5 + petBonus.brewChargePct);
});

test('legacy brew_crush_save_v2 migration populates safe pet/daily defaults and tracks Star spending', () => {
  const legacyRaw = {
    version: 2,
    playerName: 'Clara',
    unlockAll: false,
    levelProgress: {
      1: { bestScore: 5400, stars: 3, completed: true },
      2: { bestScore: 6500, stars: 3, completed: true },
      3: { bestScore: 8300, stars: 3, completed: true },
      4: { bestScore: 9100, stars: 3, completed: true },
    },
    ownedDecorIds: [...STARTER_DECOR_IDS, 'floor-bistro'], // 1 Star
    cafeLayout: { ...DEFAULT_CAFE_LAYOUT, flooring: 'floor-bistro' },
  };

  const migrated = sanitizeSave(legacyRaw);
  assert.deepEqual(migrated.ownedPetIds, []);
  assert.equal(migrated.activePetId, null);
  assert.equal(migrated.petOutfitId, DEFAULT_PET_OUTFIT_ID);
  assert.equal(migrated.petAccessoryId, DEFAULT_PET_ACCESSORY_ID);
  assert.equal(migrated.petBedId, DEFAULT_PET_BED_ID);
  assert.equal(migrated.petMoodShift, 0);
  assert.equal(migrated.dailyRushSeed, '');
  assert.equal(migrated.bestDailyScore, 0);
  assert.equal(LeaderboardService.getTotalStarsEarned(migrated), 12);
  assert.equal(LeaderboardService.getSpentStars(migrated), 1);
  assert.equal(LeaderboardService.getAvailableStars(migrated), 11);

  // First pet is free; 2nd pet costs EXTRA_PET_STAR_COST
  assert.equal(getPetSpeciesUnlockCost([], 'cat'), 0);
  assert.equal(getPetSpeciesUnlockCost(['cat'], 'cat'), 0);
  assert.equal(getPetSpeciesUnlockCost(['cat'], 'dog'), EXTRA_PET_STAR_COST);

  const withPets = sanitizeSave({
    ...migrated,
    ownedPetIds: ['cat', 'dog', 'outfit-apron', 'acc-glasses', 'bed-latte'],
    activePetId: 'cat',
    petOutfitId: 'outfit-apron', // 2
    petAccessoryId: 'acc-glasses', // 2
    petBedId: 'bed-latte', // 2
  });
  // Pets spent: 3 (dog) + 2 (apron) + 2 (glasses) + 2 (latte bed) = 9
  assert.equal(getPetSpentStars(withPets), 9);
  // Total spent: 1 (decor) + 9 (pets) = 10
  assert.equal(LeaderboardService.getSpentStars(withPets), 10);
  assert.equal(LeaderboardService.getAvailableStars(withPets), 2);

  const refunded = LeaderboardService.resetDecor(withPets);
  assert.deepEqual(refunded.ownedPetIds, []);
  assert.equal(refunded.activePetId, null);
  assert.equal(refunded.petBedId, DEFAULT_PET_BED_ID);
  assert.equal(LeaderboardService.getSpentStars(refunded), 0);
  assert.equal(LeaderboardService.getAvailableStars(refunded), 12);

  const def = createDefaultSave();
  assert.equal(def.petBedId, DEFAULT_PET_BED_ID);
  assert.equal(def.activePetId, null);
});

test('Levels 1-25 have valid progression, 6 chapters, twists, coordinate bounds, and deterministic Daily Rush', () => {
  assert.equal(LEVELS.length, 25);

  const chaptersSeen = new Set<string>();
  const twistsSeen = new Set<string>();

  for (let idx = 0; idx < LEVELS.length; idx++) {
    const lvl = LEVELS[idx]!;
    assert.equal(lvl.id, idx + 1);
    assert.ok(lvl.moves >= 18 && lvl.moves <= 30, `Level ${lvl.id} moves out of range`);
    assert.ok(lvl.chapter, `Level ${lvl.id} missing chapter`);
    chaptersSeen.add(lvl.chapter!);

    if (lvl.twist) {
      twistsSeen.add(lvl.twist);
    }

    const [s1, s2, s3] = lvl.starThresholds;
    assert.ok(s1 > 0 && s1 < s2 && s2 < s3, `Level ${lvl.id} starThresholds not ascending`);

    const targetEntries = Object.entries(lvl.targets);
    assert.ok(targetEntries.length >= 1, `Level ${lvl.id} has no targets`);
    for (const [, count] of targetEntries) {
      assert.ok((count ?? 0) > 0, `Level ${lvl.id} has non-positive target`);
    }

    if (lvl.iceCoords.length > 0) {
      assert.equal(lvl.targets.ice, lvl.iceCoords.length);
    }

    const iceSet = new Set<string>();
    for (const [r, c] of lvl.iceCoords) {
      assert.ok(r >= 0 && r <= 7 && c >= 0 && c <= 7, `Level ${lvl.id} iceCoord out of bounds`);
      const key = `${r},${c}`;
      assert.equal(iceSet.has(key), false, `Level ${lvl.id} duplicate iceCoord ${key}`);
      iceSet.add(key);
    }

    for (const [r, c] of lvl.doubleIceCoords ?? []) {
      assert.ok(r >= 0 && r <= 7 && c >= 0 && c <= 7);
      assert.ok(iceSet.has(`${r},${c}`), `Level ${lvl.id} doubleIceCoord must be in iceCoords`);
    }

    const spillSet = new Set<string>();
    for (const [r, c] of lvl.coffeeSpillCoords ?? []) {
      assert.ok(r >= 0 && r <= 7 && c >= 0 && c <= 7);
      const key = `${r},${c}`;
      assert.equal(spillSet.has(key), false);
      assert.equal(iceSet.has(key), false, `Level ${lvl.id} spill overlaps ice at ${key}`);
      spillSet.add(key);
    }
  }

  assert.equal(chaptersSeen.size, 6);
  assert.ok(chaptersSeen.has('Grand Reserve Lounge'));
  assert.ok(twistsSeen.has('double-frost'));
  assert.ok(twistsSeen.has('coffee-spill'));
  assert.ok(twistsSeen.has('vip-golden'));

  // Zero % signs in user-facing PET_SPECIES perkLabels
  for (const sp of PET_SPECIES) {
    assert.equal(sp.perkLabel.includes('%'), false, `Unexpected % in perkLabel for ${sp.id}`);
  }

  // Explicit drinkSet override and midnight SVG gradient prefix check
  assert.equal(getDrinkSetIdForLevel(1, 'midnight'), 'midnight');
  assert.equal(getDrinkSetIdForLevel(18), 'midnight');
  assert.equal(getDrinkSetIdForLevel(999), 'morning');
  for (const drink of DRINK_TYPES) {
    assert.ok(DRINK_SETS.midnight[drink].svg.includes('bc-midnight-'));
  }

  // Deterministic Daily Rush
  const rushA1 = getDailyRushLevel('2026-12-28');
  const rushA2 = getDailyRushLevel('2026-12-28');
  const rushB = getDailyRushLevel('2026-12-29');

  assert.equal(rushA1.id, DAILY_RUSH_LEVEL_ID);
  assert.equal(rushA1.isDailyRush, true);
  assert.deepEqual(rushA1, rushA2);
  assert.notEqual(JSON.stringify(rushA1.targets) + rushA1.theme, JSON.stringify(rushB.targets) + rushB.theme);
});

test('sanitizeSave enforces ownership on paid pet cosmetics and LeaderboardService pet/daily helpers work end-to-end', () => {
  const baseWithStars = sanitizeSave({
    version: 2,
    playerName: 'Barista',
    levelProgress: {
      1: { bestScore: 5400, stars: 3, completed: true },
      2: { bestScore: 6500, stars: 3, completed: true },
    },
    ownedPetIds: [],
    petOutfitId: 'outfit-apron', // unowned paid item -> must fall back
    petAccessoryId: 'acc-chefhat', // unowned paid item -> must fall back
    petBedId: 'bed-throne', // unowned paid item -> must fall back
  });
  assert.equal(baseWithStars.petOutfitId, DEFAULT_PET_OUTFIT_ID);
  assert.equal(baseWithStars.petAccessoryId, DEFAULT_PET_ACCESSORY_ID);
  assert.equal(baseWithStars.petBedId, DEFAULT_PET_BED_ID);
  assert.equal(LeaderboardService.getAvailableStars(baseWithStars), 6);

  // Trigger cheer with no active pet is a no-op
  const noCheer = LeaderboardService.triggerPetCheer(baseWithStars);
  assert.equal(noCheer.petMoodShift, 0);

  // First pet species is free
  const adoptCat = LeaderboardService.purchaseOrEquipPetSpecies(baseWithStars, 'cat');
  assert.equal(adoptCat.ok, true);
  assert.equal(adoptCat.nextSave.activePetId, 'cat');
  assert.equal(LeaderboardService.getAvailableStars(adoptCat.nextSave), 6);

  // Second pet species costs EXTRA_PET_STAR_COST (3)
  const adoptDog = LeaderboardService.purchaseOrEquipPetSpecies(adoptCat.nextSave, 'dog');
  assert.equal(adoptDog.ok, true);
  assert.equal(adoptDog.nextSave.activePetId, 'dog');
  assert.equal(LeaderboardService.getAvailableStars(adoptDog.nextSave), 6 - EXTRA_PET_STAR_COST);

  // Re-equipping owned species is free
  const equipCat = LeaderboardService.purchaseOrEquipPetSpecies(adoptDog.nextSave, 'cat');
  assert.equal(equipCat.ok, true);
  assert.equal(equipCat.nextSave.activePetId, 'cat');
  assert.equal(LeaderboardService.getAvailableStars(equipCat.nextSave), 3);

  // Purchasing paid outfit + equipping free default bed
  const buyApron = LeaderboardService.purchaseOrEquipPetItem(equipCat.nextSave, 'outfit-apron');
  assert.equal(buyApron.ok, true);
  assert.equal(buyApron.nextSave.petOutfitId, 'outfit-apron');
  assert.equal(LeaderboardService.getAvailableStars(buyApron.nextSave), 1);

  const cantAffordThrone = LeaderboardService.purchaseOrEquipPetItem(buyApron.nextSave, 'bed-throne');
  assert.equal(cantAffordThrone.ok, false);
  assert.equal(cantAffordThrone.nextSave.petBedId, DEFAULT_PET_BED_ID);

  // Cheer & consume mood shift
  const cheered = LeaderboardService.triggerPetCheer(buyApron.nextSave);
  assert.equal(cheered.petMoodShift, 1);
  const consumed = LeaderboardService.consumePetMoodShift(cheered);
  assert.equal(consumed.petMoodShift, 0);

  // Daily rush score recording
  const daily1 = LeaderboardService.recordDailyRushScore(consumed, '2026-12-28', 14200);
  assert.equal(daily1.isNewBestDaily, true);
  assert.equal(daily1.nextSave.dailyRushSeed, '2026-12-28');
  assert.equal(daily1.nextSave.bestDailyScore, 14200);

  const daily2 = LeaderboardService.recordDailyRushScore(daily1.nextSave, '2026-12-29', 9800);
  assert.equal(daily2.isNewBestDaily, false);
  assert.equal(daily2.nextSave.dailyRushSeed, '2026-12-29');
  assert.equal(daily2.nextSave.bestDailyScore, 14200);
});
