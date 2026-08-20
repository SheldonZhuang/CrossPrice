# PriceCompare 架构设计文档

## 系统架构概览

```
┌─────────────────────────────────────────────────────────────┐
│                         用户界面层                            │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Vue 3 前端 (http://localhost:5173)                  │   │
│  │  - 搜索界面                                           │   │
│  │  - 结果展示                                           │   │
│  │  - 历史记录                                           │   │
│  │  - 用户设置                                           │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↓ HTTP/REST API
┌─────────────────────────────────────────────────────────────┐
│                      API 网关层                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Express.js (http://localhost:3000)                  │   │
│  │  - 路由管理                                           │   │
│  │  - JWT 认证                                           │   │
│  │  - 错误处理                                           │   │
│  │  - CORS 配置                                          │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      业务逻辑层                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  CompareService - 比价协调服务                        │   │
│  │  - 并发爬取管理                                       │   │
│  │  - 结果聚合                                           │   │
│  │  - 最优选择计算                                       │   │
│  │  - 缓存管理                                           │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  CurrencyService - 货币转换服务                       │   │
│  │  - 实时汇率获取                                       │   │
│  │  - 汇率缓存                                           │   │
│  │  - 批量转换                                           │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  ShippingService - 运费计算服务                       │   │
│  │  - 目的地解析                                         │   │
│  │  - 运费估算                                           │   │
│  │  - 配送时间预估                                       │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      爬虫层                                  │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  McpService - Puppeteer MCP 封装                      │   │
│  │  - 页面导航                                           │   │
│  │  - JavaScript 执行                                    │   │
│  │  - 元素操作                                           │   │
│  │  - 截图功能                                           │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌──────────────┐   │
│  │ Amazon  │  │ Walmart │  │ Costco  │  │ Sam's Club   │   │
│  │ Scraper │  │ Scraper │  │ Scraper │  │ Scraper      │   │
│  └─────────┘  └─────────┘  └─────────┘  └──────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      外部服务层                              │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐   │
│  │ Amazon.com   │  │ Walmart.com  │  │ Costco.com      │   │
│  └──────────────┘  └──────────────┘  └─────────────────┘   │
│  ┌──────────────┐  ┌──────────────────────────────────┐    │
│  │ SamsClub.com │  │ ExchangeRate API                 │    │
│  └──────────────┘  └──────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

## 核心模块设计

### 1. CompareService（比价服务）

**职责**：
- 协调多个爬虫并发执行
- 聚合和标准化结果
- 计算最优选择
- 管理缓存

**关键方法**：
```javascript
async compare(query, destination, userId, mcpService)
  ├─ checkCache() - 检查缓存
  ├─ Promise.all([爬虫并发执行])
  ├─ enhanceShippingInfo() - 增强运费信息
  ├─ findBestDeal() - 计算最优选择
  └─ cacheResults() - 缓存结果
```

**数据流**：
```
用户输入 → 检查缓存 → 并发爬取 → 数据标准化 → 运费增强 →
货币转换 → 排序比较 → 返回结果 → 保存历史 → 缓存结果
```

### 2. McpService（MCP 服务封装）

**职责**：
- 封装 Puppeteer MCP 工具
- 提供统一的浏览器操作接口
- 错误处理和日志记录

**关键方法**：
```javascript
class McpService {
  navigate(url)           // 页面导航
  evaluate(script)        // 执行 JS
  click(selector)         // 点击元素
  fill(selector, value)   // 填充表单
  waitForSelector()       // 等待元素
  getText(selector)       // 获取文本
  exists(selector)        // 检查元素存在
}
```

### 3. BaseScraper（爬虫基类）

**职责**：
- 定义爬虫接口
- 提供通用工具方法
- 标准化数据格式

**继承关系**：
```
BaseScraper (抽象基类)
    ├─ AmazonScraper
    ├─ WalmartScraper
    ├─ CostcoScraper
    └─ SamsClubScraper
```

**标准化输出格式**：
```javascript
{
  platform: string,        // 平台名称
  productTitle: string,    // 商品标题
  price: number,           // 价格
  currency: string,        // 货币
  shipping: number,        // 运费
  total: number,           // 总价
  link: string,            // 商品链接
  imageUrl: string,        // 图片链接
  deliveryDays: string,    // 配送时间
  available: boolean,      // 是否可用
  scrapedAt: Date         // 爬取时间
}
```

### 4. CurrencyService（货币服务）

**职责**：
- 获取实时汇率
- 货币转换
- 汇率缓存

**数据源**：
- exchangerate-api.com（免费 API）
- 缓存时间：1 小时

**支持货币**：
USD, CNY, EUR, GBP, JPY, HKD, AUD, CAD, SGD, KRW

### 5. ShippingService（运费服务）

**职责**：
- 解析目的地
- 计算运费
- 预估配送时间

**运费计算公式**：
```
基础运费 = baseRates[国家][运输方式]
重量附加费 = (重量 - 1) × $5 (超过1磅)
保险费 = 商品价值 × 10% (超过$500)
总运费 = 基础运费 + 重量附加费 + 保险费
```

## 数据流设计

### 比价请求流程

```
1. 用户发起请求
   POST /api/compare
   { query: "iPhone 15", destination: "香港" }

2. JWT 认证
   protect 中间件验证 token

3. 检查缓存
   cacheKey = "compare:iphone 15:香港"
   如果缓存存在且未过期 → 直接返回

