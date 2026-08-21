import { test } from 'node:test';
import assert from 'node:assert';
import { parseAmazonSearchResults, checkAmazonShipsToDest } from '../src/scrapers/amazon.js';

const searchHtml = `
<html><body>
<div data-component-type="s-search-result">
  <h2><a href="https://www.amazon.com/dp/B005KG7U16"><span>Boiron Camilia Teething 30 doses</span></a></h2>
  <span class="a-price"><span class="a-offscreen">$11.97</span></span>
</div>
</body></html>`;

const noShipHtml = '<html><body>This item cannot be shipped to your selected delivery location. Please choose a different delivery location</body></html>';

test('parseAmazonSearchResults 提取标题价格链接', () => {
  const items = parseAmazonSearchResults(searchHtml);
  assert.equal(items.length, 1);
  assert.equal(items[0].price, 11.97);
  assert.ok(items[0].link.includes('B005KG7U16'));
});

test('checkAmazonShipsToDest 识别不可直邮文案', () => {
  assert.equal(checkAmazonShipsToDest(noShipHtml), false);
  assert.equal(checkAmazonShipsToDest('<html>In Stock. Ships to Hong Kong.</html>'), true);
});

// 新版结构：a > h2 > span
const newStructureHtml = `
<div data-component-type="s-search-result">
  <a href="/Boiron-Camilia/dp/B00XYZ1234/ref=sr_1_1?keywords=camilia&amp;qid=1"><h2 class="a-size-medium"><span>Camilia New Layout 15 doses</span></h2></a>
  <span class="a-price"><span class="a-offscreen">$8.49</span></span>
</div>`;

test('parseAmazonSearchResults 兼容新版 a>h2>span 结构并清理链接', () => {
  const items = parseAmazonSearchResults(newStructureHtml);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Camilia New Layout 15 doses');
  assert.equal(items[0].price, 8.49);
  assert.equal(items[0].link, '/Boiron-Camilia/dp/B00XYZ1234'); // 去掉 /ref= 尾巴
});

// 赞助位（仅 /sspa/ 无 /dp/）与无价格（See options）块均应被跳过
const mixedHtml = `
<div data-component-type="s-search-result">
  <h2><a href="/sspa/click?ie=UTF8&amp;spc=xxx"><span>Sponsored Item</span></a></h2>
  <span class="a-price"><span class="a-offscreen">$99.99</span></span>
</div>
<div data-component-type="s-search-result">
  <h2><a href="https://www.amazon.com/dp/B0NOPRICE"><span>No Price Item</span></a></h2>
  <span>See options</span>
</div>
<div data-component-type="s-search-result">
  <h2><a href="https://www.amazon.com/dp/B0GOODONE"><span>Good Item</span></a></h2>
  <span class="a-price"><span class="a-offscreen">$5.00</span></span>
</div>`;

test('parseAmazonSearchResults 跳过赞助位与无价格商品，且不跨块串位', () => {
  const items = parseAmazonSearchResults(mixedHtml);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Good Item');
  assert.equal(items[0].price, 5);
  assert.ok(items[0].link.includes('B0GOODONE'));
});
