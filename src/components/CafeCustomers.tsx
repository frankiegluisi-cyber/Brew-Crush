import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { DRINKS } from '../data/drinks';
import { getDrinkMetaForLevel } from '../data/drinkSets';
import {
  applyMatchedDrinksToOrders,
  computeCustomerTipReward,
  createCustomerOrder,
  tickOrderPatience,
  type CustomerOrder,
} from '../game/customerOrders';
import type { DecorStats } from '../game/decorStats';
import type { CafeLayout, DrinkType, NpcSignal } from '../types/game';

export type CustomerStageLayout = 'lobby' | 'strip' | 'backdrop';

export interface MatchedDrinkBatchEvent {
  seq: number;
  counts: Partial<Record<DrinkType, number>>;
}

export interface CustomerOrderFulfilledEvent {
  bonusScore: number;
  bonusMove: number;
  drink: DrinkType;
  slotIndex: number;
  isGoldenTip?: boolean;
  heartsEarned?: number;
}

export interface VisibleGuestPosition {
  slotIndex: number;
  x: number;
  y: number;
  hasActiveOrder: boolean;
  patienceRatio: number;
  phase: 'entering' | 'paused' | 'leaving';
}

export interface CafeCustomersHandle {
  getVisibleGuests: () => VisibleGuestPosition[];
  cheerGuest: (slotIndex: number, patienceBoostSec?: number) => boolean;
}

export interface CafeCustomersProps {
  compactMode?: boolean;
  stageLayout?: CustomerStageLayout;
  reactionSeq?: number;
  reactionIntensity?: number;
  reactionColor?: string;
  enableOrders?: boolean;
  orderResetKey?: number;
  matchedDrinkEvent?: MatchedDrinkBatchEvent | null;
  onOrderFulfilled?: (event: CustomerOrderFulfilledEvent) => void;
  layout?: CafeLayout;
  seatingOffsetX?: number;
  activeStats?: DecorStats;
  npcSignal?: NpcSignal | null;
  goldenTipActive?: boolean;
  levelId?: number;
}

type HairStyle = 'bob' | 'curly' | 'long' | 'short' | 'bun';
type HatStyle = 'none' | 'beanie' | 'beret';
type HeldProp = 'cup' | 'menu';
type PopupKind = 'heart' | 'star' | 'steam' | 'tip' | 'wave';

interface CustomerAppearance {
  id: number;
  skin: string;
  hairColor: string;
  hairStyle: HairStyle;
  outfitColor: string;
  outfitAccent: string;
  pantsColor: string;
  scarfColor: string | null;
  hasApron: boolean;
  hatStyle: HatStyle;
  hatColor: string;
  hasGlasses: boolean;
  prop: HeldProp;
  cupColor: string;
  scale: number;
}

interface CustomerSim {
  slotIndex: number;
  appearance: CustomerAppearance;
  phase: 'waiting' | 'entering' | 'paused' | 'leaving';
  x: number;
  y: number;
  targetX: number;
  exitX: number;
  facing: 1 | -1;
  speed: number;
  waitTimer: number;
  pauseTimer: number;
  walkPhase: number;
  reactTimer: number;
  reactDuration: number;
  reactIntensity: number;
  popupKind: PopupKind;
  popupColor: string;
  tipLabel: string;
  order: CustomerOrder | null;
  bubblePulseTimer: number;
}

interface CustomerRenderSnapshot {
  appearance: CustomerAppearance;
  holdingProp: boolean;
  reacting: boolean;
  popupKind: PopupKind;
  popupColor: string;
  reactIntensity: number;
  tipLabel: string;
  order: CustomerOrder | null;
}

const SKIN_TONES = ['#FCE0C8', '#F2C6A0', '#E0A87D', '#C58558', '#8D5534', '#693B22'];
const HAIR_COLORS = ['#1E1512', '#472B1C', '#7C3E24', '#B97A42', '#3B2C35', '#D6B174'];
const HAIR_STYLES: HairStyle[] = ['bob', 'curly', 'long', 'short', 'bun'];
const OUTFITS: Array<[string, string]> = [
  ['#2E7A5B', '#D9EFE4'], // sage sweater
  ['#C85A3B', '#FDE5D8'], // terracotta cardigan
  ['#3B5E8C', '#DCEBF9'], // denim jacket
  ['#8B4B72', '#F8DCEB'], // plum knit
  ['#C98C32', '#FFF1D4'], // mustard coat
  ['#4B5B45', '#E9EFE4'], // olive pullover
];
const PANTS_COLORS = ['#2A252B', '#334054', '#4B3A2E', '#2B3530'];
const SCARF_COLORS = ['#E86A58', '#F2C14E', '#57B894', '#D972A2', '#7DB4E8'];
const CUP_COLORS = ['#FAF3E6', '#56C47E', '#F3B45C', '#F27D9D'];
const HAT_STYLES: HatStyle[] = ['none', 'none', 'beanie', 'beret'];

const PATIENCE_RING_R = 16.5;
const PATIENCE_RING_CIRC = 2 * Math.PI * PATIENCE_RING_R;

let nextCustomerUid = 1;
let nextOrderUid = 1;

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function createRandomAppearance(scaleBoost = 1): CustomerAppearance {
  const [outfitColor, outfitAccent] = pick(OUTFITS);
  const hatStyle = pick(HAT_STYLES);
  return {
    id: nextCustomerUid++,
    skin: pick(SKIN_TONES),
    hairColor: pick(HAIR_COLORS),
    hairStyle: pick(HAIR_STYLES),
    outfitColor,
    outfitAccent,
    pantsColor: pick(PANTS_COLORS),
    scarfColor: Math.random() < 0.45 ? pick(SCARF_COLORS) : null,
    hasApron: Math.random() < 0.22,
    hatStyle,
    hatColor: pick(SCARF_COLORS),
    hasGlasses: Math.random() < 0.3,
    prop: Math.random() < 0.72 ? 'cup' : 'menu',
    cupColor: pick(CUP_COLORS),
    scale: (0.95 + Math.random() * 0.11) * scaleBoost,
  };
}

