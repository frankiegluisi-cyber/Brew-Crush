import type { CafeLayout } from '../types/game';
import type { DecorStats } from './decorStats';

export type CustomerStageLayout = 'lobby' | 'strip' | 'backdrop';

export type SeatAnchorKind = 'seat' | 'counter';

export interface SeatAnchor {
  slotIndex: number;
  kind: SeatAnchorKind;
  enterX: number;
  targetX: number;
  exitX: number;
  y: number;
  facing: 1 | -1;
  scaleBoost: number;
}

export type ChatIconKind = 'coffee' | 'heart' | 'laugh' | 'music' | 'paw';

export interface ChatExchange {
  speakerA: string;
  iconA: ChatIconKind;
  speakerB: string;
  iconB: ChatIconKind;
  requiresPet?: boolean;
}

export const MAX_CUSTOMER_SLOTS = 4;
export const CAFE_CHAT_VIBE_THRESHOLD = 3;

const SEATING_TIERS: Record<string, number> = {
  'seat-stools': 1,
  'seat-velvet': 3,
  'seat-wicker': 4,
  'seat-midcentury': 5,
};

const COZY_CHAT_EXCHANGES: readonly ChatExchange[] = [
  { speakerA: 'Best matcha!', iconA: 'coffee', speakerB: 'So cozy here', iconB: 'heart' },
  { speakerA: 'Love the music', iconA: 'music', speakerB: 'Warmest latte!', iconB: 'coffee' },
  { speakerA: 'Oh, that foam!', iconA: 'coffee', speakerB: 'Fresh roast!', iconB: 'laugh' },
  { speakerA: 'Great seats!', iconA: 'heart', speakerB: 'My fav spot', iconB: 'laugh' },
  { speakerA: 'Smells amazing', iconA: 'coffee', speakerB: 'Stay awhile?', iconB: 'heart' },
  { speakerA: 'Sweet pastries', iconA: 'laugh', speakerB: 'Pure bliss!', iconB: 'heart' },
  { speakerA: 'Cozy lighting!', iconA: 'music', speakerB: 'Love the vibe', iconB: 'heart' },
  { speakerA: 'Cute café pet!', iconA: 'paw', speakerB: 'So friendly!', iconB: 'heart', requiresPet: true },
  { speakerA: 'Look at them!', iconA: 'paw', speakerB: 'Best host!', iconB: 'laugh', requiresPet: true },
];

export function clampSceneX(x: number, min = 58, max = 742): number {
  return Math.max(min, Math.min(max, x));
}

/**
 * Scales active patron slots by seating tier in the café lobby while keeping
 * gameplay views ('strip' & 'backdrop') uncluttered at 2 slots so the board stays clear.
 */
export function getSeatingCapacity(
  seatingId: string | undefined,
  stageLayout: CustomerStageLayout
): number {
  if (stageLayout !== 'lobby') return 2;
  switch (seatingId) {
    case 'seat-wicker':
    case 'seat-midcentury':
      return 4;
    case 'seat-velvet':
      return 3;
    case 'seat-stools':
    default:
      return 2;
  }
}

/**
 * Computes seat & counter anchors aligned to CafeLobbyScene's exact SVG furniture
 * coordinates shifted by seatingOffsetX (-44 window, 0 cozy, +38 lounge).
 */
