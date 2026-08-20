# CrossPrice 全球比价工具 — 设计文档

日期：2026-08-20
状态：已获用户批准

## 目标

输入一个商品链接/名称，挖掘各平台供货商并比较**总费用**（商品价+运费+税费），标注：
- 是否包含所有费用（三级置信度：精确 / 估算 / 未知）
- 能否直邮到目的地城市并送货上门（目的地全球可选，不限香港）
- 给出最优购买链接

## 两阶段执行

### 阶段一：Boiron Camilia 实测调研（Puppeteer MCP）

样例商品：Boiron Camilia 婴儿出牙舒缓剂 30 支装（HKTVmall H8203001_S_gm1394），目的地：香港。

访问平台（用户要求原清单全部访问，留下实测记录）：
Google (Shopping)、Amazon、Walmart、Sam's Club、Costco、淘宝、天猫、京东、拼多多、美团；
另加高相关平台：iHerb、法国药房（Boiron 为法国品牌）。

每平台记录：有售与否、价格、币种、运费/含税、直邮香港送货上门、链接、访问障碍（登录墙/验证码/地区墙）。

产出：
1. 比价调研报告（统一折算 HKD 总费用，给出最优链接）
2. 平台可行性矩阵（可自动爬 vs 必须降级）→ 阶段二输入

### 阶段二：CrossPrice 工具改造

基于现有 D:\sheldonproject\metrics（即 CrossPrice/PriceCompare）改造，不推倒重来。

架构：
```
frontend/  Vue 3 + Vite + i18n（保留：中英切换、响应式）
backend/   Node.js + Express
  ├─ scrapers/          平台适配器，统一接口
  │    ├─ 全自动组：amazon / walmart / iherb / google-shopping ...
  │    └─ 降级组：taobao / jd / pdd ...（生成搜索链接+人工回填）
  ├─ services/
  │    ├─ compareService   并发调度 + 汇总排序
  │    ├─ costService      总费用 = 商品价+运费+税费+转运费（置信度标注）
  │    ├─ currencyService  汇率转换（保留）
  │    └─ shippingService  直邮/送货上门判断（目的地全球可选）
  └─ storage/           SQLite/JSON 本地存储（移除 MongoDB + JWT 登录）
```

关键改动：
1. 爬虫从"MCP 占位"改为真实 puppeteer npm 库（旧项目 mcpService.js 引用的
   mcp__puppeteer__* 在 Node 运行时不存在，必须重写）
2. 移除 MongoDB/JWT/注册登录 → 零依赖本地存储
3. 结果表：平台|商品价|运费|税费|总费用(统一货币)|含所有费用✓/✗|直邮✓/✗|送货上门✓/✗|置信度|链接
4. 反爬失败自动降级为搜索链接，不阻塞整体比价

## 明确排除（YAGNI）

- 美团：无跨境直邮能力，工具正式版不纳入（实测记录保留一次）
- 全自动走到结算页取精确运费：风控风险高，用置信度标注代替
- 多用户/云端部署：单机版优先

## 测试策略

- 适配器层：保存 HTML 快照做单元测试（不依赖实时网络）
- 端到端：Boiron Camilia 作为验收用例
