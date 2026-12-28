import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMatchedDrinksToOrders,
  computeCustomerTipReward,
  createCustomerOrder,
  CUSTOMER_TIP_SCORE,
  tickOrderPatience,
} from './customerOrders';

test('customer order creation picks valid drink, 3-4 count, and generous patience', () => {
  const order = createCustomerOrder(0, 1, ['matcha'], () => 0.2);
  assert.notEqual(order.drink, 'matcha');
  assert.ok(order.required === 3 || order.required === 4);
  assert.ok(order.maxPatience >= 30 && order.maxPatience <= 36);
  assert.equal(order.progress, 0);
  assert.equal(order.status, 'active');
});

test('matching requested drinks increments order progress and triggers fulfillment', () => {
  const orderA = { ...createCustomerOrder(0, 1, [], () => 0.1), drink: 'berry' as const, required: 4 };
  const orderB = { ...createCustomerOrder(1, 2, [], () => 0.1), drink: 'caramel' as const, required: 3 };

  const step1 = applyMatchedDrinksToOrders([orderA, orderB], { berry: 3 });
  assert.equal(step1.nextOrders[0]?.progress, 3);
  assert.equal(step1.nextOrders[0]?.status, 'active');
  assert.equal(step1.nextOrders[1]?.progress, 0);
  assert.deepEqual(step1.progressedSlots, [0]);
  assert.equal(step1.fulfilledOrders.length, 0);

  const step2 = applyMatchedDrinksToOrders(step1.nextOrders, { berry: 2 });
  assert.equal(step2.nextOrders[0]?.progress, 4);
  assert.equal(step2.nextOrders[0]?.status, 'fulfilled');
  assert.equal(step2.fulfilledOrders.length, 1);
  assert.equal(step2.fulfilledOrders[0]?.orderId, 1);
});

test('patience timer expires gracefully without crashing and tip reward grants +500 score and +1 move every 2nd order', () => {
  const order = { ...createCustomerOrder(0, 10, [], () => 0.5), patience: 2, maxPatience: 32 };
  const mid = tickOrderPatience(order, 1.2);
  assert.equal(mid?.status, 'active');
  assert.ok(mid && mid.patience > 0.7 && mid.patience < 0.9);

  const expired = tickOrderPatience(mid, 1.5);
  assert.equal(expired?.status, 'expired');
  assert.equal(expired?.patience, 0);

  const tip1 = computeCustomerTipReward(1);
  assert.equal(tip1.bonusScore, CUSTOMER_TIP_SCORE);
  assert.equal(tip1.bonusMove, 0);

  const tip2 = computeCustomerTipReward(2);
  assert.equal(tip2.bonusScore, CUSTOMER_TIP_SCORE);
  assert.equal(tip2.bonusMove, 1);

  const tip3 = computeCustomerTipReward(3);
  assert.equal(tip3.bonusMove, 0);

  const tip4 = computeCustomerTipReward(4);
  assert.equal(tip4.bonusMove, 1);
});
