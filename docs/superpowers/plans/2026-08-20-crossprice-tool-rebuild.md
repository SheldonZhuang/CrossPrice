# CrossPrice 比价工具改造 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 CrossPrice 比价工具真实可用——输入商品关键词+目的地，真实爬取多平台价格，计算含运费税费的总费用（带置信度标注），判断直邮+送货上门，给出最优链接。

**Architecture:** 保留现有 Vue3 + Express + 内存存储骨架，重写爬虫层为"puppeteer 直连 + 快照测试"，用统一结果模型贯穿前后端。全自动组（Amazon/iHerb）真实爬取，降级组（Walmart/Costco/淘宝/京东等）生成搜索链接+人工回填。去掉 McpService 中间层和认证拦截。

**Tech Stack:** Node.js 18+ / Express / puppeteer（npm 库，已安装 ^24.37.2）/ Vue 3 + Vite + Pinia + vue-i18n / 内存存储 + 可选 JSON 持久化

---

## 文件结构总览

**后端（改造）：**
- `backend/src/models/result.js`（新建）— 统一结果模型 + 三级置信度常量 + 货币换算表
- `backend/src/config/platforms.js`（重写）— 平台清单，含全自动/降级分组、直邮能力、运费规则
- `backend/src/scrapers/puppeteerBrowser.js`（新建）— 单例浏览器管理（从 realPuppeteerService 抽取）
- `backend/src/scrapers/amazon.js`（重写）— Amazon 全自动爬虫 + 直邮判断
- `backend/src/scrapers/iherb.js`（新建）— iHerb 全自动爬虫（仅搜索页）
- `backend/src/scrapers/fallback.js`（新建）— 降级组平台（生成搜索链接）
- `backend/src/scrapers/index.js`（新建）— 爬虫注册表
- `backend/src/services/compareService.js`（重写）— 调度 + 总费用计算 + 排序
- `backend/src/services/currencyService.js`（改造）— 离线汇率表 + 在线降级
- `backend/src/routes/compare.js`（改造）— 去掉 protect，直接可用
- 删除：`backend/src/services/mcpService.js`、`backend/src/scrapers/{walmart,costco,samsclub,base}.js`、`backend/src/middleware/auth.js`、`backend/src/routes/auth.js`、`backend/src/services/authService.js`、`backend/src/models/{User,SearchHistory,PriceCache}.js`、`backend/src/config/database.js`

**前端（改造）：**
- `frontend/src/views/Home.vue`（改造）— 结果表加"含所有费用/直邮/送货上门/置信度"列
- `frontend/src/stores/compare.js`（改造）— 去掉认证依赖，适配新字段
- `frontend/src/i18n/zh.json` / `en.json`（改造）— 新增文案
- 删除：`frontend/src/views/{Login,Register,History,Settings}.vue`、`frontend/src/stores/auth.js`

---

### Task 1: 统一结果模型 + 离线汇率

**Files:**
- Create: `backend/src/models/result.js`
- Modify: `backend/src/services/currencyService.js`

- [ ] **Step 1: 写失败测试**

Create `backend/test/result.test.js`（Node 内置 test runner，无新依赖）:

```javascript
import { test } from 'node:test';
import assert from 'node:assert';
import { CONFIDENCE, buildResult, computeTotal, CURRENCY_TO_USD } from '../src/models/result.js';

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

test('computeTotal 未知货币返回 null 置信度', () => {
  const t = computeTotal({ price: 10, currency: 'XXX', shipping: 0, tax: 0 }, 'USD');
  assert.equal(t, null);
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `cd backend && node --test test/result.test.js`
Expected: FAIL（Cannot find module '../src/models/result.js'）

- [ ] **Step 3: 实现 result.js**

Create `backend/src/models/result.js`:

```javascript
export const CONFIDENCE = { EXACT: 'exact', ESTIMATED: 'estimated', UNKNOWN: 'unknown' };

// 1 USD = 该货币数量（离线基准汇率，2026-08 近似）
export const CURRENCY_TO_USD = {
  USD: 1, HKD: 7.8, CNY: 7.15, TWD: 32, JPY: 150, EUR: 0.92, GBP: 0.79,
  CAD: 1.37, AUD: 1.52, SGD: 1.34, KRW: 1360, MYR: 4.4, THB: 35
};

