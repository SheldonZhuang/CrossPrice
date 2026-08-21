import { test } from 'node:test';
import assert from 'node:assert';
import { buildFallbackResult } from '../src/scrapers/fallback.js';

test('buildFallbackResult 生成搜索链接并标记未知置信度', () => {
  const r = buildFallbackResult('walmart', 'Boiron Camilia');
  assert.ok(r.link.includes('walmart.com'));
  assert.ok(r.link.includes('Boiron'));
  assert.equal(r.available, true);
  assert.equal(r.confidence, 'unknown');
  assert.equal(r.allFeesIncluded, false);
});

test('buildFallbackResult taobao 测试 - shipsInternational varies 映射到 null', () => {
  const r = buildFallbackResult('taobao', '测试');
  assert.equal(r.shipsToDest, null);
  assert.equal(r.currency, 'CNY');
  assert.equal(r.manual, true);
});

test('buildFallbackResult walmart - shipsInternational false 映射到 false', () => {
  const r = buildFallbackResult('walmart', 'x');
  assert.equal(r.shipsToDest, false);
});
