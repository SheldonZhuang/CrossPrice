import { test } from 'node:test';
import assert from 'node:assert';
import { CONFIDENCE, buildResult, computeTotal, toUSD, CURRENCY_TO_USD } from '../src/models/result.js';

test('buildResult 生成默认字段', () => {
  const r = buildResult({ platform: 'Amazon', title: 'Camilia', price: 11.97, currency: 'USD', link: 'https://x' });
  assert.equal(r.confidence, CONFIDENCE.UNKNOWN);
  assert.equal(r.allFeesIncluded, false);
  assert.equal(r.shipsToDest, null);
  assert.equal(r.deliveryToDoor, null);
});

test('computeTotal 换算 USD 并加运费', () => {
  const r = { price: 80, currency: 'HKD', shipping: 0, tax: 0 };
  const t = computeTotal(r, 'USD');
  assert.ok(Math.abs(t - 80 / CURRENCY_TO_USD.HKD) < 0.01);
});

test('computeTotal 未知货币返回 null', () => {
  const t = computeTotal({ price: 10, currency: 'XXX', shipping: 0, tax: 0 }, 'USD');
  assert.equal(t, null);
});

test('toUSD(0, USD) 返回 0', () => {
  const r = toUSD(0, 'USD');
  assert.equal(r, 0);
});