function pickSpotForSlot(
  slotIndex: number,
  stageLayout: CustomerStageLayout,
  seatingOffsetX = 0,
  seatingId?: string
): {
  enterX: number;
  targetX: number;
  exitX: number;
  y: number;
  scaleBoost: number;
} {
  if (stageLayout === 'strip') {
    // Portrait / Tablet Café Counter Strip directly above the 8x8 board:
    // Keep both customers framed comfortably inside x=195..610 so even 390px phone sees both clearly!
    if (slotIndex === 0) {
      const enterFromRight = Math.random() < 0.85;
      return {
        enterX: enterFromRight ? 790 : 120,
        targetX: 475 + Math.random() * 105,
        exitX: 810,
        y: 300 + Math.random() * 14,
        scaleBoost: 1.12,
      };
    }
    const stripBase = 225 + seatingOffsetX * 0.45 + Math.random() * 85;
    return {
      enterX: 10,
      targetX: Math.min(340, Math.max(195, stripBase)),
      exitX: -20,
      y: 312 + Math.random() * 14,
      scaleBoost: 1.12,
    };
  }

  if (stageLayout === 'backdrop') {
    // Desktop landscape flanking the centered 8x8 board:
    // Left seating flank (x=106..186) and Right espresso bar flank (x=610..654) —
    // 100% outside the centered board AND 100% inside viewport with full bubble & +TIP popup room!
    if (slotIndex === 0) {
      return {
        enterX: 836,
        targetX: 610 + Math.random() * 44,
        exitX: 842,
        y: 294 + Math.random() * 14,
        scaleBoost: 1.08,
      };
    }
    const flankBase = 132 + seatingOffsetX * 0.3 + Math.random() * 40;
    return {
      enterX: -36,
      targetX: Math.min(186, Math.max(106, flankBase)),
      exitX: -42,
      y: 306 + Math.random() * 16,
      scaleBoost: 1.08,
    };
  }

  // Lobby showcase mode
  if (slotIndex === 0) {
    const enterFromRight = Math.random() < 0.75;
    return {
      enterX: enterFromRight ? 842 : -42,
      targetX: 485 + Math.random() * 175,
      exitX: enterFromRight ? 846 : -46,
      y: 304 + Math.random() * 14,
      scaleBoost: 1,
    };
  }
  const enterFromLeft = Math.random() < 0.78;
  const upgradedSeating = Boolean(seatingId && seatingId !== 'seat-stools');
  const lobbySeatTarget = upgradedSeating
    ? Math.min(335, Math.max(145, 200 + seatingOffsetX + Math.random() * 80))
    : Math.min(260, Math.max(72, 92 + seatingOffsetX * 0.7 + Math.random() * 110));
  return {
    enterX: enterFromLeft ? -42 : 842,
    targetX: lobbySeatTarget,
    exitX: enterFromLeft ? -46 : 846,
    y: 318 + Math.random() * 16,
    scaleBoost: 1,
  };
}

function createInitialCustomer(
  slotIndex: number,
  stageLayout: CustomerStageLayout,
  startImmediate: boolean,
  enableOrders: boolean,
  seatingOffsetX = 0,
  seatingId?: string,
  patienceBonusSec = 0
): CustomerSim {
  const spot = pickSpotForSlot(slotIndex, stageLayout, seatingOffsetX, seatingId);
  const startX = startImmediate
    ? spot.enterX < spot.targetX
      ? Math.max(spot.enterX, spot.targetX - 72)
      : Math.min(spot.enterX, spot.targetX + 72)
    : spot.enterX;
  const startPaused = startImmediate && enableOrders && slotIndex === 0;
  const order = startPaused
    ? createCustomerOrder(slotIndex, nextOrderUid++, [], Math.random, { patienceBonusSec })
    : null;

  return {
    slotIndex,
    appearance: createRandomAppearance(spot.scaleBoost),
    phase: startPaused ? 'paused' : startImmediate ? 'entering' : 'waiting',
    x: startPaused ? spot.targetX : startX,
    y: spot.y,
    targetX: spot.targetX,
    exitX: spot.exitX,
    facing: startPaused ? -1 : spot.targetX >= startX ? 1 : -1,
    speed: 48 + Math.random() * 16,
    waitTimer: startImmediate ? 0 : 1.4 + Math.random() * 1.8,
    pauseTimer: order ? order.maxPatience : 5.5 + Math.random() * 4.5,
    walkPhase: Math.random() * Math.PI * 2,
    reactTimer: 0,
    reactDuration: 1.15,
    reactIntensity: 1,
    popupKind: 'heart',
    popupColor: '#F6BD60',
    tipLabel: '',
    order,
    bubblePulseTimer: 0,
  };
}

function snapshotSims(sims: CustomerSim[]): CustomerRenderSnapshot[] {
  return sims.map((s) => ({
    appearance: s.appearance,
    holdingProp: s.phase === 'paused',
    reacting: s.reactTimer > 0,
    popupKind: s.popupKind,
    popupColor: s.popupColor,
    reactIntensity: s.reactIntensity,
    tipLabel: s.tipLabel,
    order: s.order ? { ...s.order } : null,
  }));
}

