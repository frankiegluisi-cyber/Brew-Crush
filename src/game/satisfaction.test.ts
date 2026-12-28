import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CAFE_LAYOUT, STARTER_DECOR_IDS } from '../data/decorCatalog';
import { SATISFACTION_CATALOG } from '../data/satisfactionCatalog';
import {
  createDefaultSave,
  LeaderboardService,
  sanitizeSave,
} from '../services/LeaderboardService';

test('SATISFACTION_CATALOG defines 6 unique Guest Love items with positive Heart costs', () => {
  assert.equal(SATISFACTION_CATALOG.length, 6);
  const ids = new Set<string>();
  for (const item of SATISFACTION_CATALOG) {
    assert.equal(ids.has(item.id), false, `Duplicate satisfaction item id: ${item.id}`);
    ids.add(item.id);
    assert.ok(item.cost > 0, `Item ${item.id} must have positive Heart cost`);
    assert.ok(item.name.length > 0);
    assert.ok(item.description.length > 0);
  }
});

test('sanitizeSave migrates legacy brew_crush_save_v2 saves missing satisfaction fields without data loss', () => {
  const legacyRaw = {
    version: 2,
    playerName: 'Nora',
    unlockAll: false,
    levelProgress: {
      1: { bestScore: 6200, stars: 3, completed: true },
      2: { bestScore: 7100, stars: 2, completed: true },
    },
    ownedDecorIds: [...STARTER_DECOR_IDS, 'floor-bistro'],
    cafeLayout: { ...DEFAULT_CAFE_LAYOUT, flooring: 'floor-bistro' },
  };

  const migrated = sanitizeSave(legacyRaw);
  assert.equal(migrated.playerName, 'Nora');
  assert.equal(migrated.levelProgress[1]?.bestScore, 6200);
  assert.equal(migrated.levelProgress[2]?.stars, 2);
  assert.equal(migrated.cafeLayout.flooring, 'floor-bistro');
  assert.equal(migrated.satisfactionHearts, 0);
  assert.deepEqual(migrated.ownedSatisfactionIds, []);
  assert.deepEqual(migrated.equippedSatisfactionIds, []);

  // Also filters invalid and unowned equipped IDs and clamps negative/NaN hearts
  const noisy = sanitizeSave({
    ...legacyRaw,
    satisfactionHearts: -5,
    ownedSatisfactionIds: ['sat-pastry-tray', 'not-real', 'sat-pastry-tray'],
    equippedSatisfactionIds: ['sat-pastry-tray', 'sat-flower-box', 'not-real'],
  });
  assert.equal(noisy.satisfactionHearts, 0);
  assert.deepEqual(noisy.ownedSatisfactionIds, ['sat-pastry-tray']);
  assert.deepEqual(noisy.equippedSatisfactionIds, ['sat-pastry-tray']);

  const def = createDefaultSave();
  assert.equal(def.satisfactionHearts, 0);
  assert.deepEqual(def.ownedSatisfactionIds, []);
  assert.deepEqual(def.equippedSatisfactionIds, []);
});

test('awardSatisfactionHearts and purchaseOrToggleSatisfactionItem enforce Heart balance independently from Stars', () => {
  const base = sanitizeSave({
    version: 2,
    playerName: 'Leo',
    levelProgress: {
      1: { bestScore: 6000, stars: 3, completed: true },
    },
    ownedDecorIds: [...STARTER_DECOR_IDS],
    cafeLayout: { ...DEFAULT_CAFE_LAYOUT },
  });

  // Ignores non-positive / invalid amounts
  assert.equal(LeaderboardService.awardSatisfactionHearts(base, 0).satisfactionHearts, 0);
  assert.equal(LeaderboardService.awardSatisfactionHearts(base, -3).satisfactionHearts, 0);
  assert.equal(LeaderboardService.awardSatisfactionHearts(base, Number.NaN).satisfactionHearts, 0);

  // Earn +1 normal and +2 golden hearts
  const afterOrder = LeaderboardService.awardSatisfactionHearts(base, 1);
  assert.equal(afterOrder.satisfactionHearts, 1);
  const afterGolden = LeaderboardService.awardSatisfactionHearts(afterOrder, 2);
  assert.equal(afterGolden.satisfactionHearts, 3);

  // Cannot buy cost-5 item with 3 hearts even though player has 3 Stars
  assert.equal(LeaderboardService.getAvailableStars(afterGolden), 3);
  const tooExpensive = LeaderboardService.purchaseOrToggleSatisfactionItem(
    afterGolden,
    'sat-vinyl-stack'
  );
  assert.equal(tooExpensive.ok, false);
  assert.equal(tooExpensive.nextSave.satisfactionHearts, 3);
  assert.deepEqual(tooExpensive.nextSave.ownedSatisfactionIds, []);

  // Unlock cost-2 Cozy Pastry Tray: spends Hearts ONLY, never Stars
  const unlocked = LeaderboardService.purchaseOrToggleSatisfactionItem(
    afterGolden,
    'sat-pastry-tray'
  );
  assert.equal(unlocked.ok, true);
  assert.equal(unlocked.action, 'unlocked');
  assert.equal(unlocked.nextSave.satisfactionHearts, 1);
  assert.deepEqual(unlocked.nextSave.ownedSatisfactionIds, ['sat-pastry-tray']);
  assert.deepEqual(unlocked.nextSave.equippedSatisfactionIds, ['sat-pastry-tray']);
  assert.equal(LeaderboardService.getSpentStars(unlocked.nextSave), 0);
  assert.equal(LeaderboardService.getAvailableStars(unlocked.nextSave), 3);

  // Toggle owned item off and back on without spending Hearts
  const removed = LeaderboardService.purchaseOrToggleSatisfactionItem(
    unlocked.nextSave,
    'sat-pastry-tray'
  );
  assert.equal(removed.ok, true);
  assert.equal(removed.action, 'removed');
  assert.equal(removed.nextSave.satisfactionHearts, 1);
  assert.deepEqual(removed.nextSave.ownedSatisfactionIds, ['sat-pastry-tray']);
  assert.deepEqual(removed.nextSave.equippedSatisfactionIds, []);

  const placed = LeaderboardService.purchaseOrToggleSatisfactionItem(
    removed.nextSave,
    'sat-pastry-tray'
  );
  assert.equal(placed.ok, true);
  assert.equal(placed.action, 'placed');
  assert.equal(placed.nextSave.satisfactionHearts, 1);
  assert.deepEqual(placed.nextSave.equippedSatisfactionIds, ['sat-pastry-tray']);

  // Refunding Stars via resetDecor preserves Guest Love Hearts and items
  const afterStarRefund = LeaderboardService.resetDecor(placed.nextSave);
  assert.equal(afterStarRefund.satisfactionHearts, 1);
  assert.deepEqual(afterStarRefund.ownedSatisfactionIds, ['sat-pastry-tray']);
  assert.deepEqual(afterStarRefund.equippedSatisfactionIds, ['sat-pastry-tray']);

  // Unknown item fails gracefully
  const unknown = LeaderboardService.purchaseOrToggleSatisfactionItem(placed.nextSave, 'bogus');
  assert.equal(unknown.ok, false);
});
