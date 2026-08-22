import { test } from 'node:test';
import assert from 'node:assert';
import { parseOgTitle } from '../src/services/productTitle.js';

test('parseOgTitle 提取 og:title', () => {
  const html = '<html><head><meta property="og:title" content="【法國製】Boiron Camilia 嬰兒出牙舒緩劑 | HKTVmall"></head></html>';
  assert.equal(parseOgTitle(html), '【法國製】Boiron Camilia 嬰兒出牙舒緩劑 | HKTVmall');
});

test('parseOgTitle 缺 og:title 回退 <title>', () => {
  const html = '<html><head><title>Boiron Camilia - HKTVmall</title></head></html>';
  assert.equal(parseOgTitle(html), 'Boiron Camilia - HKTVmall');
});

test('parseOgTitle 无标题返回空串', () => {
  assert.equal(parseOgTitle('<html><body>no title</body></html>'), '');
});