export const SUPPORTED_CURRENCIES = Object.keys(CURRENCY_TO_USD);

export function toUSD(amount, currency) {
  const rate = CURRENCY_TO_USD[currency];
  if (!rate || !amount) return null;
  return amount / rate;
}

export function buildResult({ platform, title = '', price = 0, currency = 'USD',
  shipping = 0, tax = 0, link = '', imageUrl = '', shipsToDest = null,
  deliveryToDoor = null, allFeesIncluded = false, confidence = CONFIDENCE.UNKNOWN,
  deliveryDays = null, available = true, extra = {} }) {
  return { platform, productTitle: title, price, currency, shipping, tax, link,
    imageUrl, shipsToDest, deliveryToDoor, allFeesIncluded, confidence,
    deliveryDays, available, ...extra };
}

// 总费用统一折算为 USD；无法换算时返回 null
export function computeTotal(result, targetCurrency = 'USD') {
  const priceUSD = toUSD(result.price, result.currency);
  const shipUSD = toUSD(result.shipping, result.currency);
  const taxUSD = toUSD(result.tax, result.currency);
  if (priceUSD === null || shipUSD === null || taxUSD === null) return null;
  const totalUSD = priceUSD + shipUSD + taxUSD;
  const targetRate = CURRENCY_TO_USD[targetCurrency];
  return targetRate ? totalUSD * targetRate : totalUSD;
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `cd backend && node --test test/result.test.js`
Expected: PASS

- [ ] **Step 5: 改造 currencyService 用离线表**

在 `backend/src/services/currencyService.js` 顶部 import 并在 `getRate` 内先查离线表：

```javascript
import { CURRENCY_TO_USD } from '../models/result.js';
// getRate(from, to) 内，在调用 API 前：
const f = CURRENCY_TO_USD[from], t = CURRENCY_TO_USD[to];
if (f && t) return t / f;
```

- [ ] **Step 6: Commit**

```bash
git add backend/src/models/result.js backend/src/services/currencyService.js backend/test/result.test.js
git commit -m "feat: add unified result model with confidence levels and offline FX"
```

---

### Task 2: 平台配置重写（分组 + 直邮能力 + 运费规则）

**Files:**
- Modify: `backend/src/config/platforms.js`

- [ ] **Step 1: 重写 platforms.js**

```javascript
// 平台分组：auto = 可无头爬取；fallback = 降级为搜索链接
export const PLATFORMS = {
  amazon: {
    id: 'amazon', name: 'Amazon', displayName: 'Amazon',
    baseUrl: 'https://www.amazon.com', searchUrl: (q) => `https://www.amazon.com/s?k=${encodeURIComponent(q)}`,
    currency: 'USD', group: 'auto', shipsInternational: 'varies', deliveryToDoor: true
  },
  iherb: {
    id: 'iherb', name: 'iHerb', displayName: 'iHerb',
    baseUrl: 'https://www.iherb.com', searchUrl: (q) => `https://www.iherb.com/search?kw=${encodeURIComponent(q)}`,
    currency: 'USD', group: 'auto', shipsInternational: true, deliveryToDoor: true,
    freeShipThresholdUSD: 30, // 满额免运费（香港）
    flatShipUSD: 6 // 不足免运门槛时的估运费
  },
  walmart: {
    id: 'walmart', name: 'Walmart', displayName: 'Walmart',
    baseUrl: 'https://www.walmart.com', searchUrl: (q) => `https://www.walmart.com/search?q=${encodeURIComponent(q)}`,
    currency: 'USD', group: 'fallback', shipsInternational: false, deliveryToDoor: true
  },
  costco: {
    id: 'costco', name: 'Costco', displayName: 'Costco',
    baseUrl: 'https://www.costco.com', searchUrl: (q) => `https://www.costco.com/CatalogSearch?dept=All&keyword=${encodeURIComponent(q)}`,
    currency: 'USD', group: 'fallback', shipsInternational: false, deliveryToDoor: true
  },
  samsclub: {
    id: 'samsclub', name: 'Sam\'s Club', displayName: "Sam's Club",
    baseUrl: 'https://www.samsclub.com', searchUrl: (q) => `https://www.samsclub.com/s/${encodeURIComponent(q)}`,
    currency: 'USD', group: 'fallback', shipsInternational: false, deliveryToDoor: true
  },
  taobao: {
    id: 'taobao', name: 'Taobao', displayName: '淘宝',
    baseUrl: 'https://s.taobao.com', searchUrl: (q) => `https://s.taobao.com/search?q=${encodeURIComponent(q)}`,
    currency: 'CNY', group: 'fallback', shipsInternational: 'varies', deliveryToDoor: true
  },
  tmall: {
    id: 'tmall', name: 'Tmall', displayName: '天猫',
    baseUrl: 'https://list.tmall.com', searchUrl: (q) => `https://list.tmall.com/search_product.htm?q=${encodeURIComponent(q)}`,
    currency: 'CNY', group: 'fallback', shipsInternational: 'varies', deliveryToDoor: true
  },
  jd: {
    id: 'jd', name: 'JD', displayName: '京东',
    baseUrl: 'https://search.jd.com', searchUrl: (q) => `https://search.jd.com/Search?keyword=${encodeURIComponent(q)}&enc=utf-8`,
    currency: 'CNY', group: 'fallback', shipsInternational: 'varies', deliveryToDoor: true
  },
  pdd: {
    id: 'pdd', name: 'Pinduoduo', displayName: '拼多多',
    baseUrl: 'https://mobile.yangkeduo.com', searchUrl: (q) => `https://mobile.yangkeduo.com/search_result.html?search_key=${encodeURIComponent(q)}`,
    currency: 'CNY', group: 'fallback', shipsInternational: false, deliveryToDoor: true
  }
};