export const CafeCustomers = forwardRef<CafeCustomersHandle, CafeCustomersProps>(
  function CafeCustomers(
    {
      compactMode = false,
      stageLayout = compactMode ? 'backdrop' : 'lobby',
      reactionSeq = 0,
      reactionIntensity = 1,
      reactionColor = '#F6BD60',
      enableOrders = false,
      orderResetKey = 0,
      matchedDrinkEvent = null,
      onOrderFulfilled,
      layout,
      seatingOffsetX = 0,
      activeStats,
      npcSignal = null,
      goldenTipActive = false,
      levelId,
    },
    ref
  ) {
  const stageLayoutRef = useRef<CustomerStageLayout>(stageLayout);
  stageLayoutRef.current = stageLayout;

  const enableOrdersRef = useRef(enableOrders);
  enableOrdersRef.current = enableOrders;

  const onOrderFulfilledRef = useRef(onOrderFulfilled);
  onOrderFulfilledRef.current = onOrderFulfilled;

  const seatingOffsetXRef = useRef(seatingOffsetX);
  seatingOffsetXRef.current = seatingOffsetX;

  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const activeStatsRef = useRef(activeStats);
  activeStatsRef.current = activeStats;

  const goldenTipActiveRef = useRef(goldenTipActive);
  goldenTipActiveRef.current = goldenTipActive;

  const fulfilledCountRef = useRef(0);

  const simsRef = useRef<CustomerSim[] | null>(null);
  if (!simsRef.current) {
    const patienceBonus = activeStats?.patienceBonusSec ?? 0;
    const first = createInitialCustomer(
      0,
      stageLayout,
      true,
      enableOrders,
      seatingOffsetX,
      layout?.seating,
      patienceBonus
    );
    const second = createInitialCustomer(
      1,
      stageLayout,
      true,
      enableOrders,
      seatingOffsetX,
      layout?.seating,
      patienceBonus
    );
    // Second customer strolls in shortly behind the first so the stage feels immediately alive
    second.phase = 'entering';
    second.order = null;
    simsRef.current = [first, second];
  }

  const [snapshots, setSnapshots] = useState<CustomerRenderSnapshot[]>(() =>
    snapshotSims(simsRef.current!)
  );

  // Direct SVG refs for 60fps transforms & patience rings with zero React re-renders per frame
  const rootRefs = useRef<Array<SVGGElement | null>>([null, null]);
  const bodyRefs = useRef<Array<SVGGElement | null>>([null, null]);
  const legLeftRefs = useRef<Array<SVGLineElement | null>>([null, null]);
  const legRightRefs = useRef<Array<SVGLineElement | null>>([null, null]);
  const popupRefs = useRef<Array<SVGGElement | null>>([null, null]);
  const bubbleRefs = useRef<Array<SVGGElement | null>>([null, null]);
  const patienceRingRefs = useRef<Array<SVGCircleElement | null>>([null, null]);

  // Reposition active spots smoothly when switching between portrait strip & desktop backdrop
  const prevLayoutRef = useRef(stageLayout);
  useEffect(() => {
    if (prevLayoutRef.current === stageLayout) return;
    prevLayoutRef.current = stageLayout;
    const sims = simsRef.current;
    if (!sims) return;
    sims.forEach((sim, idx) => {
      const spot = pickSpotForSlot(
        idx,
        stageLayout,
        seatingOffsetXRef.current,
        layoutRef.current?.seating
      );
      sim.targetX = spot.targetX;
      sim.exitX = spot.exitX;
      sim.y = spot.y;
      sim.appearance = {
        ...sim.appearance,
        scale: (0.95 + Math.random() * 0.1) * spot.scaleBoost,
      };
      if (sim.phase === 'paused') {
        sim.x = spot.targetX;
      } else if (sim.phase === 'entering') {
        sim.x = spot.enterX < spot.targetX ? spot.targetX - 65 : spot.targetX + 65;
        sim.facing = spot.targetX >= sim.x ? 1 : -1;
      }
    });
    setSnapshots(snapshotSims(sims));
  }, [stageLayout]);

  // Reposition seating guest (slot 1) smoothly when seating arrangement or furniture upgrades change
  const prevSeatingKeyRef = useRef(`${seatingOffsetX}:${layout?.seating ?? ''}`);
  useEffect(() => {
    const key = `${seatingOffsetX}:${layout?.seating ?? ''}`;
    if (prevSeatingKeyRef.current === key) return;
    prevSeatingKeyRef.current = key;
    const sims = simsRef.current;
    if (!sims) return;
    const seatGuest = sims[1];
    if (!seatGuest || seatGuest.phase === 'waiting' || seatGuest.phase === 'leaving') return;
    const spot = pickSpotForSlot(1, stageLayoutRef.current, seatingOffsetX, layout?.seating);
    seatGuest.targetX = spot.targetX;
    seatGuest.exitX = spot.exitX;
    if (seatGuest.phase === 'paused' && Math.abs(seatGuest.x - spot.targetX) > 4) {
      seatGuest.phase = 'entering';
      seatGuest.facing = spot.targetX >= seatGuest.x ? 1 : -1;
    }
    if (layout?.seating && layout.seating !== 'seat-stools') {
      seatGuest.reactDuration = 1.25;
      seatGuest.reactTimer = 1.25;
      seatGuest.reactIntensity = 2;
      seatGuest.popupKind = 'heart';
      seatGuest.popupColor = '#FF8FAB';
    }
    setSnapshots(snapshotSims(sims));
  }, [seatingOffsetX, layout?.seating]);

  // Reset customer bonus orders cleanly when starting or restarting a level
  const prevResetKeyRef = useRef(orderResetKey);
  useEffect(() => {
    if (prevResetKeyRef.current === orderResetKey) return;
    prevResetKeyRef.current = orderResetKey;
    fulfilledCountRef.current = 0;
    const sims = simsRef.current;
    if (!sims) return;
    const patienceBonus = activeStatsRef.current?.patienceBonusSec ?? 0;
    const first = createInitialCustomer(
      0,
      stageLayoutRef.current,
      true,
      enableOrdersRef.current,
      seatingOffsetXRef.current,
      layoutRef.current?.seating,
      patienceBonus
    );
    const second = createInitialCustomer(
      1,
      stageLayoutRef.current,
      true,
      enableOrdersRef.current,
      seatingOffsetXRef.current,
      layoutRef.current?.seating,
      patienceBonus
    );
    second.phase = 'entering';
    second.order = null;
    simsRef.current = [first, second];
    setSnapshots(snapshotSims(simsRef.current));
  }, [orderResetKey]);

  // Process live matched drinks from MatchBoard against active customer orders
  const lastMatchSeqRef = useRef(0);
  useEffect(() => {
    if (!matchedDrinkEvent || matchedDrinkEvent.seq <= lastMatchSeqRef.current) return;
    lastMatchSeqRef.current = matchedDrinkEvent.seq;
    if (!enableOrdersRef.current) return;

    const sims = simsRef.current;
    if (!sims) return;

    const currentOrders = sims.map((s) => s.order);
    const { nextOrders, progressedSlots, fulfilledOrders } = applyMatchedDrinksToOrders(
      currentOrders,
      matchedDrinkEvent.counts
    );

    if (progressedSlots.length === 0) return;

    sims.forEach((sim, idx) => {
      sim.order = nextOrders[idx] ?? null;
      if (progressedSlots.includes(idx)) {
        sim.bubblePulseTimer = 0.42;
        if (sim.order?.status === 'active') {
          sim.reactDuration = 0.9;
          sim.reactTimer = 0.9;
          sim.reactIntensity = 2;
          sim.popupKind = 'heart';
          sim.popupColor = DRINKS[sim.order.drink].rimColor;
        }
      }
    });

    fulfilledOrders.forEach((order) => {
      const sim = sims[order.slotIndex];
      if (!sim) return;
      fulfilledCountRef.current += 1;
      const isGoldenTip = Boolean(goldenTipActiveRef.current);
      const heartsEarned = isGoldenTip ? 2 : 1;
      const reward = computeCustomerTipReward(fulfilledCountRef.current, {
        tipBonusPct: activeStatsRef.current?.tipBonusPct ?? 0,
        goldenMultiplier: isGoldenTip ? 2 : 1,
      });

      sim.reactDuration = 1.65;
      sim.reactTimer = 1.65;
      sim.reactIntensity = 4;
      sim.popupKind = 'tip';
      sim.popupColor = '#FFE07D';
      sim.tipLabel =
        reward.bonusMove > 0
          ? `+${reward.bonusScore} TIP! +${reward.bonusMove} MOVE +${heartsEarned}♥`
          : `+${reward.bonusScore} TIP! +${heartsEarned}♥`;
      sim.pauseTimer = 1.55; // Cheer joyfully at the counter before strolling out

      onOrderFulfilledRef.current?.({
        bonusScore: reward.bonusScore,
        bonusMove: reward.bonusMove,
        drink: order.drink,
        slotIndex: order.slotIndex,
        isGoldenTip,
        heartsEarned,
      });
    });

    setSnapshots(snapshotSims(sims));
  }, [matchedDrinkEvent]);

  // Trigger cheerful ambient reaction whenever general match/combo reactionSeq increments
  const lastSeqRef = useRef(reactionSeq);
  useEffect(() => {
    if (reactionSeq <= lastSeqRef.current) return;
    lastSeqRef.current = reactionSeq;
    const sims = simsRef.current;
    if (!sims) return;

    const popupKinds: PopupKind[] =
      reactionIntensity >= 3
        ? ['star', 'star', 'heart']
        : reactionIntensity === 2
          ? ['star', 'heart', 'steam']
          : ['heart', 'steam', 'star'];

    let changed = false;
    sims.forEach((sim, idx) => {
      if (sim.phase === 'waiting') return;
      if (sim.x < -20 || sim.x > 820) return;
      // Don't overwrite an active celebratory TIP popup!
      if (sim.popupKind === 'tip' && sim.reactTimer > 0.2) return;

      sim.reactDuration = 1.05 + Math.min(0.45, reactionIntensity * 0.12);
      sim.reactTimer = sim.reactDuration;
      sim.reactIntensity = Math.max(1, Math.min(4, reactionIntensity));
      sim.popupKind = popupKinds[(reactionSeq + idx) % popupKinds.length]!;
      sim.popupColor = reactionColor || '#F6BD60';
      if (sim.phase === 'paused' && !sim.order) {
        sim.pauseTimer = Math.max(sim.pauseTimer, 2.2);
      }
      changed = true;
    });

    if (changed) {
      setSnapshots(snapshotSims(sims));
    }
  }, [reactionSeq, reactionIntensity, reactionColor]);

  // Trigger visible NPC reaction when npcSignal increments (decor purchase, auto-brew pour, admire, pet)
  const lastNpcSignalSeqRef = useRef(npcSignal?.seq ?? 0);
  useEffect(() => {
    if (!npcSignal || npcSignal.seq <= lastNpcSignalSeqRef.current) return;
    lastNpcSignalSeqRef.current = npcSignal.seq;
    const sims = simsRef.current;
    if (!sims) return;

    const signalPopup: PopupKind =
      npcSignal.kind === 'purchase'
        ? 'star'
        : npcSignal.kind === 'autobrew'
          ? 'steam'
          : 'heart';
    const signalColor =
      npcSignal.kind === 'purchase'
        ? '#FFE07D'
        : npcSignal.kind === 'autobrew'
          ? '#FFE5A8'
          : '#FF8FAB';

    let changed = false;
    sims.forEach((sim, idx) => {
      if (sim.phase === 'waiting') return;
      if (sim.x < -20 || sim.x > 820) return;
      if (sim.popupKind === 'tip' && sim.reactTimer > 0.2) return;

      const useTipLabel =
        idx === 0 &&
        Boolean(npcSignal.label) &&
        (npcSignal.kind === 'purchase' ||
          npcSignal.kind === 'autobrew' ||
          npcSignal.kind === 'pet');

      sim.reactDuration = 1.35;
      sim.reactTimer = 1.35;
      sim.reactIntensity =
        npcSignal.kind === 'purchase' || npcSignal.kind === 'pet' ? 3 : 2;
      sim.popupKind = useTipLabel ? 'tip' : signalPopup;
      sim.popupColor = useTipLabel ? '#FFE07D' : signalColor;
      if (useTipLabel && npcSignal.label) {
        sim.tipLabel = npcSignal.label;
      }
      if (sim.phase === 'paused' && !sim.order) {
        sim.pauseTimer = Math.max(
          sim.pauseTimer,
          npcSignal.kind === 'pet' ? 2.8 : 2.6
        );
      }
      changed = true;
    });

    if (changed) {
      setSnapshots(snapshotSims(sims));
    }
  }, [npcSignal]);

  useImperativeHandle(ref, () => ({
    getVisibleGuests(): VisibleGuestPosition[] {
      const sims = simsRef.current;
      if (!sims) return [];
      return sims
        .filter((sim) => sim.phase !== 'waiting' && sim.x >= -10 && sim.x <= 810)
        .map((sim) => {
          const activeOrder =
            sim.order && sim.order.status === 'active' ? sim.order : null;
          const patienceRatio = activeOrder
            ? Math.max(0, Math.min(1, activeOrder.patience / activeOrder.maxPatience))
            : 1;
          return {
            slotIndex: sim.slotIndex,
            x: sim.x,
            y: sim.y,
            hasActiveOrder: Boolean(activeOrder),
            patienceRatio,
            phase: sim.phase as 'entering' | 'paused' | 'leaving',
          };
        });
    },
    cheerGuest(slotIndex: number, patienceBoostSec = 6): boolean {
      const sims = simsRef.current;
      if (!sims) return false;
      const sim = sims.find((s) => s.slotIndex === slotIndex);
      if (!sim || sim.phase === 'waiting' || sim.phase === 'leaving') return false;

      if (sim.order && sim.order.status === 'active') {
        sim.order = {
          ...sim.order,
          patience: Math.min(
            sim.order.maxPatience,
            sim.order.patience + patienceBoostSec
          ),
        };
        sim.bubblePulseTimer = 0.42;
      } else {
        sim.pauseTimer = Math.min(16, sim.pauseTimer + 3.5);
      }

      if (!(sim.popupKind === 'tip' && sim.reactTimer > 0.25)) {
        sim.popupKind = 'heart';
        sim.popupColor = '#FF8FAB';
        sim.reactDuration = 1.25;
        sim.reactTimer = 1.25;
        sim.reactIntensity = 2;
      }

      setSnapshots(snapshotSims(sims));
      return true;
    },
  }));

  // Fixed-rate clamped-dt animation loop mutating SVG DOM transforms & patience rings directly
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sims = simsRef.current;
      if (sims) {
        let discreteChanged = false;

        for (let i = 0; i < sims.length; i++) {
          const sim = sims[i]!;
          const wasPaused = sim.phase === 'paused';
          const wasReacting = sim.reactTimer > 0;

          if (sim.phase === 'waiting') {
            sim.waitTimer -= dt;
            if (sim.waitTimer <= 0) {
              const spot = pickSpotForSlot(
                sim.slotIndex,
                stageLayoutRef.current,
                seatingOffsetXRef.current,
                layoutRef.current?.seating
              );
              sim.appearance = createRandomAppearance(spot.scaleBoost);
              sim.x = spot.enterX;
              sim.y = spot.y;
              sim.targetX = spot.targetX;
              sim.exitX = spot.exitX;
              sim.facing = spot.targetX >= spot.enterX ? 1 : -1;
              sim.speed = 46 + Math.random() * 18;
              sim.pauseTimer = 6 + Math.random() * 5;
              sim.order = null;
              sim.tipLabel = '';
              sim.phase = 'entering';
              discreteChanged = true;
            }
          } else if (sim.phase === 'entering') {
            const dx = sim.targetX - sim.x;
            const step = sim.speed * dt;
            if (Math.abs(dx) <= step) {
              sim.x = sim.targetX;
              sim.phase = 'paused';
              sim.facing = sim.slotIndex === 0 ? -1 : 1;

              // Spawn a fresh optional bonus drink order when pausing at the counter during play
              if (enableOrdersRef.current) {
                const otherDrinks = sims
                  .filter((o) => o.slotIndex !== sim.slotIndex && o.order?.status === 'active')
                  .map((o) => o.order!.drink);
                const newOrder = createCustomerOrder(
                  sim.slotIndex,
                  nextOrderUid++,
                  otherDrinks,
                  Math.random,
                  { patienceBonusSec: activeStatsRef.current?.patienceBonusSec ?? 0 }
                );
                sim.order = newOrder;
                sim.pauseTimer = newOrder.maxPatience;
              } else {
                sim.order = null;
                const upgradedSeating =
                  Boolean(layoutRef.current?.seating && layoutRef.current.seating !== 'seat-stools');
                sim.pauseTimer = (upgradedSeating ? 7.5 : 6) + Math.random() * 4.5;
                if (sim.slotIndex === 1 && upgradedSeating && Math.random() < 0.75) {
                  sim.reactDuration = 1.15;
                  sim.reactTimer = 1.15;
                  sim.reactIntensity = 2;
                  sim.popupKind = 'heart';
                  sim.popupColor = '#FF8FAB';
                }
              }
              discreteChanged = true;
            } else {
              sim.facing = dx >= 0 ? 1 : -1;
              sim.x += Math.sign(dx) * step;
              sim.walkPhase += dt * 7.8;
            }
          } else if (sim.phase === 'paused') {
            sim.walkPhase += dt * 1.8;

            if (sim.order && sim.order.status === 'active') {
              const updated = tickOrderPatience(sim.order, dt);
              sim.order = updated;
              if (updated && updated.status === 'expired') {
                // Polite friendly wave before strolling out — never punishes the player!
                sim.popupKind = 'wave';
                sim.popupColor = '#F2D0A4';
                sim.reactDuration = 1.05;
                sim.reactTimer = 1.05;
                sim.reactIntensity = 1;
                sim.pauseTimer = 1.05;
                discreteChanged = true;
              }
            } else {
              sim.pauseTimer -= dt;
              if (sim.pauseTimer <= 0) {
                sim.order = null;
                sim.phase = 'leaving';
                sim.facing = sim.exitX >= sim.x ? 1 : -1;
                discreteChanged = true;
              }
            }
          } else if (sim.phase === 'leaving') {
            const dx = sim.exitX - sim.x;
            const step = sim.speed * 1.06 * dt;
            if (Math.abs(dx) <= step) {
              sim.x = sim.exitX;
              sim.phase = 'waiting';
              sim.waitTimer = 1.6 + Math.random() * 2.0;
              discreteChanged = true;
            } else {
              sim.facing = dx >= 0 ? 1 : -1;
              sim.x += Math.sign(dx) * step;
              sim.walkPhase += dt * 8.2;
            }
          }

          if (sim.reactTimer > 0) {
            sim.reactTimer = Math.max(0, sim.reactTimer - dt);
            if (sim.reactTimer === 0 && wasReacting) {
              discreteChanged = true;
            }
          }

          if (sim.bubblePulseTimer > 0) {
            sim.bubblePulseTimer = Math.max(0, sim.bubblePulseTimer - dt);
          }

          if (wasPaused !== (sim.phase === 'paused')) {
            discreteChanged = true;
          }

          // Apply transforms directly to SVG DOM nodes
          const rootEl = rootRefs.current[i];
          const bodyEl = bodyRefs.current[i];
          const legL = legLeftRefs.current[i];
          const legR = legRightRefs.current[i];
          const popEl = popupRefs.current[i];
          const bubbleEl = bubbleRefs.current[i];
          const ringEl = patienceRingRefs.current[i];

          if (rootEl) {
            const visible = sim.phase !== 'waiting';
            rootEl.style.opacity = visible ? '1' : '0';
            rootEl.setAttribute(
              'transform',
              `translate(${sim.x.toFixed(2)}, ${sim.y.toFixed(2)}) scale(${sim.appearance.scale.toFixed(3)})`
            );
          }

          const walking = sim.phase === 'entering' || sim.phase === 'leaving';
          const walkBob = prefersReduced
            ? 0
            : walking
              ? Math.abs(Math.sin(sim.walkPhase)) * -3.4
              : Math.sin(sim.walkPhase) * -0.9;

          let reactHop = 0;
          let reactScaleX = 1;
          let reactScaleY = 1;
          if (sim.reactTimer > 0 && !prefersReduced) {
            const progress = 1 - sim.reactTimer / sim.reactDuration;
            const bounce = Math.abs(Math.sin(progress * Math.PI * 2.5)) * (1 - progress * 0.55);
            const boost = sim.popupKind === 'tip' ? 14 : 6 + sim.reactIntensity * 3.0;
            reactHop = -bounce * boost;
            reactScaleY = 1 + bounce * 0.09;
            reactScaleX = 1 - bounce * 0.05;
          }

          if (bodyEl) {
            bodyEl.setAttribute(
              'transform',
              `translate(0, ${(walkBob + reactHop).toFixed(2)}) scale(${(sim.facing * reactScaleX).toFixed(3)}, ${reactScaleY.toFixed(3)})`
            );
          }

          const stride = walking && !prefersReduced ? Math.sin(sim.walkPhase) * 4.5 : 0;
          if (legL) legL.setAttribute('x2', (-4 + stride).toFixed(2));
          if (legR) legR.setAttribute('x2', (4 - stride).toFixed(2));

          // Update live patience ring stroke directly at 60fps
          if (ringEl && sim.order && sim.order.status === 'active') {
            const ratio = Math.max(0, Math.min(1, sim.order.patience / sim.order.maxPatience));
            ringEl.setAttribute(
              'stroke-dashoffset',
              (PATIENCE_RING_CIRC * (1 - ratio)).toFixed(2)
            );
            ringEl.setAttribute(
              'stroke',
              ratio > 0.5 ? '#2EAD6B' : ratio > 0.25 ? '#F5A623' : '#EB5757'
            );
          }

          if (bubbleEl) {
            const pulse =
              sim.bubblePulseTimer > 0 && !prefersReduced
                ? 1 + Math.sin((sim.bubblePulseTimer / 0.42) * Math.PI) * 0.16
                : 1;
            const bob = prefersReduced ? 0 : Math.sin(sim.walkPhase * 1.1) * 1.6;
            bubbleEl.setAttribute(
              'transform',
              `translate(0, ${(-92 + bob).toFixed(2)}) scale(${pulse.toFixed(3)})`
            );
          }

          if (popEl) {
            if (sim.reactTimer > 0) {
              const p = 1 - sim.reactTimer / sim.reactDuration;
              const isTip = sim.popupKind === 'tip';
              const baseRise = isTip ? -28 : -16;
              const travel = isTip ? 34 : 20 + sim.reactIntensity * 4;
              const rise = baseRise - p * travel;
              const popScale =
                p < 0.18
                  ? 0.6 + (p / 0.18) * (isTip ? 0.55 : 0.52 + sim.reactIntensity * 0.08)
                  : (isTip ? 1.15 : 1.08 + sim.reactIntensity * 0.06) - p * 0.16;
              const popAlpha = p > 0.76 ? Math.max(0, 1 - (p - 0.76) / 0.24) : 1;
              popEl.style.opacity = popAlpha.toFixed(3);
              popEl.setAttribute(
                'transform',
                `translate(0, ${rise.toFixed(2)}) scale(${popScale.toFixed(3)})`
              );
            } else {
              popEl.style.opacity = '0';
            }
          }
        }

        if (discreteChanged) {
          setSnapshots(snapshotSims(sims));
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <g
      data-testid="cafe-customers-layer"
      aria-hidden="true"
      style={{ pointerEvents: 'none' }}
    >
      {snapshots.map((entry, idx) => {
        const a = entry.appearance;
        const activeOrder =
          entry.order && entry.order.status === 'active' ? entry.order : null;
        const drinkInfo = activeOrder
          ? levelId !== undefined
            ? getDrinkMetaForLevel(levelId, activeOrder.drink)
            : DRINKS[activeOrder.drink]
          : null;
        const tipPreviewScore = computeCustomerTipReward(1, {
          tipBonusPct: activeStats?.tipBonusPct ?? 0,
          goldenMultiplier: goldenTipActive ? 2 : 1,
        }).bonusScore;

        return (
          <g
            key={idx}
            ref={(el) => {
              rootRefs.current[idx] = el;
            }}
            data-testid={`cafe-customer-${idx}`}
          >
            {/* Soft studio floor contact shadow */}
            <ellipse cx="0" cy="4" rx="18" ry="5" fill="#120905" fillOpacity="0.34" />

            {/* Articulated Customer Body (flipped by facing direction) */}
            <g
              ref={(el) => {
                bodyRefs.current[idx] = el;
              }}
            >
              {/* Legs */}
              <line
                ref={(el) => {
                  legLeftRefs.current[idx] = el;
                }}
                x1="-4"
                y1="-14"
                x2="-4"
                y2="2"
                stroke={a.pantsColor}
                strokeWidth="4.6"
                strokeLinecap="round"
              />
              <line
                ref={(el) => {
                  legRightRefs.current[idx] = el;
                }}
                x1="4"
                y1="-14"
                x2="4"
                y2="2"
                stroke={a.pantsColor}
                strokeWidth="4.6"
                strokeLinecap="round"
              />

              {/* Back Hair (for long / curly styles) */}
              {a.hairStyle === 'long' && (
                <path
                  d="M-12 -52 C-15 -42 -15 -31 -10 -26 L10 -26 C15 -31 15 -42 12 -52 Z"
                  fill={a.hairColor}
                  stroke="#1B110C"
                  strokeWidth="1.4"
                />
              )}
              {a.hairStyle === 'curly' && (
                <g fill={a.hairColor} stroke="#1B110C" strokeWidth="1.2">
                  <circle cx="-11" cy="-53" r="6" />
                  <circle cx="11" cy="-53" r="6" />
                  <circle cx="-6" cy="-60" r="6.5" />
                  <circle cx="6" cy="-60" r="6.5" />
                  <circle cx="0" cy="-62" r="6.5" />
                </g>
              )}

              {/* Cozy Torso / Jacket / Sweater */}
              <path
                d="M-12 -39 C-13 -42 -8 -45 0 -45 C8 -45 13 -42 12 -39 L14 -14 C14 -12 10 -11 0 -11 C-10 -11 -14 -12 -14 -14 Z"
                fill={a.outfitColor}
                stroke="#1C120D"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* Collar / Cardigan inner tee */}
              <path d="M-4 -44 L0 -36 L4 -44 Z" fill={a.outfitAccent} />

              {/* Optional Café Apron */}
              {a.hasApron && (
                <path
                  d="M-9 -34 L9 -34 L10 -13 L-10 -13 Z"
                  fill="#F3E5CE"
                  stroke="#4B301E"
                  strokeWidth="1.3"
                />
              )}

              {/* Optional Knitted Scarf */}
              {a.scarfColor && (
                <g>
                  <rect
                    x="-11"
                    y="-45.5"
                    width="22"
                    height="5.5"
                    rx="2.6"
                    fill={a.scarfColor}
                    stroke="#1F120C"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M4 -41 L8 -30 L3 -29 L0 -41 Z"
                    fill={a.scarfColor}
                    stroke="#1F120C"
                    strokeWidth="1.1"
                  />
                </g>
              )}

              {/* Head */}
              <circle
                cx="0"
                cy="-53"
                r="10.5"
                fill={a.skin}
                stroke="#22150E"
                strokeWidth="1.7"
              />

              {/* Rosy Cheeks */}
              <circle
                cx="-4.5"
                cy="-50.5"
                r={entry.reacting ? 2.4 : 1.7}
                fill="#F0838F"
                fillOpacity={entry.reacting ? 0.72 : 0.36}
              />
              <circle
                cx="5.5"
                cy="-50.5"
                r={entry.reacting ? 2.4 : 1.7}
                fill="#F0838F"
                fillOpacity={entry.reacting ? 0.72 : 0.36}
              />

              {/* Eyes & Expression */}
              {entry.reacting ? (
                <g fill="none" stroke="#1E120C" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M-5 -54.5 Q-3 -57 -1 -54.5" />
                  <path d="M3 -54.5 Q5 -57 7 -54.5" />
                  <path d="M-2.2 -49 Q1.2 -45.5 4.8 -49" />
                </g>
              ) : (
                <g>
                  <circle cx="-3" cy="-54.5" r="1.35" fill="#1E120C" />
                  <circle cx="4.8" cy="-54.5" r="1.35" fill="#1E120C" />
                  <path
                    d="M-1 -49.5 Q1.5 -47.5 4 -49.5"
                    fill="none"
                    stroke="#1E120C"
                    strokeWidth="1.35"
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* Optional Round Glasses */}
              {a.hasGlasses && (
                <g fill="none" stroke="#36241B" strokeWidth="1.2">
                  <circle cx="-3" cy="-54.5" r="3.1" />
                  <circle cx="4.8" cy="-54.5" r="3.1" />
                  <line x1="0.1" y1="-54.5" x2="1.7" y2="-54.5" />
                </g>
              )}

              {/* Front Hair Bangs / Crown */}
              {a.hairStyle === 'bun' && (
                <circle
                  cx="-5"
                  cy="-65.5"
                  r="4.8"
                  fill={a.hairColor}
                  stroke="#1B110C"
                  strokeWidth="1.3"
                />
              )}
              {a.hairStyle === 'bob' && (
                <path
                  d="M-11 -52 C-12 -64 11 -66 11 -52 C11 -56 5 -58 -2 -58 C-7 -58 -10 -55 -11 -52 Z"
                  fill={a.hairColor}
                  stroke="#1B110C"
                  strokeWidth="1.3"
                />
              )}
              {(a.hairStyle === 'short' || a.hairStyle === 'bun' || a.hairStyle === 'long') && (
                <path
                  d="M-10.5 -55 C-10 -65 9 -66 10.5 -56 C6 -60 -4 -60 -10.5 -55 Z"
                  fill={a.hairColor}
                  stroke="#1B110C"
                  strokeWidth="1.3"
                />
              )}

              {/* Optional Cozy Hat */}
              {a.hatStyle === 'beanie' && (
                <g>
                  <path
                    d="M-10.5 -59 C-9 -69 9 -69 10.5 -59 Z"
                    fill={a.hatColor}
                    stroke="#1C110B"
                    strokeWidth="1.4"
                  />
                  <rect
                    x="-11.5"
                    y="-61"
                    width="23"
                    height="4.2"
                    rx="2"
                    fill={a.hatColor}
                    stroke="#1C110B"
                    strokeWidth="1.2"
                  />
                  <circle cx="0" cy="-68.5" r="2.8" fill="#FAF3E6" stroke="#1C110B" strokeWidth="1" />
                </g>
              )}
              {a.hatStyle === 'beret' && (
                <path
                  d="M-12 -60 C-13 -68 7 -70 12 -61 C7 -59 -6 -58 -12 -60 Z"
                  fill={a.hatColor}
                  stroke="#1C110B"
                  strokeWidth="1.4"
                />
              )}

              {/* Front Arm + Tiny Coffee Cup or Café Menu when paused */}
              {entry.holdingProp ? (
                <g>
                  <path
                    d="M8 -36 Q15 -31 15 -26"
                    fill="none"
                    stroke={a.outfitColor}
                    strokeWidth="4.4"
                    strokeLinecap="round"
                  />
                  {a.prop === 'cup' ? (
                    <g transform="translate(15, -28)">
                      <path
                        d="M-3.5 0 L3.5 0 L2.6 8.5 L-2.6 8.5 Z"
                        fill={a.cupColor}
                        stroke="#24150D"
                        strokeWidth="1.2"
                      />
                      <rect
                        x="-4.2"
                        y="-1.8"
                        width="8.4"
                        height="2.2"
                        rx="1"
                        fill="#FFFDF8"
                        stroke="#24150D"
                        strokeWidth="1"
                      />
                      <path
                        className="animate-steam"
                        d="M0 -3.5 Q-2 -7 1 -10.5"
                        fill="none"
                        stroke="#FFF4E0"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                      />
                    </g>
                  ) : (
                    <g transform="translate(13, -31) rotate(-10)">
                      <rect
                        x="0"
                        y="0"
                        width="8.5"
                        height="11"
                        rx="1.2"
                        fill="#FAF1DF"
                        stroke="#4F301D"
                        strokeWidth="1.2"
                      />
                      <line x1="2" y1="3.5" x2="6.5" y2="3.5" stroke="#8C5D3B" strokeWidth="1" />
                      <line x1="2" y1="6.5" x2="6.5" y2="6.5" stroke="#8C5D3B" strokeWidth="1" />
                    </g>
                  )}
                </g>
              ) : (
                <path
                  d="M8 -36 Q12 -27 10 -20"
                  fill="none"
                  stroke={a.outfitColor}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
              )}
            </g>

            {/* ==================== LIVE CUSTOMER BONUS DRINK ORDER SPEECH BUBBLE ==================== */}
            {activeOrder && drinkInfo && (
              <g
                ref={(el) => {
                  bubbleRefs.current[idx] = el;
                }}
                transform="translate(0, -92)"
                data-testid="customer-order-bubble"
                data-customer-order-slot={idx}
                data-customer-order-drink={activeOrder.drink}
                data-customer-order-progress={`${activeOrder.progress}/${activeOrder.required}`}
              >
                {/* Crisp Cream Speech Bubble + Pointer Tail */}
                <path
                  d="M-34 -22 H34 A11 11 0 0 1 45 -11 V11 A11 11 0 0 1 34 22 H7 L0 30 L-7 22 H-34 A11 11 0 0 1 -45 11 V-11 A11 11 0 0 1 -34 -22 Z"
                  fill="#FFF9EE"
                  fillOpacity="0.96"
                  stroke="#3A2214"
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />

                {/* Patience Ring Track + Live Shrinking Arc around Drink Icon */}
                <g transform="translate(-18, 0)">
                  <circle
                    cx="0"
                    cy="0"
                    r={PATIENCE_RING_R}
                    fill="#F2E4CE"
                    stroke="#D9C3A3"
                    strokeWidth="3"
                  />
                  <circle
                    ref={(el) => {
                      patienceRingRefs.current[idx] = el;
                    }}
                    cx="0"
                    cy="0"
                    r={PATIENCE_RING_R}
                    fill="none"
                    stroke="#2EAD6B"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeDasharray={PATIENCE_RING_CIRC.toFixed(2)}
                    strokeDashoffset="0"
                    transform="rotate(-90)"
                  />
                  <image
                    href={drinkInfo.dataUri}
                    x="-12.5"
                    y="-12.5"
                    width="25"
                    height="25"
                    preserveAspectRatio="xMidYMid meet"
                  />
                </g>

                {/* Live X/Y Order Count + Tiny Bonus Hint */}
                <text
                  x="21"
                  y="3"
                  textAnchor="middle"
                  fill="#24150D"
                  fontSize="13.5"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                >
                  {activeOrder.progress}/{activeOrder.required}
                </text>
                <text
                  x="21"
                  y="14.5"
                  textAnchor="middle"
                  fill="#A6601A"
                  fontSize="7.4"
                  fontWeight="800"
                  letterSpacing="0.4"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  +{tipPreviewScore} TIP
                </text>
              </g>
            )}

            {/* Floating Combo Reaction / Celebratory +500 TIP! / Polite Wave Popup */}
            <g
              ref={(el) => {
                popupRefs.current[idx] = el;
              }}
              style={{ opacity: 0 }}
            >
              {entry.popupKind === 'tip' ? (() => {
                const tipText = entry.tipLabel || '+500 TIP!';
                const tipW = Math.max(88, Math.round(tipText.length * 6.8 + 22));
                const halfW = tipW / 2;
                return (
                  <g
                    transform="translate(0, -86)"
                    data-testid="customer-tip-popup"
                  >
                    <rect
                      x={-halfW}
                      y="-15"
                      width={tipW}
                      height="28"
                      rx="14"
                      fill="#25140A"
                      fillOpacity="0.94"
                      stroke="#FFD859"
                      strokeWidth="2.2"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fill="#FFE88A"
                      fontSize="11"
                      fontWeight="800"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {tipText}
                    </text>
                    {/* Golden stars + heart celebration */}
                    <path
                      transform={`translate(${(-halfW + 1).toFixed(1)}, 0)`}
                      d="M-3 -12 L-1 -7 L4 -6.5 L0 -3 L1 2 L-3 -0.8 L-7 2 L-6 -3 L-10 -6.5 L-5 -7 Z"
                      fill="#FFD859"
                    />
                    <path
                      transform={`translate(${(halfW - 1).toFixed(1)}, 0)`}
                      d="M2 -8 C-2 -11 -4 -14 -1 -16 C0.5 -17 2 -15.5 2 -14.2 C2 -15.5 3.5 -17 5 -16 C8 -14 6 -11 2 -8 Z"
                      fill="#FF6B93"
                    />
                  </g>
                );
              })() : entry.popupKind === 'wave' ? (
                <g transform="translate(0, -76)">
                  <rect
                    x="-22"
                    y="-11"
                    width="44"
                    height="20"
                    rx="10"
                    fill="#FFF7E8"
                    fillOpacity="0.94"
                    stroke="#6B472E"
                    strokeWidth="1.5"
                  />
                  <text
                    x="0"
                    y="2.5"
                    textAnchor="middle"
                    fill="#4A2D1A"
                    fontSize="9.5"
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    See ya!
                  </text>
                </g>
              ) : (
                <g transform={`translate(0, ${activeOrder ? -124 : -68})`}>
                  <circle
                    cx="0"
                    cy="0"
                    r={entry.reactIntensity >= 3 ? 13 : 10.5}
                    fill="#24150D"
                    fillOpacity="0.88"
                    stroke={entry.popupColor}
                    strokeWidth="1.8"
                  />
                  {entry.popupKind === 'heart' && (
                    <path
                      d="M0 4.8 C-4.8 1.5 -6.5 -2.2 -3.4 -4.5 C-1.6 -5.8 0 -4.2 0 -2.8 C0 -4.2 1.6 -5.8 3.4 -4.5 C6.5 -2.2 4.8 1.5 0 4.8 Z"
                      fill="#FF6B93"
                      stroke="#FFF0F5"
                      strokeWidth="0.7"
                    />
                  )}
                  {entry.popupKind === 'star' && (
                    <path
                      d="M0 -6.4 L1.8 -2.1 L6.4 -1.7 L2.9 1.4 L4 6 L0 3.5 L-4 6 L-2.9 1.4 L-6.4 -1.7 L-1.8 -2.1 Z"
                      fill="#FFD859"
                      stroke="#FFF9DF"
                      strokeWidth="0.7"
                    />
                  )}
                  {entry.popupKind === 'steam' && (
                    <g fill="none" stroke="#FFE5A8" strokeWidth="1.7" strokeLinecap="round">
                      <path d="M-3 4.5 Q-5.5 0.5 -2.5 -3.5" />
                      <path d="M1.5 5 Q-1 0.5 2 -4" />
                      <path d="M5 3.5 Q3 0 5.2 -2.5" strokeWidth="1.3" />
                    </g>
                  )}
                  {entry.reactIntensity >= 2 && (
                    <g fill="#FFE89C">
                      <circle cx="-13" cy="-8" r="2.1" />
                      <circle cx="13.5" cy="-6" r="1.8" />
                    </g>
                  )}
                </g>
              )}
            </g>
          </g>
        );
      })}
    </g>
  );
});
