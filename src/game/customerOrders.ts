import { DRINK_TYPES } from '../data/drinks';
import type { DrinkType } from '../types/game';

export type CustomerOrderStatus = 'active' | 'fulfilled' | 'expired';

export interface CustomerOrder {
  orderId: number;
  slotIndex: number;
  drink: DrinkType;
  required: number;
  progress: number;
  patience: number;
  maxPatience: number;
  status: CustomerOrderStatus;
}

export interface TipReward {
  bonusScore: number;
  bonusMove: number;
}

export const CUSTOMER_TIP_SCORE = 500;
export const TIPS_PER_BONUS_MOVE = 2;

/**
 * Create a lightweight, optional customer drink side-order.
 * Generous patience (30-36s) and modest count (3-4) so it always feels rewarding, never stressful.
 */
export function createCustomerOrder(
  slotIndex: number,
  orderId: number,
  excludeDrinks: DrinkType[] = [],
  rng: () => number = Math.random,
  options?: { patienceBonusSec?: number }
): CustomerOrder {
  const available = DRINK_TYPES.filter((d) => !excludeDrinks.includes(d));
  const pool = available.length > 0 ? available : DRINK_TYPES;
  const drink = pool[Math.floor(rng() * pool.length)] ?? DRINK_TYPES[0];
  const required = rng() < 0.55 ? 3 : 4;
  const bonusSec = Math.max(0, Math.round(options?.patienceBonusSec ?? 0));
  const maxPatience = 30 + Math.round(rng() * 6) + bonusSec; // 30s - 36s generous timer + decor bonus

  return {
    orderId,
    slotIndex,
    drink,
    required,
    progress: 0,
    patience: maxPatience,
    maxPatience,
    status: 'active',
  };
}

/**
 * Apply a batch of matched drinks from the Match-3 board to active customer orders.
 * Each matched drink increments all active customer orders requesting that drink (capped at required).
 */
export function applyMatchedDrinksToOrders(
  orders: Array<CustomerOrder | null>,
  matchedCounts: Partial<Record<DrinkType, number>>
): {
  nextOrders: Array<CustomerOrder | null>;
  progressedSlots: number[];
  fulfilledOrders: CustomerOrder[];
} {
  const progressedSlots: number[] = [];
  const fulfilledOrders: CustomerOrder[] = [];

  const nextOrders = orders.map((order) => {
    if (!order || order.status !== 'active') return order;
    const delta = matchedCounts[order.drink] ?? 0;
    if (delta <= 0) return order;

    const nextProgress = Math.min(order.required, order.progress + delta);
    const completed = nextProgress >= order.required;
    const updated: CustomerOrder = {
      ...order,
      progress: nextProgress,
      status: completed ? 'fulfilled' : 'active',
    };

    progressedSlots.push(order.slotIndex);
    if (completed) {
      fulfilledOrders.push(updated);
    }
    return updated;
  });

  return { nextOrders, progressedSlots, fulfilledOrders };
}

/**
 * Advance patience timers on active orders by dt seconds.
 * Unfulfilled orders whose patience reaches 0 transition cleanly to 'expired'.
 */
export function tickOrderPatience(
  order: CustomerOrder | null,
  dt: number
): CustomerOrder | null {
  if (!order || order.status !== 'active') return order;
  const nextPatience = Math.max(0, order.patience - dt);
  if (nextPatience <= 0) {
    return { ...order, patience: 0, status: 'expired' };
  }
  return { ...order, patience: nextPatience };
}

/**
 * Compute tip reward for the Nth fulfilled customer order in a shift (1-indexed).
 * Every order awards +500 Bonus Score; every 2nd fulfilled order grants +1 Bonus Move.
 */
export function computeCustomerTipReward(
  fulfilledCountInShift: number,
  options?: { tipBonusPct?: number; goldenMultiplier?: number }
): TipReward {
  const safeCount = Math.max(1, Math.floor(fulfilledCountInShift));
  const tipBonusPct = Math.max(0, options?.tipBonusPct ?? 0);
  const goldenMultiplier = Math.max(1, options?.goldenMultiplier ?? 1);
  const bonusScore = Math.round(
    CUSTOMER_TIP_SCORE * (1 + tipBonusPct / 100) * goldenMultiplier
  );
  return {
    bonusScore,
    bonusMove: safeCount % TIPS_PER_BONUS_MOVE === 0 ? 1 : 0,
  };
}