export function getAnchorsForStage(
  stageLayout: CustomerStageLayout,
  seatingId: string | undefined,
  seatingOffsetX = 0
): SeatAnchor[] {
  if (stageLayout === 'strip') {
    const rawSeatX =
      seatingId === 'seat-velvet'
        ? 336 + seatingOffsetX
        : seatingId === 'seat-wicker'
          ? 342 + seatingOffsetX
          : seatingId === 'seat-midcentury'
            ? 348 + seatingOffsetX
            : 240 + seatingOffsetX;
    const clampedSeatX = clampSceneX(rawSeatX, 204, 344);
    return [
      {
        slotIndex: 0,
        kind: 'counter',
        enterX: 790,
        targetX: 522,
        exitX: 810,
        y: 306,
        facing: -1,
        scaleBoost: 1.12,
      },
      {
        slotIndex: 1,
        kind: 'seat',
        enterX: 10,
        targetX: clampedSeatX,
        exitX: -20,
        y: 326,
        facing: -1,
        scaleBoost: 1.12,
      },
    ];
  }

  if (stageLayout === 'backdrop') {
    const rawLeftSeatX =
      seatingId === 'seat-velvet'
        ? 198 + seatingOffsetX
        : seatingId === 'seat-wicker'
          ? 196 + seatingOffsetX
          : seatingId === 'seat-midcentury'
            ? 186 + seatingOffsetX
            : 156 + seatingOffsetX;
    return [
      {
        slotIndex: 0,
        kind: 'counter',
        enterX: 836,
        targetX: 632,
        exitX: 842,
        y: 300,
        facing: -1,
        scaleBoost: 1.08,
      },
      {
        slotIndex: 1,
        kind: 'seat',
        enterX: -36,
        targetX: clampSceneX(rawLeftSeatX, 108, 184),
        exitX: -42,
        y: 324,
        facing: 1,
        scaleBoost: 1.08,
      },
    ];
  }

  // Lobby showcase mode — align patrons directly to actual chairs, booths, stools & bar
  if (seatingId === 'seat-velvet') {
    return [
      {
        slotIndex: 0,
        kind: 'counter',
        enterX: 842,
        targetX: 556,
        exitX: 846,
        y: 308,
        facing: -1,
        scaleBoost: 1,
      },
      {
        slotIndex: 1,
        kind: 'seat',
        enterX: -42,
        targetX: clampSceneX(198 + seatingOffsetX, 72, 392),
        exitX: -46,
        y: 330,
        facing: 1,
        scaleBoost: 1,
      },
      {
        slotIndex: 2,
        kind: 'seat',
        enterX: -42,
        targetX: clampSceneX(336 + seatingOffsetX, 140, 404),
        exitX: -46,
        y: 330,
        facing: -1,
        scaleBoost: 1,
      },
    ];
  }

  if (seatingId === 'seat-wicker') {
    return [
      {
        slotIndex: 0,
        kind: 'counter',
        enterX: 842,
        targetX: 516,
        exitX: 846,
        y: 306,
        facing: -1,
        scaleBoost: 1,
      },
      {
        slotIndex: 1,
        kind: 'seat',
        enterX: -42,
        targetX: clampSceneX(196 + seatingOffsetX, 72, 392),
        exitX: -46,
        y: 328,
        facing: 1,
        scaleBoost: 1,
      },
      {
        slotIndex: 2,
        kind: 'seat',
        enterX: -42,
        targetX: clampSceneX(342 + seatingOffsetX, 140, 404),
        exitX: -46,
        y: 328,
        facing: -1,
        scaleBoost: 1,
      },
      {
        slotIndex: 3,
        kind: 'counter',
        enterX: 842,
        targetX: 644,
        exitX: 846,
        y: 310,
        facing: -1,
        scaleBoost: 0.98,
      },
    ];
  }

  if (seatingId === 'seat-midcentury') {
    return [
      {
        slotIndex: 0,
        kind: 'counter',
        enterX: 842,
        targetX: 516,
        exitX: 846,
        y: 306,
        facing: -1,
        scaleBoost: 1,
      },
      {
        slotIndex: 1,
        kind: 'seat',
        enterX: -42,
        targetX: clampSceneX(186 + seatingOffsetX, 72, 392),
        exitX: -46,
        y: 330,
        facing: 1,
        scaleBoost: 1,
      },
      {
        slotIndex: 2,
        kind: 'seat',
        enterX: -42,
        targetX: clampSceneX(348 + seatingOffsetX, 140, 404),
        exitX: -46,
        y: 330,
        facing: -1,
        scaleBoost: 1,
      },
      {
        slotIndex: 3,
        kind: 'counter',
        enterX: 842,
        targetX: 644,
        exitX: 846,
        y: 310,
        facing: -1,
        scaleBoost: 0.98,
      },
    ];
  }

  // Starter Rustic Bistro Stools (2 slots)
  return [
    {
      slotIndex: 0,
      kind: 'counter',
      enterX: 842,
      targetX: 548,
      exitX: 846,
      y: 308,
      facing: -1,
      scaleBoost: 1,
    },
    {
      slotIndex: 1,
      kind: 'seat',
      enterX: -42,
      targetX: clampSceneX(156 + seatingOffsetX, 68, 384),
      exitX: -46,
      y: 324,
      facing: 1,
      scaleBoost: 1,
    },
  ];
}

export interface CafeVibeInput {
  layout?: CafeLayout;
  equippedSatisfactionCount?: number;
  activeStats?: DecorStats;
  hasActivePet?: boolean;
}

/**
 * Computes a warm café "vibe score" from seating tier, decor upgrades,
 * Guest Love accents, active stats, and café pet presence.
 * Drives how lively and frequent cozy patron chat exchanges feel.
 */
export function computeCafeVibeScore(input: CafeVibeInput): number {
  const { layout, equippedSatisfactionCount = 0, activeStats, hasActivePet = false } = input;
  let score = SEATING_TIERS[layout?.seating ?? 'seat-stools'] ?? 1;

  if (layout?.flooring && layout.flooring !== 'floor-oak') score += 1;
  if (layout?.espressoBar && layout.espressoBar !== 'bar-pourover') score += 1;
  if (layout?.wallDecor && layout.wallDecor !== 'wall-chalkboard') score += 1;

  score += Math.min(6, equippedSatisfactionCount) * 1.5;

  if (activeStats) {
    const statSum =
      activeStats.scoreBonusPct +
      activeStats.tipBonusPct +
      activeStats.brewChargePct +
      activeStats.patienceBonusSec;
    if (statSum >= 24) score += 2;
    else if (statSum >= 12) score += 1;
  }

  if (hasActivePet) score += 1;

  return Math.round(score * 10) / 10;
}

/**
 * Returns the cooldown range [minSec, maxSec] between cozy patron chat exchanges.
 */
export function getChatCooldownRange(vibeScore: number): [number, number] {
  if (vibeScore >= 8) return [2.8, 4.6];
  if (vibeScore >= 5) return [4.0, 6.4];
  return [5.5, 8.2];
}

export function pickCozyChatExchange(
  hasActivePet: boolean,
  lastIndex = -1,
  rng: () => number = Math.random
): { index: number; exchange: ChatExchange } {
  const eligible = COZY_CHAT_EXCHANGES.map((exchange, index) => ({ index, exchange })).filter(
    (item) => !item.exchange.requiresPet || hasActivePet
  );
  const withoutLast = eligible.filter((item) => item.index !== lastIndex);
  const pool = withoutLast.length > 0 ? withoutLast : eligible;
  const pickIdx = Math.floor(rng() * pool.length) % pool.length;
  return pool[pickIdx]!;
}

/**
 * Clamps a chat bubble's horizontal offset relative to patron X so the bubble
 * stays comfortably inside the 800x390 SVG viewBox without clipping.
 */
export function computeChatBubbleClampedOffsetX(
  patronX: number,
  bubbleWidth: number,
  margin = 16
): number {
  const half = bubbleWidth / 2;
  const minCenter = margin + half;
  const maxCenter = 800 - margin - half;
  const clampedCenter = Math.max(minCenter, Math.min(maxCenter, patronX));
  return clampedCenter - patronX;
}
