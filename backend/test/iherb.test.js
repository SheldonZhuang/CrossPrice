import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { parseIherbSearchResults } from '../src/scrapers/iherb.js';

// 真实结构：价格/库存/标题都在商品链接的 data 属性上
const html = `
<a href="https://www.iherb.com/pr/boiron-camilia-teething-relief-1-month-30-doses/39797" class="absolute-link product-link" data-ga-discount-price="11.15" data-ga-is-out-of-stock="False" data-sponsored="False" data-ga-product-position="1" title="布瓦宏, Camilia®，出牙缓解，30 剂"></a>
<a class="stars scroll-to" href="https://www.iherb.com/pr/boiron-camilia-teething-relief-1-month-30-doses/39797" title="4.8/5 - 45,116 评价"></a>`;

test('parseIherbSearchResults 提取商品', () => {
  const items = parseIherbSearchResults(html);
  assert.equal(items.length, 1);
  assert.equal(items[0].price, 11.15);
  assert.ok(items[0].link.includes('39797'));
});

// 同一商品渲染多份（不同查询串）需按链接去重；缺货与赞助位应跳过
const dupHtml = `
<a href="https://www.iherb.com/pr/california-gold-nutrition-vitamin-c/12345?rec=search" data-ga-discount-price="7.50" data-ga-is-out-of-stock="False" data-sponsored="False" title="California Gold Vitamin C"></a>
<a href="https://www.iherb.com/pr/california-gold-nutrition-vitamin-c/12345?rec=home" data-ga-discount-price="7.50" data-ga-is-out-of-stock="False" data-sponsored="False" title="California Gold Vitamin C"></a>
<a href="https://www.iherb.com/pr/out-of-stock-item/99999" data-ga-discount-price="9.99" data-ga-is-out-of-stock="True" data-sponsored="False" title="Out Of Stock Item"></a>
<a href="https://www.iherb.com/pr/sponsored-item/88888" data-ga-discount-price="6.66" data-ga-is-out-of-stock="False" data-sponsored="True" title="Sponsored Item"></a>`;

test('parseIherbSearchResults 按链接去重并跳过缺货/赞助商品', () => {
  const items = parseIherbSearchResults(dupHtml);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'California Gold Vitamin C');
  assert.equal(items[0].price, 7.5);
  assert.equal(items[0].link, 'https://www.iherb.com/pr/california-gold-nutrition-vitamin-c/12345'); // 去掉查询串
});

test('parseIherbSearchResults 空页面返回空数组', () => {
  assert.deepEqual(parseIherbSearchResults(''), []);
  assert.deepEqual(parseIherbSearchResults('<html><body>No results</body></html>'), []);
});

// 真实抓取的搜索页快照（Boiron Camilia 30 doses）
test('parseIherbSearchResults 解析真实搜索页快照', () => {
  const live = fs.readFileSync(new URL('./fixtures-iherb-live.html', import.meta.url), 'utf8');
  const items = parseIherbSearchResults(live);
  assert.ok(items.length >= 1);
  assert.equal(items[0].price, 11.15);
  assert.ok(items[0].link.includes('/pr/'));
  assert.ok(items[0].link.includes('39797'));
});
