import { test } from 'node:test';
import assert from 'node:assert';
import { CompareService } from '../../src/services/compareService.js';
import { closeBrowser } from '../../src/scrapers/puppeteerBrowser.js';

// 端到端验收：真实爬取（依赖网络，约 30-60 秒）
// 单独运行: node --test test/e2e.compare.test.js
test('E2E: Boiron Camilia 比价含 iHerb/Amazon 真实数据', { timeout: 120000 }, async (t) => {
  global.memoryStore = { searchHistory: [], priceCache: new Map() };
  const svc = new CompareService();
  const data = await svc.compare('Boiron Camilia 30 doses', 'Hong Kong');

  // 2 个全自动平台 + 7 个降级平台
  assert.ok(data.results.length >= 8, `结果数 ${data.results.length} 应 >= 8`);

  // 降级平台必须全部在列且带搜索链接（Amazon 被反爬时也会带 manual 标记，故为 >=）
  const manual = data.results.filter(r => r.manual);
  assert.ok(manual.length >= 7, `降级结果数 ${manual.length} 应 >= 7`);
  manual.forEach(r => assert.ok(r.link.startsWith('http')));

  // 至少一个全自动平台拿到真实价格（网络波动时 iHerb/Amazon 可能单个失败）
  const auto = data.results.filter(r => !r.manual && r.available && r.price > 0);
  assert.ok(auto.length >= 1, `全自动平台成功数 ${auto.length} 应 >= 1`);
  auto.forEach(r => {
    assert.ok(r.totalUSD > 0);
    assert.ok(['exact', 'estimated'].includes(r.confidence));
  });

  // bestDeal 必须存在且可换算
  assert.ok(data.bestDeal && data.bestDeal.totalUSD > 0);

  t.diagnostic(`bestDeal: ${data.bestDeal.platform} $${data.bestDeal.totalUSD?.toFixed(2)} ${data.bestDeal.link}`);
  await closeBrowser();
});

// 回归：完整分享文本（含链接+邀请码广告）清洗后仍应命中核心商品
test('E2E: 分享文本输入清洗后命中 Boiron Camilia', { timeout: 120000 }, async () => {
  global.memoryStore = { searchHistory: [], priceCache: new Map() };
  const svc = new CompareService();
  const shareText = `分享一件商品給你: 【法國製】Boiron Camilia 嬰兒出牙舒緩劑 嬰兒口腔護理 緩解出牙痛 緩解牙齦疼痛  (獨立包裝30支) (1+M) * 新舊包裝隨機發貨 | HKTVmall https://www.hktvmall.com/p/H8203001_S_gm1394
=======================================================================
HKTVmall CASHBACK 篤篤賺 新客輸入邀請碼「9VK8TG」
首單賺多$50 Mall Dollar 回贈 訂酒店再賺高達20% Mall Dollar 回贈
即攞優惠>> https://shorturl.at/5AuWm`;

  const data = await svc.compare(shareText, 'Hong Kong');
  assert.ok(data.bestDeal, '分享文本应能命中 bestDeal');
  assert.ok(/camilia/i.test(data.bestDeal.productTitle), `bestDeal 标题应含 Camilia，实际: ${data.bestDeal.productTitle}`);
  await closeBrowser();
});
