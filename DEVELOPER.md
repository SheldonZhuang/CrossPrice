# PriceCompare 开发者指南

## 项目概述

PriceCompare 是一个基于 Vue 3 + Node.js + Puppeteer MCP 的全球比价工具，支持 Amazon、Walmart、Costco、Sam's Club 等主流电商平台。

## 技术栈

### 后端
- **Node.js 18+** - 运行环境
- **Express.js** - Web 框架
- **Puppeteer MCP** - 网页爬取
- **JWT** - 用户认证
- **Axios** - HTTP 客户端

### 前端
- **Vue 3** - UI 框架
- **Vite** - 构建工具
- **Vue Router** - 路由管理
- **Pinia** - 状态管理
- **Vue I18n** - 国际化
- **TailwindCSS** - 样式框架

## 代码结构

### 后端目录结构

```
backend/src/
├── config/              # 配置文件
│   ├── database.js      # 数据库配置
│   └── platforms.js     # 平台配置
│
├── models/              # 数据模型（MongoDB）
│   ├── User.js
│   ├── SearchHistory.js
│   └── PriceCache.js
│
├── scrapers/            # 爬虫模块
│   ├── base.js          # 基类（必读）
│   ├── amazon.js
│   ├── walmart.js
│   ├── costco.js
│   └── samsclub.js
│
├── services/            # 业务逻辑
│   ├── compareService.js    # 比价服务（核心）
│   ├── mcpService.js        # MCP 封装
│   ├── currencyService.js   # 货币转换
│   └── shippingService.js   # 运费计算
│
├── routes/              # API 路由
│   ├── auth.js          # 认证路由
│   └── compare.js       # 比价路由
│
├── middleware/          # 中间件
│   ├── auth.js          # JWT 认证
│   └── errorHandler.js  # 错误处理
│
└── server.js            # 入口文件
```

## 核心概念

### 1. 爬虫基类（BaseScraper）

所有爬虫都继承自 `BaseScraper`，必须实现 `search()` 方法。

```javascript
// backend/src/scrapers/base.js
export class BaseScraper {
  constructor(platform) {
    this.platform = platform;
  }

  // 子类必须实现
  async search(query, destination, mcpService) {
    throw new Error('子类必须实现 search 方法');
  }

  // 工具方法
  normalizePrice(priceStr)  // 标准化价格
  formatResult(data)        // 格式化输出
  delay(ms)                 // 延迟
}
```

### 2. 创建新爬虫

**步骤**：

1. 创建新文件 `backend/src/scrapers/yourplatform.js`
2. 继承 `BaseScraper`
3. 实现 `search()` 方法
4. 在 `compareService.js` 中注册

**示例**：

```javascript
import { BaseScraper } from './base.js';

export class YourPlatformScraper extends BaseScraper {
  constructor() {
    super('YourPlatform');
    this.baseUrl = 'https://yourplatform.com';
  }

  async search(query, destination, mcpService) {
    try {
      // 1. 导航到搜索页
      const searchUrl = `${this.baseUrl}/search?q=${encodeURIComponent(query)}`;
      await mcpService.navigate(searchUrl);
      await mcpService.delay(3000);

      // 2. 提取商品数据
      const productData = await mcpService.evaluate(`
        (function() {
          const product = document.querySelector('.product-item');
          if (!product) return null;

          return {
            title: product.querySelector('.title')?.textContent,
            price: product.querySelector('.price')?.textContent,
            link: product.querySelector('a')?.href,
            imageUrl: product.querySelector('img')?.src
          };
        })()
      `);

      if (!productData) {
        return this.formatResult({
          title: '未找到商品',
          available: false
        });
      }

      // 3. 返回标准化结果
      return this.formatResult({
        title: productData.title,
        price: this.normalizePrice(productData.price),
        currency: 'USD',
        shipping: 10,
        link: productData.link,
        imageUrl: productData.imageUrl,
        deliveryDays: '7-14'
      });

    } catch (error) {
      console.error(`❌ [YourPlatform] 爬取失败: ${error.message}`);
      return this.formatResult({
        title: '爬取失败',
        available: false,
        error: error.message
      });
    }
  }
}
```

4. 注册爬虫：

```javascript
// backend/src/services/compareService.js
import { YourPlatformScraper } from '../scrapers/yourplatform.js';

export class CompareService {
  constructor() {
    this.scrapers = {
      amazon: new AmazonScraper(),
      walmart: new WalmartScraper(),
      costco: new CostcoScraper(),
      samsclub: new SamsClubScraper(),
      yourplatform: new YourPlatformScraper()  // 添加这行
    };
    // ...
  }

  async compare(query, destination, userId, mcpService) {
    // ...
    const results = await Promise.all([
      this.scrapers.amazon.search(query, destination, mcpService),
      this.scrapers.walmart.search(query, destination, mcpService),
      this.scrapers.costco.search(query, destination, mcpService),
      this.scrapers.samsclub.search(query, destination, mcpService),
      this.scrapers.yourplatform.search(query, destination, mcpService)  // 添加这行
    ]);
    // ...
  }
}
```

### 3. MCP 服务使用

`McpService` 封装了 Puppeteer MCP 工具，提供统一接口。

**常用方法**：

```javascript
// 页面导航
await mcpService.navigate('https://example.com');

// 执行 JavaScript
const data = await mcpService.evaluate(`
  (function() {
    return document.title;
  })()
`);

// 点击元素
await mcpService.click('.button');

// 填充表单
await mcpService.fill('#search-input', 'iPhone 15');

// 等待元素
await mcpService.waitForSelector('.product-list');

// 获取文本
const text = await mcpService.getText('.price');

// 检查元素存在
const exists = await mcpService.exists('.out-of-stock');

// 延迟
await mcpService.delay(2000);
```

