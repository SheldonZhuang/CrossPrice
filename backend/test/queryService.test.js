import { test } from 'node:test';
import assert from 'node:assert';
import { extractUrl, cleanShareText, extractCoreTokens, resolveQuery } from '../src/services/queryService.js';

// —— Case ① 完整分享文本（含链接 + 邀请码广告 + 分隔线）——
const case1 = `分享一件商品給你: 【法國製】Boiron Camilia 嬰兒出牙舒緩劑 嬰兒口腔護理 緩解出牙痛 緩解牙齦疼痛  (獨立包裝30支) (1+M) * 新舊包裝隨機發貨 | HKTVmall https://www.hktvmall.com/p/H8203001_S_gm1394
=======================================================================
HKTVmall CASHBACK 篤篤賺 新客輸入邀請碼「9VK8TG」⭐️
首單賺多$50 Mall Dollar 回贈✨訂酒店再賺高達20% Mall Dollar 回贈
即攞優惠>> https://shorturl.at/5AuWm`;

// —— Case ② 完整繁体标题 ——
const case2 = '【法國製】Boiron Camilia 嬰兒出牙舒緩劑 嬰兒口腔護理 緩解出牙痛 緩解牙齦疼痛  (獨立包裝30支) (1+M) * 新舊包裝隨機發貨';

// —— Case ③ 仅链接 ——
const case3 = 'HKTVmall https://www.hktvmall.com/p/H8203001_S_gm1394';

test('extractUrl 提取首个链接', () => {
  assert.equal(extractUrl(case1), 'https://www.hktvmall.com/p/H8203001_S_gm1394');
  assert.equal(extractUrl(case3), 'https://www.hktvmall.com/p/H8203001_S_gm1394');
  assert.equal(extractUrl('Boiron Camilia'), null);
});

test('cleanShareText 剥离广告并取商品标题行', () => {
  assert.equal(cleanShareText(case1), 'Boiron Camilia 嬰兒出牙舒緩劑 嬰兒口腔護理 緩解出牙痛 緩解牙齦疼痛');
  assert.equal(cleanShareText(case2), 'Boiron Camilia 嬰兒出牙舒緩劑 嬰兒口腔護理 緩解出牙痛 緩解牙齦疼痛');
});

test('extractCoreTokens 提取拉丁品牌词组', () => {
  assert.deepEqual(extractCoreTokens('Boiron Camilia 嬰兒出牙舒緩劑'), ['camilia', 'boiron']);
  assert.deepEqual(extractCoreTokens('Boiron Camilia'), ['camilia', 'boiron']);
});

test('extractCoreTokens 纯中文回退为清洗后标题', () => {
  const tokens = extractCoreTokens('嬰兒出牙舒緩劑 口腔護理');
  assert.ok(tokens.length > 0);
  assert.ok(tokens.every(t => !/[a-z]/i.test(t)), '中文 token 不应含拉丁字母');
});

test('resolveQuery ① 分享文本 → 干净关键词', async () => {
  const r = await resolveQuery(case1, { fetchTitle: async () => { throw new Error('不该触发反查'); } });
  assert.equal(r.keyword, 'Boiron Camilia 嬰兒出牙舒緩劑 嬰兒口腔護理 緩解出牙痛 緩解牙齦疼痛');
  assert.deepEqual(r.coreTokens, ['camilia', 'boiron']);
});

test('resolveQuery ② 完整标题 → 干净关键词，不触发反查', async () => {
  let called = false;
  const r = await resolveQuery(case2, { fetchTitle: async () => { called = true; return ''; } });
  assert.equal(r.keyword.includes('Boiron Camilia'), true);
  assert.equal(called, false);
});

test('resolveQuery ③ 纯链接 → 反查商品名', async () => {
  const r = await resolveQuery(case3, {
    fetchTitle: async () => '【法國製】Boiron Camilia 嬰兒出牙舒緩劑 ... | HKTVmall'
  });
  assert.equal(r.keyword.includes('Boiron Camilia'), true);
  assert.deepEqual(r.coreTokens, ['camilia', 'boiron']);
});

test('resolveQuery 干净关键词直通', async () => {
  const r = await resolveQuery('Boiron Camilia', { fetchTitle: async () => { throw new Error('不该触发反查'); } });
  assert.equal(r.keyword, 'Boiron Camilia');
  assert.deepEqual(r.coreTokens, ['camilia', 'boiron']);
});
