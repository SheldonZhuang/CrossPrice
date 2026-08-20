# PriceCompare 快速参考

## 🚀 快速启动

```bash
# 启动后端
cd backend && npm run dev

# 启动前端
cd frontend && npm run dev
```

访问：http://localhost:5173

## 📁 核心文件

| 文件 | 说明 |
|------|------|
| `backend/src/services/compareService.js` | 比价核心逻辑 |
| `backend/src/services/mcpService.js` | Puppeteer MCP 封装 |
| `backend/src/scrapers/base.js` | 爬虫基类 |
| `backend/src/config/platforms.js` | 平台配置 |

## 🔌 API 端点

```bash
# 认证
POST /api/auth/register    # 注册
POST /api/auth/login       # 登录
GET  /api/auth/me          # 获取用户信息

# 比价
POST   /api/compare              # 执行比价
GET    /api/compare/history      # 获取历史
DELETE /api/compare/history/:id  # 删除历史
```

## 🛒 支持平台

- ✅ Amazon
- ✅ Walmart
- ✅ Costco
- ✅ Sam's Club

## 🌍 支持地区

**北美**：US, CA, MX
**亚洲**：CN, HK, TW, JP, KR, SG
**欧洲**：GB, DE, FR, IT, ES
**大洋洲**：AU, NZ

## 💱 支持货币

USD, CNY, EUR, GBP, JPY, HKD, AUD, CAD, SGD, KRW

## 🔧 添加新平台（3 步）

### 1. 创建爬虫

```javascript
// backend/src/scrapers/newplatform.js
import { BaseScraper } from './base.js';

export class NewPlatformScraper extends BaseScraper {
  constructor() {
    super('NewPlatform');
    this.baseUrl = 'https://newplatform.com';
  }

  async search(query, destination, mcpService) {
    // 实现爬取逻辑
  }
}
```

### 2. 注册到服务

```javascript
// backend/src/services/compareService.js
import { NewPlatformScraper } from '../scrapers/newplatform.js';

this.scrapers = {
  // ...
  newplatform: new NewPlatformScraper()
};
```

### 3. 添加到并发列表

```javascript
const results = await Promise.all([
  // ...
  this.scrapers.newplatform.search(query, destination, mcpService)
]);
```

## 🧪 测试命令

```bash
# 健康检查
curl http://localhost:3000/health

# 登录测试
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# 比价测试
curl -X POST http://localhost:3000/api/compare \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query":"iPhone 15","destination":"香港"}'
```

## 📊 数据格式

### 请求格式

```json
{
  "query": "商品名称或链接",
  "destination": "香港" // 或 "HK"
}
```

### 响应格式

```json
{
  "success": true,
  "data": {
    "results": [
      {
        "platform": "Amazon",
        "productTitle": "商品标题",
        "price": 999.99,
        "shipping": 20.00,
        "total": 1019.99,
        "currency": "USD",
        "link": "https://...",
        "deliveryDays": "10-15",
        "available": true
      }
    ],
    "bestDeal": {
      "platform": "Amazon",
      "total": 1019.99,
      "savings": 30.00
    }
  }
}
```

## 🛠️ 常用工具方法

### McpService

```javascript
await mcpService.navigate(url)
await mcpService.evaluate(script)
await mcpService.click(selector)
await mcpService.fill(selector, value)
await mcpService.getText(selector)
await mcpService.exists(selector)
await mcpService.delay(ms)
```

### CurrencyService

```javascript
await currencyService.getRate('USD', 'CNY')
await currencyService.convert(100, 'USD', 'CNY')
await currencyService.convertAll(items, 'USD')
```

### ShippingService

```javascript
shippingService.calculate('香港', {
  method: 'standard',
  weight: 1,
  value: 999
})
```

## 📝 环境变量

```env
PORT=3000
JWT_SECRET=your-secret-key
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

## 🐛 调试技巧

### 查看日志

```bash
# 后端日志会显示：
🔍 [Amazon] 开始搜索: iPhone 15
✅ [Amazon] 找到商品: Apple iPhone 15 Pro...
💰 获取汇率: USD -> CNY
```

### 常见问题

1. **爬虫失败** → 检查网络，查看日志
2. **MCP 不可用** → 自动切换到模拟模式
3. **运费不准** → 运费是估算值，仅供参考
4. **汇率延迟** → 汇率缓存 1 小时

## 📚 文档索引

- [README.md](./README.md) - 项目说明
- [USAGE.md](./USAGE.md) - 详细使用指南
- [ARCHITECTURE.md](./ARCHITECTURE.md) - 架构设计
- [DEVELOPER.md](./DEVELOPER.md) - 开发者指南
- [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md) - 项目总结

## ⚡ 性能优化

- ✅ 并发爬取（4 个平台同时）
- ✅ 结果缓存（1 小时）
- ✅ 汇率缓存（1 小时）
- ✅ 智能延迟（避免封禁）

## 🔒 安全注意

- ✅ JWT 认证
- ✅ 密码加密（bcrypt）
- ✅ CORS 配置
- ✅ 错误处理
- ⚠️ 生产环境需添加限流

## 📞 技术支持

遇到问题？查看：
1. 后端控制台日志
2. 浏览器开发者工具
3. 项目文档
4. GitHub Issues

---

**快速参考版本**：v1.0
**更新日期**：2026-02-13