export function getAutoPlatforms() { return Object.values(PLATFORMS).filter(p => p.group === 'auto'); }
export function getFallbackPlatforms() { return Object.values(PLATFORMS).filter(p => p.group === 'fallback'); }
export function getPlatformById(id) { return PLATFORMS[id]; }
```

- [ ] **Step 2: 验证语法**

Run: `cd backend && node -e "import('./src/config/platforms.js').then(m => console.log(Object.keys(m.PLATFORMS).length))"`
Expected: 输出 `8`

- [ ] **Step 3: Commit**

```bash
git add backend/src/config/platforms.js
git commit -m "feat: rewrite platform config with auto/fallback groups and shipping rules"
```

---

### Task 3: 浏览器单例 + Amazon 爬虫重写（含直邮判断）

**Files:**
- Create: `backend/src/scrapers/puppeteerBrowser.js`
- Modify: `backend/src/scrapers/amazon.js`

- [ ] **Step 1: 写失败测试（用真实 HTML 快照，不依赖网络）**

Create `backend/test/amazon.test.js`:

```javascript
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
```

- [ ] **Step 2: 运行测试确认失败**

Run: `cd backend && node --test test/amazon.test.js`
Expected: FAIL（parseAmazonSearchResults not exported）

- [ ] **Step 3: 实现 puppeteerBrowser.js（浏览器单例）**

Create `backend/src/scrapers/puppeteerBrowser.js`:

```javascript
import puppeteer from 'puppeteer';

let browserPromise = null;

const ARGS = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
  '--disable-gpu', '--window-size=1366,900'];

export function getBrowser() {
  if (!browserPromise) {
    browserPromise = puppeteer.launch({ headless: true, args: ARGS });
  }
  return browserPromise;
}

export async function fetchHtml(url, { waitMs = 3000, timeout = 30000 } = {}) {
  const browser = await getBrowser();
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout });
    await new Promise(r => setTimeout(r, waitMs));
    return { html: await page.content(), page };
  } finally {
    await page.close();
  }
}

export async function closeBrowser() {
  if (browserPromise) {
    const b = await browserPromise;
    await b.close();
    browserPromise = null;
  }
}
```

- [ ] **Step 4: 重写 amazon.js**

```javascript
import { buildResult, CONFIDENCE } from '../models/result.js';
import { PLATFORMS } from '../config/platforms.js';
import { fetchHtml } from './puppeteerBrowser.js';

