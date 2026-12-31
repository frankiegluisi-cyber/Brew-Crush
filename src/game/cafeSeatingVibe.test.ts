import assert from 'node:assert/strict';
import test from 'node:test';
import { DECOR_CATALOG } from '../data/decorCatalog';
import { PET_SPECIES } from '../data/petCatalog';
import type { CafeLayout } from '../types/game';
import {
  CAFE_CHAT_VIBE_THRESHOLD,
  computeCafeVibeScore,
  computeChatBubbleClampedOffsetX,
  getAnchorsForStage,
  getChatCooldownRange,
  getSeatingCapacity,
  pickCozyChatExchange,
} from './cafeSeatingVibe';
import {
  AUTO_BREW_TIERS,
  BARISTA_ABILITIES,
  DECOR_STATS_BY_ID,
  formatAbilityChargePace,
  formatDecorStatDetails,
  formatUpgradeComparison,
} from './decorStats';

const STARTER_LAYOUT: CafeLayout = {
  flooring: 'floor-oak',
  espressoBar: 'bar-pourover',
  seating: 'seat-stools',
  wallDecor: 'wall-chalkboard',
  seatingArrangement: 'cozy',
};

test('seating capacity scales from 2 to 4 in lobby and stays clean at 2 during gameplay', () => {
  assert.equal(getSeatingCapacity('seat-stools', 'lobby'), 2);
  assert.equal(getSeatingCapacity('seat-velvet', 'lobby'), 3);
  assert.equal(getSeatingCapacity('seat-wicker', 'lobby'), 4);
  assert.equal(getSeatingCapacity('seat-midcentury', 'lobby'), 4);

  // Gameplay stages never crowd the board
  for (const seat of ['seat-stools', 'seat-velvet', 'seat-wicker', 'seat-midcentury']) {
    assert.equal(getSeatingCapacity(seat, 'strip'), 2);
    assert.equal(getSeatingCapacity(seat, 'backdrop'), 2);
  }
});

test('seating anchors follow seatingOffsetX and remain safely within 800x390 bounds', () => {
  const windowAnchors = getAnchorsForStage('lobby', 'seat-velvet', -44);
  const cozyAnchors = getAnchorsForStage('lobby', 'seat-velvet', 0);
  const loungeAnchors = getAnchorsForStage('lobby', 'seat-velvet', 38);

  assert.equal(cozyAnchors.length, 3);
  assert.equal(cozyAnchors[1]!.kind, 'seat');
  assert.equal(cozyAnchors[2]!.kind, 'seat');
  assert.equal(cozyAnchors[1]!.facing, 1);
  assert.equal(cozyAnchors[2]!.facing, -1);

  assert.ok(windowAnchors[1]!.targetX < cozyAnchors[1]!.targetX);
  assert.ok(loungeAnchors[1]!.targetX > cozyAnchors[1]!.targetX);

  for (const stage of ['lobby', 'strip', 'backdrop'] as const) {
    for (const seat of ['seat-stools', 'seat-velvet', 'seat-wicker', 'seat-midcentury']) {
      for (const offset of [-44, 0, 38]) {
        const anchors = getAnchorsForStage(stage, seat, offset);
        assert.ok(anchors.length >= 2);
        for (const a of anchors) {
          assert.ok(a.targetX >= 58 && a.targetX <= 742, `Anchor X out of bounds: ${a.targetX}`);
          assert.ok(a.y >= 280 && a.y <= 360, `Anchor Y out of bounds: ${a.y}`);
        }
      }
    }
  }
});

test('cafe vibe score scales with seating upgrades, decor, Guest Love, and active pet', () => {
  const starterVibe = computeCafeVibeScore({ layout: STARTER_LAYOUT });
  assert.ok(starterVibe < CAFE_CHAT_VIBE_THRESHOLD);

  const velvetVibe = computeCafeVibeScore({
    layout: { ...STARTER_LAYOUT, seating: 'seat-velvet' },
  });
  assert.ok(velvetVibe >= CAFE_CHAT_VIBE_THRESHOLD);

  const deluxeVibe = computeCafeVibeScore({
    layout: {
      flooring: 'floor-terrazzo',
      espressoBar: 'bar-roastery',
      seating: 'seat-midcentury',
      wallDecor: 'wall-roastery',
      seatingArrangement: 'lounge',
    },
    equippedSatisfactionCount: 4,
    hasActivePet: true,
  });
  assert.ok(deluxeVibe > velvetVibe + 5);

  const [lowMin] = getChatCooldownRange(velvetVibe);
  const [highMin] = getChatCooldownRange(deluxeVibe);
  assert.ok(highMin < lowMin);
});

test('cozy chat exchanges stay short, filter pet lines appropriately, and clamp inside viewBox', () => {
  for (let i = 0; i < 20; i++) {
    const noPet = pickCozyChatExchange(false, -1, () => i / 20);
    assert.ok(!noPet.exchange.requiresPet);
    assert.ok(noPet.exchange.speakerA.length <= 18);
    assert.ok(noPet.exchange.speakerB.length <= 18);
  }

  // Edge clamping keeps chat bubbles inside [16, 784]
  const leftOffset = computeChatBubbleClampedOffsetX(40, 120, 16);
  assert.ok(40 + leftOffset - 60 >= 16);
  const rightOffset = computeChatBubbleClampedOffsetX(770, 120, 16);
  assert.ok(770 + rightOffset + 60 <= 784);
});

test('shop perk labels, comparisons, abilities, auto-brew, and pet perks contain zero % symbols', () => {
  for (const item of DECOR_CATALOG) {
    const stats = DECOR_STATS_BY_ID[item.id];
    assert.ok(stats, `Missing stats for ${item.id}`);
    const details = formatDecorStatDetails(stats);
    for (const d of details) {
      assert.ok(!d.label.includes('%'), `Percent found in detail label: ${d.label}`);
      if (d.strength) {
        assert.ok(!d.strength.includes('%'));
      }
    }
    assert.ok(!item.description.includes('%'), `Percent in decor description: ${item.id}`);
  }

  const starterSeating = DECOR_STATS_BY_ID['seat-stools']!;
  const velvetSeating = DECOR_STATS_BY_ID['seat-velvet']!;
  const comp = formatUpgradeComparison(velvetSeating, starterSeating);
  assert.ok(comp.summary.startsWith('Upgrade:'));
  assert.ok(!comp.summary.includes('%'));
  assert.ok(comp.gains.length > 0);

  for (const tier of AUTO_BREW_TIERS) {
    assert.ok(!tier.description.includes('%'));
    assert.ok(!tier.name.includes('%'));
  }

  for (const ability of BARISTA_ABILITIES) {
    assert.ok(!ability.description.includes('%'));
    assert.ok(!ability.name.includes('%'));
    const pace = formatAbilityChargePace(ability.chargeCost);
    assert.ok(!pace.includes('%'));
    assert.ok(!pace.includes('⚡'));
  }

  for (const species of PET_SPECIES) {
    assert.ok(!species.perkLabel.includes('%'), `Percent in pet perkLabel: ${species.perkLabel}`);
    assert.ok(!species.description.includes('%'));
  }
});
