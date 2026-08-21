# CrossPrice 任务清单

## 阶段一：Boiron Camilia 实测调研（目的地：香港）✅ 完成
- [x] Google / Google Shopping 搜索（触发验证码，WebSearch 降级）
- [x] Amazon（US）：$11.97，实测不可直邮香港
- [x] Walmart：$10.62（人机验证，搜索引擎佐证），仅美国境内
- [x] Sam's Club：不销售此商品
- [x] Costco：不销售此商品（Akamai 拦截）
- [x] iHerb：$11.15，直邮香港 ⭐最优
- [x] 法国药房 Newpharma：仅10支装€6.59，不邮香港
- [x] 淘宝：登录墙
- [x] 天猫：重定向淘宝登录墙
- [x] 京东：反爬"访问频繁"
- [x] 拼多多：登录墙
- [x] 美团：无商品零售入口（预期确认）
- [x] 汇率折算 HKD，产出比价调研报告 + 最优链接 → docs/research/2026-08-20-boiron-camilia-price-research.md
- [x] 产出平台可行性矩阵 → docs/research/platform-feasibility-matrix.md

## 阶段二：工具改造 ✅ 完成（2026-08-21）
- [x] 制定实施计划（writing-plans）→ docs/superpowers/plans/2026-08-20-crossprice-tool-rebuild.md
- [x] 重写爬虫层为真实 puppeteer（Amazon 块切分解析 + iHerb 属性解析 + 浏览器单例故障自恢复）
- [x] 移除 MongoDB/JWT → 内存存储（-1432 行死代码）
- [x] 总费用模型 + 三级置信度（models/result.js，离线汇率表）
- [x] shippingService 全球目的地（保留）+ Amazon 直邮文案检测
- [x] 降级组平台（7 平台搜索链接 + 人工回填标记）
- [x] 前端结果表改造（含所有费用/直邮/送货上门/置信度四列 + 语言切换移至导航栏）
- [x] 快照单元测试 18/18 + Boiron 端到端验收（本地 + Railway 线上均实测通过）

## 阶段三：发布与部署 ✅ 完成（2026-08-21）
- [x] GitHub 推送 + Description/Topics + 双语 README
- [x] README 自动同步 hook（PostToolUse，已实测生效）
- [x] Vercel 前端生产部署 → https://crossprice.vercel.app
- [x] Railway 后端 Docker+Chromium 部署 → https://crossprice-backend-production.up.railway.app
- [x] 品牌统一：PriceCompare → CrossPrice（UI/API/package/脚本/env）
- [x] 省钱优化：比价后关 Chromium + Serverless 缩容（用户已开启）
- [x] 旧文档归档 docs/archive/（14 个过时 md，加免责说明）

## Review

**最终架构**：Vue3+Vite 前端（Vercel）→ Express API（Railway Docker+Chromium）→ 全自动组爬虫（iHerb 属性解析/Amazon 块切分+反爬降级）+ 7 平台降级组（搜索链接）。内存存储，无数据库依赖。

**关键实测结论**：
1. 搜索页比商品页好爬（iHerb 商品页有 Cloudflare，搜索页畅通，价格在 data-ga-discount-price 属性里）
2. Amazon 对无头浏览器返回空壳页，需 waitForSelector + 反检测参数，仍可能被拦 → blocked 兜底给搜索链接
3. "能否直邮"比"标价高低"更决定总费用（Boiron 案例：Walmart 标价最低但不直邮，iHerb 全球直邮成为最优）

**已知边界（记录在案，非缺陷）**：
- Serverless 休眠会清空内存缓存/历史；如需持久历史加 SQLite
- iHerb/Amazon 解析器依赖当前页面结构，站点改版需更新快照 fixture
- 国内平台（淘宝/京东/拼多多）无登录态不可自动爬，维持降级模式