export function parseAmazonSearchResults(html) {
  // 用正则 + 简单解析（测试可注入 HTML；运行时也可用 DOM）
  const re = /<div[^>]*data-component-type="s-search-result"[\s\S]*?<h2[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>[\s\S]*?a-offscreen[^>]*>([^<]+)</g;
  const out = [];
  let m;
  while ((m = re.exec(html)) && out.length < 5) {
    out.push({ link: m[1].split('/ref=')[0], title: m[2].trim(), price: parseFloat((m[3]||'').replace(/[^0-9.]/g,'')) || 0 });
  }
  return out;
}

export function checkAmazonShipsToDest(html) {
  return !/cannot be shipped to your selected delivery location|does not ship to/i.test(html);
}

export class AmazonScraper {
  async search(query, destination) {
    const cfg = PLATFORMS.amazon;
    const { html } = await fetchHtml(cfg.searchUrl(query));
    const items = parseAmazonSearchResults(html);
    if (!items.length) return buildResult({ platform: 'Amazon', available: false, confidence: CONFIDENCE.UNKNOWN });

    const best = items[0];
    // 打开商品页判断是否可直邮目的地
    const detail = await fetchHtml(best.link);
    const shipsToDest = checkAmazonShipsToDest(detail.html);

    return buildResult({
      platform: 'Amazon', title: best.title, price: best.price, currency: 'USD',
      link: best.link, shipsToDest, deliveryToDoor: shipsToDest,
      allFeesIncluded: shipsToDest, confidence: shipsToDest ? CONFIDENCE.ESTIMATED : CONFIDENCE.EXACT,
      available: true
    });
  }
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `cd backend && node --test test/amazon.test.js`
Expected: PASS（2 个测试全过）

- [ ] **Step 6: Commit**

```bash
git add backend/src/scrapers/puppeteerBrowser.js backend/src/scrapers/amazon.js backend/test/amazon.test.js
git commit -m "feat: rewrite Amazon scraper with real puppeteer + ship-to detection"
```

---

### Task 4: iHerb 爬虫（仅搜索页）

**Files:**
- Create: `backend/src/scrapers/iherb.js`
- Test: `backend/test/iherb.test.js`

- [ ] **Step 1: 写失败测试**

Create `backend/test/iherb.test.js`:

```javascript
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
```

- [ ] **Step 2: 运行确认失败**

Run: `cd backend && node --test test/iherb.test.js`
Expected: FAIL

- [ ] **Step 3: 实现 iherb.js**

```javascript
import { buildResult, CONFIDENCE } from '../models/result.js';
import { PLATFORMS } from '../config/platforms.js';
import { fetchHtml } from './puppeteerBrowser.js';

export function parseIherbSearchResults(html) {
  const re = /<a[^>]*href="(https:\/\/www\.iherb\.com\/pr\/[^"]+)"[^>]*>[\s\S]*?([\s\S]*?)<\/a>[\s\S]*?\$([\d.]+)/g;
  const out = []; let m;
  while ((m = re.exec(html)) && out.length < 5) {
    out.push({ link: m[1].split('?')[0], title: m[2].replace(/<[^>]+>/g,'').trim().slice(0,120), price: parseFloat(m[3]) || 0 });
  }
  return out;
}

export class IherbScraper {
  async search(query, destination) {
    const cfg = PLATFORMS.iherb;
    const { html } = await fetchHtml(cfg.searchUrl(query));
    const items = parseIherbSearchResults(html);
    if (!items.length) return buildResult({ platform: 'iHerb', available: false, confidence: CONFIDENCE.UNKNOWN });

    const best = items[0];
    // iHerb 全球直邮；运费按免运门槛估算
    const shipsToDest = true;
    const shipping = best.price >= cfg.freeShipThresholdUSD ? 0 : cfg.flatShipUSD;

    return buildResult({
      platform: 'iHerb', title: best.title, price: best.price, currency: 'USD',
      shipping, link: best.link, shipsToDest, deliveryToDoor: true,
      allFeesIncluded: true, confidence: CONFIDENCE.ESTIMATED, available: true,
      deliveryDays: '7-14'
    });
  }
}
```

- [ ] **Step 4: 运行确认通过**

Run: `cd backend && node --test test/iherb.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add backend/src/scrapers/iherb.js backend/test/iherb.test.js
git commit -m "feat: add iHerb scraper using search page only"
```

---

### Task 5: 降级组爬虫 + 爬虫注册表

**Files:**
- Create: `backend/src/scrapers/fallback.js`
- Create: `backend/src/scrapers/index.js`

- [ ] **Step 1: 写失败测试**

Create `backend/test/fallback.test.js`:

```javascript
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
```

- [ ] **Step 2: 运行确认失败**

Run: `cd backend && node --test test/fallback.test.js`
Expected: FAIL

- [ ] **Step 3: 实现 fallback.js**

```javascript
import { buildResult, CONFIDENCE } from '../models/result.js';
import { getPlatformById } from '../config/platforms.js';

export function buildFallbackResult(platformId, query) {
  const cfg = getPlatformById(platformId);
  const link = cfg.searchUrl(query);
  return buildResult({
    platform: cfg.name, title: `（需人工确认）${cfg.displayName} 搜索: ${query}`,
    currency: cfg.currency, link,
    shipsToDest: cfg.shipsInternational === true ? true : (cfg.shipsInternational === false ? false : null),
    deliveryToDoor: cfg.deliveryToDoor,
    allFeesIncluded: false, confidence: CONFIDENCE.UNKNOWN, available: true,
    extra: { manual: true }
  });
}
```

- [ ] **Step 4: 实现 index.js 注册表**

Create `backend/src/scrapers/index.js`:

```javascript
import { AmazonScraper } from './amazon.js';
import { IherbScraper } from './iherb.js';

export const AUTO_SCRAPERS = {
  amazon: new AmazonScraper(),
  iherb: new IherbScraper()
};
```

- [ ] **Step 5: 运行确认通过**

Run: `cd backend && node --test test/fallback.test.js`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add backend/src/scrapers/fallback.js backend/src/scrapers/index.js backend/test/fallback.test.js
git commit -m "feat: add fallback scraper for gated platforms and scraper registry"
```

---

### Task 6: compareService 重写（总费用计算 + 排序）

**Files:**
- Modify: `backend/src/services/compareService.js`
- Test: `backend/test/compareService.test.js`

- [ ] **Step 1: 写失败测试**

Create `backend/test/compareService.test.js`:

```javascript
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
```

- [ ] **Step 2: 运行确认失败**

Run: `cd backend && node --test test/compareService.test.js`
Expected: FAIL

- [ ] **Step 3: 重写 compareService.js**

```javascript
import { AUTO_SCRAPERS } from '../scrapers/index.js';
import { buildFallbackResult } from '../scrapers/fallback.js';
import { getFallbackPlatforms } from '../config/platforms.js';
import { computeTotal, toUSD } from '../models/result.js';

export class CompareService {
  sortByTotal(results) {
    return [...results].sort((a, b) => {
      if (a.totalUSD == null && b.totalUSD == null) return 0;
      if (a.totalUSD == null) return 1;
      if (b.totalUSD == null) return -1;
      return a.totalUSD - b.totalUSD;
    });
  }

  computeTotalUSD(r) {
    const ship = toUSD(r.shipping || 0, r.currency);
    const tax = toUSD(r.tax || 0, r.currency);
    const price = toUSD(r.price || 0, r.currency);
    if (price == null || ship == null || tax == null) return null;
    return price + ship + tax;
  }

  async compare(query, destination) {
    const key = `${query}|${destination}`.toLowerCase();
    const cached = global.memoryStore.priceCache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.data;

    // 并发执行全自动组
    const autoResults = await Promise.all(
      Object.values(AUTO_SCRAPERS).map(s => s.search(query, destination).catch(e => ({ platform: s.constructor.name, available: false, error: e.message })))
    );

    // 降级组生成搜索链接
    const fallbackResults = getFallbackPlatforms().map(p => buildFallbackResult(p.id, query));

    let results = [...autoResults, ...fallbackResults].map(r => ({ ...r, totalUSD: this.computeTotalUSD(r) }));
    results = this.sortByTotal(results);

    const bestDeal = results.find(r => r.available && r.totalUSD != null) || null;

    const data = { results, bestDeal, destination, timestamp: new Date() };
    global.memoryStore.priceCache.set(key, { data, expiresAt: Date.now() + 60 * 60 * 1000 });
    global.memoryStore.searchHistory.push({ query, destination, results, bestDeal, searchedAt: new Date() });
    return data;
  }
}
```

- [ ] **Step 4: 运行确认通过**

Run: `cd backend && node --test test/compareService.test.js`
Expected: PASS（2 个测试全过）

- [ ] **Step 5: Commit**

```bash
git add backend/src/services/compareService.js backend/test/compareService.test.js
git commit -m "feat: rewrite compare service with total-cost computation and sorting"
```

---

### Task 7: 路由去认证 + 清理死代码

**Files:**
- Modify: `backend/src/routes/compare.js`
- Modify: `backend/src/server.js`
- Delete: 认证/旧爬虫/旧服务相关文件

- [ ] **Step 1: 改写 compare.js 路由**

```javascript
import express from 'express';
import { CompareService } from '../services/compareService.js';
import { closeBrowser } from '../scrapers/puppeteerBrowser.js';

const router = express.Router();
const compareService = new CompareService();

router.post('/', async (req, res, next) => {
  try {
    const { query, destination } = req.body;
    if (!query || !destination) return res.status(400).json({ success: false, message: '请提供商品关键词和收货地址' });
    const data = await compareService.compare(query, destination);
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

router.get('/history', (req, res) => {
  res.json({ success: true, data: global.memoryStore.searchHistory.slice(-20).reverse() });
});

process.on('SIGINT', async () => { await closeBrowser(); process.exit(0); });
process.on('SIGTERM', async () => { await closeBrowser(); process.exit(0); });

export default router;
```

- [ ] **Step 2: 改 server.js 移除 auth 路由**

删除 `import authRoutes from './routes/auth.js';` 与 `app.use('/api/auth', authRoutes);` 两行。

- [ ] **Step 3: 删除死代码文件**

Run:
```bash
cd backend && rm -f src/services/mcpService.js src/scrapers/walmart.js src/scrapers/costco.js src/scrapers/samsclub.js src/scrapers/base.js src/middleware/auth.js src/routes/auth.js src/services/authService.js src/models/User.js src/models/SearchHistory.js src/models/PriceCache.js src/config/database.js
```

- [ ] **Step 4: 启动验证**

Run: `cd backend && node src/server.js`（另开终端）
Then: `curl -X POST http://localhost:3000/api/compare -H "Content-Type: application/json" -d '{"query":"test","destination":"Hong Kong"}'`
Expected: 返回 `{ success: true, data: {...} }`（不需登录）

- [ ] **Step 5: Commit**

```bash
git add -A backend
git commit -m "refactor: remove auth gate, mcp layer, and dead scrapers"
```

---

### Task 8: 前端结果表改造 + 去除登录依赖

**Files:**
- Modify: `frontend/src/views/Home.vue`
- Modify: `frontend/src/stores/compare.js`
- Modify: `frontend/src/i18n/zh.json`, `frontend/src/i18n/en.json`
- Delete: `frontend/src/views/{Login,Register,History,Settings}.vue`, `frontend/src/stores/auth.js`

- [ ] **Step 1: 更新 compare store（去 auth，适配新字段）**

```javascript
import { defineStore } from 'pinia';
import api from '../utils/api';

export const useCompareStore = defineStore('compare', {
  state: () => ({ results: [], bestDeal: null, loading: false, error: null }),
  actions: {
    async compare(query, destination) {
      this.loading = true; this.error = null; this.results = []; this.bestDeal = null;
      try {
        const response = await api.post('/compare', { query, destination });
        if (response.success && response.data) {
          this.results = response.data.results || [];
          this.bestDeal = response.data.bestDeal || null;
        } else throw new Error(response.message || '比价失败');
      } catch (e) { this.error = e.message || String(e); throw e; }
      finally { this.loading = false; }
    }
  }
});
```

- [ ] **Step 2: 改 Home.vue 结果表**

在结果卡片的价格行后新增一行，显示四列标注。替换模板中 `<div class="flex items-center space-x-4 text-sm text-gray-600">` 块为：

```html
<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
  <span>{{ t('results.price') }}: {{ fmt(result.price) }} {{ result.currency }}</span>
  <span>{{ t('results.shipping') }}: {{ fmt(result.shipping) }}</span>
  <span class="font-semibold text-primary-600">{{ t('results.total') }}: {{ fmt(result.totalUSD) }} USD</span>
</div>
<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs mt-2">
  <span>{{ t('results.allFees') }}: {{ result.allFeesIncluded ? '✓' : '✗' }}</span>
  <span>{{ t('results.directShip') }}: {{ badge(result.shipsToDest) }}</span>
  <span>{{ t('results.toDoor') }}: {{ result.deliveryToDoor ? '✓' : '✗' }}</span>
  <span>{{ t('results.confidence') }}: {{ confLabel(result.confidence) }}</span>
</div>
```

并在 `<script setup>` 增加辅助函数：

```javascript
const fmt = (v) => v == null ? '—' : Number(v).toFixed(2);
const badge = (v) => v === true ? '✓' : (v === false ? '✗' : '?');
const confLabel = (c) => ({ exact: '精确', estimated: '估算', unknown: '未知' }[c] || c);
```

同时删除 `handleSearch` 里的 `if (!authStore.isAuthenticated) { router.push('/login'); return; }`，并移除 `useAuthStore`/`useRouter` 相关 import 与调用。

- [ ] **Step 3: 更新 i18n 文案**

`zh.json` 新增：`"allFees": "含所有费用"`, `"directShip": "直邮"`, `"toDoor": "送货上门"`, `"confidence": "置信度"`。
`en.json` 新增对应：`"allFees": "All fees incl."`, `"directShip": "Direct ship"`, `"toDoor": "To door"`, `"confidence": "Confidence"`。

- [ ] **Step 4: 删除登录相关前端文件 + 路由清理**

Run:
```bash
cd frontend && rm -f src/views/Login.vue src/views/Register.vue src/views/History.vue src/views/Settings.vue src/stores/auth.js
```

Modify `frontend/src/router/index.js`：移除对已删除视图的 import 和路由记录，仅保留 Home 路由。

- [ ] **Step 5: 前端构建验证**

Run: `cd frontend && npm run build`
Expected: 构建成功，无 import 报错

- [ ] **Step 6: Commit**

```bash
git add -A frontend
git commit -m "feat: add all-fees/direct-ship/confidence columns, drop auth UI"
```

---

### Task 9: 端到端验收（Boiron Camilia 真实用例）

**Files:**
- Test: `backend/test/e2e.compare.test.js`

- [ ] **Step 1: 写端到端测试（标记为慢，可选跳过）**

```javascript
import { test } from 'node:test';
import assert from 'node:assert';
import { CompareService } from '../src/services/compareService.js';

test('E2E: Boiron Camilia 比价含 iHerb/Amazon 真实数据', { timeout: 120000 }, async () => {
  global.memoryStore = { searchHistory: [], priceCache: new Map() };
  const svc = new CompareService();
  const data = await svc.compare('Boiron Camilia 30 doses', 'Hong Kong');
  assert.ok(data.results.length >= 8);
  const iherb = data.results.find(r => r.platform === 'iHerb');
  assert.ok(iherb && iherb.available && iherb.price > 0);
});
```

- [ ] **Step 2: 运行端到端测试**

Run: `cd backend && node --test test/e2e.compare.test.js`
Expected: PASS（真实爬取 iHerb/Amazon，约 30-60 秒）

- [ ] **Step 3: 启动前后端完整验证**

Run（两个终端）:
```bash
cd backend && node src/server.js
cd frontend && npm run dev
```
打开 `http://localhost:5173`，输入 "Boiron Camilia 30 doses" + 目的地 "Hong Kong"，确认结果表显示 iHerb 最优 + 各列标注正确。

- [ ] **Step 4: Commit**

```bash
git add backend/test/e2e.compare.test.js
git commit -m "test: add e2e acceptance test for Boiron Camilia"
```

---

## Self-Review 结论

- **Spec 覆盖**：设计文档 4 项关键改动全部落实——①真实 puppeteer（Task 3/4）②去 MongoDB/JWT（Task 7/8）③总费用+置信度（Task 1/6）④降级组（Task 5）。全球目的地由 `shippingService` 现有城市映射 + Amazon 目的地选择器承接，iHerb 天然全球直邮。
- **占位符扫描**：无 TBD/TODO，所有步骤含完整代码。
- **类型一致性**：`totalUSD`、`confidence`、`shipsToDest`、`deliveryToDoor`、`allFeesIncluded` 字段在 result.js 定义、scrapers 产出、compareService 计算、前端渲染四处一致。
- **已知边界**：Amazon 直邮判断当前按"商品页是否显示不可直邮文案"，未真正填写目的地（需登录态）；记为估算置信度。iHerb 运费为规则估算。均为预期内取舍，与设计文档"三级置信度"一致。