4. 并发爬取
   Promise.all([
     amazonScraper.search(),
     walmartScraper.search(),
     costcoScraper.search(),
     samsclubScraper.search()
   ])

5. 数据处理
   - 过滤不可用商品
   - 增强运费信息
   - 货币转换（如需要）

6. 计算最优选择
   - 按总价排序
   - 计算节省金额

7. 保存历史
   global.memoryStore.searchHistory.push()

8. 缓存结果
   缓存 1 小时

9. 返回结果
   { results, bestDeal, timestamp }
```

### 爬虫执行流程

```
1. 初始化
   scraper = new AmazonScraper()
   mcpService = new McpService(mcpTools)

2. 导航到搜索页
   await mcpService.navigate(searchUrl)

3. 等待页面加载
   await mcpService.delay(3000)

4. 提取商品数据
   productData = await mcpService.evaluate(`
     // 提取标题、价格、链接等
   `)

5. 访问详情页（可选）
   await mcpService.navigate(productLink)

6. 提取详细信息
   - 运费信息
   - 库存状态
   - 国际运输支持

7. 标准化数据
   return formatResult({
     title, price, shipping, link, ...
   })

8. 错误处理
   catch (error) {
     return formatResult({ available: false })
   }
```

## 缓存策略

### 三级缓存

1. **比价结果缓存**
   - 键：`compare:${query}:${destination}`
   - 过期时间：1 小时
   - 存储：内存 Map

2. **汇率缓存**
   - 键：`${from}_${to}`
   - 过期时间：1 小时
   - 存储：内存 Map

3. **搜索历史**
   - 存储：内存数组
   - 持久化：无（重启丢失）

### 缓存失效策略

- 时间过期：自动失效
- 手动清除：重启服务
- 未来改进：Redis 持久化

## 错误处理

### 分层错误处理

1. **爬虫层**
   ```javascript
   try {
     // 爬取逻辑
   } catch (error) {
     return formatResult({ available: false, error })
   }
   ```

2. **服务层**
   ```javascript
   // 单个爬虫失败不影响其他爬虫
   const results = await Promise.all([...])
   const available = results.filter(r => r.available)
   ```

3. **API 层**
   ```javascript
   try {
     // 业务逻辑
   } catch (error) {
     next(error) // 传递给错误处理中间件
   }
   ```

4. **全局错误处理**
   ```javascript
   app.use(errorHandler)
   ```

## 性能优化

### 1. 并发爬取
- 使用 `Promise.all()` 同时爬取所有平台
- 单个平台失败不影响其他平台

### 2. 缓存机制
- 相同搜索 1 小时内直接返回缓存
- 汇率缓存减少 API 调用

### 3. 延迟加载
- 只在需要时访问详情页
- 减少不必要的网络请求

### 4. 请求限流
- 建议：每分钟不超过 10 次
- 未来：添加 rate-limiter 中间件

## 安全考虑

### 1. 认证授权
- JWT token 认证
- 密码 bcrypt 加密
- token 过期机制

### 2. 输入验证
- 搜索关键词长度限制
- 目的地格式验证
- SQL 注入防护（使用 Mongoose）

### 3. 反爬虫应对
- 随机延迟
- User-Agent 轮换
- 代理池（未来）

### 4. 数据安全
- 不存储敏感信息
- HTTPS 传输（生产环境）
- CORS 配置

## 扩展性设计

### 添加新平台

1. 创建爬虫类
   ```javascript
   // backend/src/scrapers/newplatform.js
   export class NewPlatformScraper extends BaseScraper {
     async search(query, destination, mcpService) {
       // 实现爬取逻辑
     }
   }
   ```

2. 注册到 CompareService
   ```javascript
   this.scrapers = {
     ...
     newplatform: new NewPlatformScraper()
   }
   ```

3. 更新平台配置
   ```javascript
   // backend/src/config/platforms.js
   NEWPLATFORM: { ... }
   ```

### 添加新功能

- **价格趋势**：添加 PriceTrendService
- **价格提醒**：添加 AlertService + 定时任务
- **商品收藏**：添加 FavoriteService + 数据模型

## 部署架构

### 开发环境
```
本地开发
├─ 前端: localhost:5173 (Vite Dev Server)
├─ 后端: localhost:3000 (Nodemon)
└─ 存储: 内存 (global.memoryStore)
```

### 生产环境（建议）
```
云服务器
├─ 前端: Vercel/Netlify (静态托管)
├─ 后端: AWS EC2/DigitalOcean (Node.js + PM2)
├─ 数据库: MongoDB Atlas (云数据库)
├─ 缓存: Redis (云缓存)
└─ 代理: Nginx (反向代理 + HTTPS)
```

## 技术栈总结

### 后端
- **框架**：Express.js
- **认证**：JWT + bcryptjs
- **爬虫**：Puppeteer MCP
- **HTTP 客户端**：Axios
- **存储**：内存（开发）/ MongoDB（生产）

### 前端
- **框架**：Vue 3
- **构建工具**：Vite
- **路由**：Vue Router
- **状态管理**：Pinia
- **国际化**：Vue I18n
- **样式**：TailwindCSS

### 工具
- **开发**：Nodemon
- **部署**：PM2
- **版本控制**：Git

---

**设计原则**：
- 模块化：每个服务职责单一
- 可扩展：易于添加新平台和功能
- 容错性：单点失败不影响整体
- 性能优先：并发 + 缓存
- 安全第一：认证 + 验证 + 加密
