import { test } from 'node:test';
import assert from 'node:assert';
import { parseIherbSearchResults } from '../src/scrapers/iherb.js';

const html = `
<div class="product-cell-container">
  <a class="product-link" href="https://www.iherb.com/pr/boiron-camilia-teething-relief-1-month-30-doses/39797">
    Boiron Camilia Teething Relief 30 doses
  </a>
  <div class="price">$11.15</div>
</div>`;

test('parseIherbSearchResults 提取商品', () => {
  const items = parseIherbSearchResults(html);
  assert.equal(items.length, 1);
  assert.equal(items[0].price, 11.15);
  assert.ok(items[0].link.includes('39797'));
});

// iHerb 页面同一商品会渲染两次（移动端+桌面端），需按链接去重；无价块应跳过
const dupHtml = `
<div class="product-cell-container">
  <a href="https://www.iherb.com/pr/california-gold-nutrition-vitamin-c/12345?rec=search">
    <span>California Gold Vitamin C</span>
  </a>
  <div class="price">$7.50</div>
</div>
<div class="product-cell-container">
  <a href="https://www.iherb.com/pr/california-gold-nutrition-vitamin-c/12345?rec=home">
    <span>California Gold Vitamin C</span>
  </a>
  <div class="price">$7.50</div>
</div>
<div class="product-cell-container">
  <a href="https://www.iherb.com/pr/no-price-item/99999">No Price Item</a>
  <div>Out of stock</div>
</div>`;

test('parseIherbSearchResults 按链接去重并跳过无价商品', () => {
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
