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

## 阶段二：工具改造
- [ ] 制定实施计划（writing-plans）
- [ ] 重写爬虫层为真实 puppeteer
- [ ] 移除 MongoDB/JWT → 本地存储
- [ ] costService 总费用模型 + 置信度
- [ ] shippingService 全球目的地
- [ ] 降级组平台（搜索链接+人工回填）
- [ ] 前端结果表改造
- [ ] 快照单元测试 + Boiron 端到端验收

## Review
（完成后填写）
