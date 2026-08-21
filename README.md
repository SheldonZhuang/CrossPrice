# CrossPrice — 全球商品比价工具 / Global Price Comparison Tool

> GitHub: https://github.com/SheldonZhuang/CrossPrice

[中文](#中文) | [English](#english)

---

## 中文

输入商品关键词 + 收货目的地，自动挖掘多平台供货商并比较**总费用**（商品价 + 运费 + 税费），标注是否包含所有费用、能否直邮送货上门，并给出最优购买链接。

### 功能特性

- 🔍 **多平台比价**：iHerb、Amazon 全自动爬取；Walmart、Costco、Sam's Club、淘宝、天猫、京东、拼多多降级为搜索链接 + 人工确认
- 💰 **总费用模型**：商品价 + 运费 + 税费，统一折算 USD 排序
- 🎯 **三级置信度**：精确 / 估算 / 未知 —— 不假装所有数据都精确
- 🌏 **直邮判断**：标注能否直邮目的地、能否送货上门（目的地全球可选）
- 🛡️ **反爬降级**：平台拦截时自动降级为可点击搜索链接，不阻塞整体比价
- 🌐 **中英双语**：界面语言一键切换
- 📱 **响应式设计**：手机 / 平板 / 电脑自适应

### 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vue 3 + Vite + Pinia + Vue I18n + TailwindCSS |
| 后端 | Node.js 18+ + Express |
| 爬虫 | Puppeteer（无头 Chrome） |
| 存储 | 内存缓存（1 小时 TTL），无数据库依赖 |

### 快速开始

```bash
# 1. 后端
cd backend
npm install
npx puppeteer browsers install chrome   # 首次需安装 Chrome
npm run dev                              # http://localhost:3000

# 2. 前端（另开终端）
cd frontend
npm install
npm run dev                              # http://localhost:5173
```

打开 http://localhost:5173，输入商品关键词（如 `Boiron Camilia 30 doses`）和目的地（如 `Hong Kong`），点击搜索。

### 测试

```bash
cd backend
npm test                                     # 单元测试（HTML 快照，不依赖网络）
node --test test/e2e/compare.e2e.test.js     # 端到端验收（真实爬取，约 60 秒）
```

### 架构

```
backend/src/
├── scrapers/          # 平台适配器
│   ├── puppeteerBrowser.js   # 浏览器单例（故障自恢复）
│   ├── amazon.js / iherb.js  # 全自动组（真实爬取）
│   ├── fallback.js           # 降级组（搜索链接生成）
│   └── index.js              # 注册表
├── services/
│   ├── compareService.js     # 并发调度 + 总费用计算 + 排序
│   ├── currencyService.js    # 汇率（离线表优先）
│   └── shippingService.js    # 运费估算
├── models/result.js          # 统一结果模型 + 置信度
├── config/platforms.js       # 平台清单（auto/fallback 分组）
└── routes/compare.js         # API
```

### 免责声明

本项目仅供个人学习与自用比价参考。爬取行为请遵守各平台服务条款与当地法律；价格与运费以各平台结账页实际显示为准。

---

## English

Enter a product keyword + destination, and CrossPrice discovers suppliers across platforms, compares **total cost** (price + shipping + tax), flags fee completeness and door-to-door delivery availability, and returns the best purchase link.

### Features

- 🔍 **Multi-platform**: iHerb & Amazon fully automated; Walmart, Costco, Sam's Club, Taobao, Tmall, JD, Pinduoduo degrade to search links for manual confirmation
- 💰 **Total-cost model**: price + shipping + tax, normalized to USD for ranking
- 🎯 **3-level confidence**: exact / estimated / unknown — no fake precision
- 🌏 **Ship-to detection**: direct international shipping & door-to-door flags, any destination
- 🛡️ **Graceful degradation**: bot-blocked platforms fall back to clickable search links
- 🌐 **Bilingual UI** (zh/en), 📱 responsive design

### Quick Start

```bash
cd backend && npm install && npx puppeteer browsers install chrome && npm run dev
cd frontend && npm install && npm run dev   # separate terminal
```

Open http://localhost:5173, search e.g. `Boiron Camilia 30 doses` → `Hong Kong`.

### Disclaimer

For personal, educational use. Respect each platform's Terms of Service and local laws; actual prices/shipping are as shown at checkout.

## License

MIT
