# 平台可行性矩阵（2026-08-20 Puppeteer 实测）

阶段二爬虫架构的直接输入。每平台实测无头浏览器可达性。

| 平台 | 实测结果 | 工具策略 | 分组 |
|---|---|---|---|
| Amazon US | ✅搜索页+商品页可爬；可 select#GLUXCountryList 设置目的地国验证直邮 | 全自动。选择器：`[data-component-type="s-search-result"]`、`.a-price .a-offscreen`、`#glow-ingress-line2`、noShip 文案 `cannot be shipped to your selected delivery location` | 全自动组 |
| iHerb | ⚠️搜索页可爬（含价格/销量）；商品页有 Cloudflare 挑战（headless 过不去） | 半自动：只爬搜索页 `.product-cell-container`；商品详情用搜索页数据 + 固定运费规则表 | 全自动组（限搜索页） |
| Walmart | ❌ "Press & Hold" PerimeterX 人机验证 | 降级：生成搜索链接 + WebSearch API 佐证价格 | 降级组 |
| Costco | ❌ Akamai Access Denied（直接拒绝） | 降级：生成搜索链接 | 降级组 |
| Sam's Club | ❌ 人机验证页 | 降级：生成搜索链接 | 降级组 |
| Google Search | ❌ 异常流量验证码 | 不做 Google 搜索页爬取；改用 SerpAPI 等 API 或 WebSearch | 降级组/API |
| HKTVmall | ❌ SPA + 反爬，body 不渲染，内部 API 返回 HTML 拦截页 | 降级：生成商品链接 + 人工确认 | 降级组 |
| 淘宝 | ❌ 搜索结果无限"加载中"，需登录 | 降级：生成搜索链接 `s.taobao.com/search?q=` | 降级组 |
| 天猫 | ❌ 重定向到淘宝同一登录墙 | 同淘宝 | 降级组 |
| 京东 | ❌ "访问频繁"反爬 + 需登录 | 降级：生成搜索链接 `search.jd.com` | 降级组 |
| 拼多多 | ❌ 直接跳登录页（手机验证码） | 降级：仅提示 App 内搜索 | 降级组 |
| 美团 | 官网为企业介绍页，无商品零售入口 | 不纳入工具 | 排除 |
| Newpharma(FR) | ✅ 完全可爬，无反爬 | 全自动（欧盟目的地时启用） | 全自动组 |

## 关键技术教训

1. **搜索页比商品页好爬**（iHerb 铁证）：优先从搜索结果页提取价格。
2. **Amazon 的目的地验证流程可自动化**：Country selector → reload → 检查 noShip 文案。这是"直邮判断"的核心实现路径。
3. **国内平台（淘/天/京/拼）无登录态一律不可爬**：工具必须支持"用户自有 Cookie 注入"或纯降级模式。
4. **页面截图在重页面上会超时**：不要依赖截图，用 innerText/选择器提取。
5. **WebSearch/搜索引擎快照是有效的降级数据源**：Walmart 价格就是这样拿到的。
