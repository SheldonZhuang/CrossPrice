# 修复：检索不准确 / 检索不到核心目标（查询清洗 + 相关性守卫 + URL 反查）

## 根因（已用真实站点复现证实）

`compareService.compare()` 把用户粘贴的原始文本**原样**塞进搜索 URL，没有任何查询清洗层。三个 case 是同一根因的三种表现：

| 输入 | 现象 | 实测 |
|---|---|---|
| ① 完整分享文本（含 HKTVmall 链接 + 邀請碼广告 + 分隔线） | 0 条结果 | 查询串长 1245 字符，无匹配 |
| ② 完整繁体标题 | 返回 5 条不相关商品（镁油喷雾、漱口水） | 触发 iHerb 模糊兜底 |
| ③ 仅 `HKTVmall + 链接` | 0 条结果 | URL 当关键词搜，注定无结果 |
| 对照组 `Boiron Camilia` | 5 条全部精准命中 | 爬虫链路本身正常 |

结论：**不是爬虫坏了，是入口缺查询清洗层**。且"不准确"比"搜不到"更危险——不相关商品会被当成 bestDeal 误导购买决策。

## 方案

### 1. 新增 `backend/src/services/queryService.js`（纯函数，易测）

导出：

- `extractUrl(text)` → 提取首个 `http(s)://` 链接，无则 `null`。用于判定"纯链接"输入。
- `cleanShareText(text)` → 剥离广告/分隔线，取商品标题行：
  - 截断 `===========` 等分隔线之后的推广内容（邀请码、优惠文案）。
  - 去除 `HKTVmall` / 平台名、`|` 分隔符。
  - 去掉方括号/圆括号里的元信息（`【法國製】`、`(獨立包裝30支)`、`(1+M)`、`* 新舊包裝隨機發貨`）。
- `extractCoreTokens(text)` → 提取核心检索 token：
  - 拉丁字母数字词，长度 ≥3，小写去重；按长度降序取前 3 个（品牌名优先，天然排在 `baby`/`care` 之前）。
  - 无拉丁词时回退为清洗后标题截断（中文商品名）。
- `resolveQuery(rawQuery, { fetchTitle })` → 编排：
  1. 清洗文本。
  2. 若清洗后无有效商品名但含 URL → 调 `fetchTitle(url)`（抓商品页 `og:title`/`<title>`）反查商品名，再清洗。
  3. 返回 `{ keyword, coreTokens, url }`。

### 2. 抓取商品页标题：`backend/src/services/productTitle.js`

- `fetchProductTitle(url)`：用现有 `fetchHtml` 抓商品页，正则提取 `og:title` 元标签（通用标准，不依赖 HKTVmall 特定结构；`og:title` 缺失时回退 `<title>`）。
- 纯函数 `parseOgTitle(html)` 单独导出，可单测。

### 3. 相关性守卫：`backend/src/services/relevance.js`

- `isRelevant(productTitle, coreTokens)`：coreTokens 每个 token 必须出现在 productTitle（大小写不敏感）中，缺失任一即判不相关。空 token 集视为通过（不误伤）。

### 4. 接入 `compareService.js`

```js
const { keyword, coreTokens } = await resolveQuery(query, { fetchTitle: fetchProductTitle });
// 爬虫与降级组都用 keyword 检索
const autoResults = await Promise.all(... s.search(keyword, destination) ...);
const fallbackResults = getFallbackPlatforms().map(p => buildFallbackResult(p.id, keyword));
// 每个结果带 relevant 标记；不相关 → available=false，避免污染 bestDeal
results = results.map(r => ({ ...r, relevant: isRelevant(r.productTitle || '', coreTokens) }));
```

- 仅对**全自动组**（有真实标题的 iHerb/Amazon）做相关性过滤；降级组标题是"需人工确认"字样，跳过守卫（用 `r.manual` 区分）。
- 保持现有缓存/历史逻辑不变（缓存 key 用清洗后的 keyword，更精确）。

### 5. 测试

- `backend/test/queryService.test.js`：三个真实 case 作 fixture，断言
  - ① 清洗后 keyword 为 `Boiron Camilia`；
  - ② 完整标题 → keyword `Boiron Camilia`；
  - ③ 纯链接 → 触发反查（mock fetchTitle 返回 og:title）；
  - 纯中文标题回退。
- `backend/test/relevance.test.js`：Camilia 相关/无关标题的守卫判定。
- `backend/test/productTitle.test.js`：`parseOgTitle` 提取。
- 更新 `backend/test/e2e/compare.e2e.test.js`：新增 case①（分享文本）跑通并断言 bestDeal 标题含 `camilia`（真实网络，单独运行）。

## 不改动

- 爬虫解析器（已证实正常）、result 模型字段、前端输入框（后端清洗对前端透明）。

## 验收标准

- 三个 case 各自检索到 Boiron Camilia（或 case③ 反查后命中）。
- bestDeal 标题必须含核心 token（不再出现不相关商品当 bestDeal）。
- `npm test` 全绿；E2E 真实爬取通过。
