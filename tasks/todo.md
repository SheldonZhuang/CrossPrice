# TODO — 查询清洗 + 相关性守卫 + URL 反查（2026-08-22）

- [x] 1. 测试先行：queryService.test.js / relevance.test.js / productTitle.test.js（三个真实 case 作 fixture）
- [x] 2. 实现 backend/src/services/queryService.js（extractUrl / cleanShareText / extractCoreTokens / resolveQuery）
- [x] 3. 实现 backend/src/services/productTitle.js（parseOgTitle / fetchProductTitle，axios 抓取）
- [x] 4. 实现 backend/src/services/relevance.js（isRelevant）
- [x] 5. 接入 compareService.js（keyword 检索 + relevant 守卫，manual 结果跳过守卫）
- [x] 6. `npm test` 全绿（32/32）
- [x] 7. 真实验证：三个 case 复现脚本重跑，bestDeal 均命中 iHerb Camilia $17.15
- [x] 8. E2E 增加分享文本用例（2/2 通过，真实爬取）

## Review（2026-08-22）

**根因**：compareService 把用户粘贴的原始文本原样塞进搜索 URL，无查询清洗层。
三个 case 实测：①1245 字符分享文本→0 结果；②繁体长标题→iHerb 模糊兜底返回
不相关商品（且会被当 bestDeal）；③纯链接→0 结果。对照组 `Boiron Camilia` 精准命中，
证明爬虫链路正常。

**修复**（4 个新文件 + compareService 接入，爬虫解析器零改动）：
1. `queryService.js`：剥离分隔线后广告/URL/分享前缀/括号元信息，`|` 分段取最长段；
   核心 token 取拉丁词按长度降序前 3（品牌词天然靠前），纯中文回退 CJK 词段。
2. `productTitle.js`：纯链接输入时 axios 抓商品页 og:title 反查商品名
   （通用 Open Graph 标准，不依赖 HKTVmall 特定结构）。
3. `relevance.js`：全自动组结果标题必须命中全部核心 token，否则 available=false，
   防止模糊兜底商品污染 bestDeal；manual 降级结果跳过守卫。
4. 缓存 key / 降级链接 / 搜索历史均改用清洗后 keyword。

**验收**：单测 32/32；E2E 2/2（真实爬取）；三个原始 case 全部 PASS
（bestDeal = iHerb Boiron Camilia $17.15 含运费）。

**注意**：改动尚未 commit/push（Railway 自动部署跟随 GitHub push）。
