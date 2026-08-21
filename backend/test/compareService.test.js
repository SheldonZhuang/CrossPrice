import { test } from 'node:test';
import assert from 'node:assert';
import { CompareService } from '../src/services/compareService.js';

test('findBestDeal 按 totalUSD 排序，无法换算的排最后', () => {
  const svc = new CompareService();
  const results = [
    { platform: 'A', totalUSD: 30 },
    { platform: 'B', totalUSD: 12 },
    { platform: 'C', totalUSD: null },
    { platform: 'D', totalUSD: 20 }
  ];
  const sorted = svc.sortByTotal(results);
  assert.equal(sorted[0].platform, 'B');
  assert.equal(sorted[sorted.length - 1].platform, 'C');
});

test('computeTotalUSD 正确加总 price+shipping+tax', () => {
  const svc = new CompareService();
  const r = { price: 10, currency: 'USD', shipping: 5, tax: 1 };
  const total = svc.computeTotalUSD(r);
  assert.equal(total, 16);
});

test('computeTotalUSD 未知货币返回 null', () => {
  const svc = new CompareService();
  const r = { price: 10, currency: 'XXX', shipping: 0, tax: 0 };
  assert.equal(svc.computeTotalUSD(r), null);
});
