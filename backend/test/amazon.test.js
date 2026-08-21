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