### 4. 货币转换

使用 `CurrencyService` 进行货币转换。

```javascript
import { CurrencyService } from './services/currencyService.js';

const currencyService = new CurrencyService();

// 获取汇率
const rate = await currencyService.getRate('USD', 'CNY');
console.log(`1 USD = ${rate} CNY`);

// 转换金额
const amount = await currencyService.convert(100, 'USD', 'CNY');
console.log(`100 USD = ${amount} CNY`);

// 批量转换
const items = [
  { price: 100, currency: 'USD' },
  { price: 200, currency: 'EUR' }
];
const converted = await currencyService.convertAll(items, 'CNY');
```

### 5. 运费计算

使用 `ShippingService` 计算运费。

```javascript
import { ShippingService } from './services/shippingService.js';

const shippingService = new ShippingService();

// 计算运费
const shipping = shippingService.calculate('香港', {
  method: 'standard',  // 或 'express'
  weight: 1,           // 磅
  value: 999           // 美元
});

console.log(shipping);
// {
//   destination: 'HK',
//   method: 'standard',
//   cost: 20.00,
//   deliveryDays: '10-15',
//   supportsInternational: true,
//   currency: 'USD'
// }
```

## API 开发

### 添加新路由

1. 在 `backend/src/routes/` 创建路由文件
2. 在 `server.js` 中注册路由

```javascript
// backend/src/routes/products.js
import express from 'express';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, async (req, res) => {
  try {
    // 业务逻辑
    res.json({
      success: true,
      data: []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

export default router;
```

```javascript
// backend/src/server.js
import productRoutes from './routes/products.js';

app.use('/api/products', productRoutes);
```

### 添加中间件

```javascript
// backend/src/middleware/rateLimit.js
export const rateLimit = (req, res, next) => {
  // 限流逻辑
  next();
};
```

## 前端开发

### 添加新页面

1. 在 `frontend/src/views/` 创建页面组件
2. 在 `router/index.js` 中注册路由

```vue
<!-- frontend/src/views/NewPage.vue -->
<template>
  <div class="new-page">
    <h1>{{ $t('newPage.title') }}</h1>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const data = ref([]);
</script>
```

```javascript
// frontend/src/router/index.js
import NewPage from '../views/NewPage.vue';

const routes = [
  // ...
  {
    path: '/new-page',
    name: 'NewPage',
    component: NewPage,
    meta: { requiresAuth: true }
  }
];
```

### 调用 API

```javascript
// frontend/src/utils/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

## 调试技巧

### 1. 后端调试

```javascript
// 添加详细日志
console.log(`🔍 [Platform] 开始搜索: ${query}`);
console.log(`✅ [Platform] 找到商品: ${title}`);
console.log(`❌ [Platform] 爬取失败: ${error.message}`);

// 使用 Node.js 调试器
node --inspect src/server.js
```

### 2. 爬虫调试

```javascript
// 截图调试
await mcpService.screenshot('debug-screenshot', {
  width: 1920,
  height: 1080
});

// 打印页面 HTML
const html = await mcpService.evaluate(`
  document.documentElement.outerHTML
`);
console.log(html);
```

### 3. 前端调试

```javascript
// Vue DevTools
// 安装浏览器扩展

// 控制台调试
console.log('API Response:', response.data);
```

## 测试

### 单元测试

```javascript
// 测试爬虫
import { AmazonScraper } from './scrapers/amazon.js';

const scraper = new AmazonScraper();
const result = await scraper.search('iPhone 15', 'HK', mcpService);

console.assert(result.platform === 'Amazon');
console.assert(result.price > 0);
```

### API 测试

```bash
# 使用 curl
curl -X POST http://localhost:3000/api/compare \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query":"iPhone 15","destination":"香港"}'
```

## 性能优化

### 1. 缓存策略

```javascript
// 价格缓存 1 小时
cacheResults(query, destination, data) {
  const cacheKey = `compare:${query}:${destination}`.toLowerCase();
  global.memoryStore.priceCache.set(cacheKey, {
    data,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000)
  });
}
```

### 2. 并发控制

```javascript
// 使用 Promise.all 并发爬取
const results = await Promise.all([
  scraper1.search(),
  scraper2.search(),
  scraper3.search()
]);
```

### 3. 请求限流

```javascript
// 添加延迟避免被封
await this.delay(Math.random() * 2000 + 1000);
```

## 常见问题

### 1. 爬虫被封怎么办？

- 增加随机延迟
- 使用代理 IP
- 模拟真实用户行为
- 降低请求频率

### 2. 页面结构变化怎么办？

- 使用多个选择器作为备选
- 定期检查和更新选择器
- 添加错误处理

### 3. 如何处理动态加载内容？

```javascript
// 等待元素出现
await mcpService.waitForSelector('.product-list');

// 滚动加载更多
await mcpService.evaluate(`
  window.scrollTo(0, document.body.scrollHeight);
`);
await mcpService.delay(2000);
```

## 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 代码规范

- 使用 ES6+ 语法
- 组件命名：PascalCase
- 变量命名：camelCase
- 添加必要的注释
- 遵循 ESLint 规则

## 资源链接

- [Vue 3 文档](https://vuejs.org/)
- [Express.js 文档](https://expressjs.com/)
- [Puppeteer 文档](https://pptr.dev/)
- [TailwindCSS 文档](https://tailwindcss.com/)

---

**祝你开发愉快！** 🚀
