# PriceCompare 使用指南

## 快速开始

### 1. 环境要求

- Node.js 18+
- npm 或 yarn
- Claude Code CLI（用于 Puppeteer MCP）

### 2. 安装步骤

```bash
# 克隆项目
cd D:\sheldonproject\PriceCompare

# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

### 3. 配置环境变量

复制 `backend/.env.example` 为 `backend/.env`：

```env
PORT=3000
JWT_SECRET=your-secret-key-here
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

### 4. 启动服务

```bash
# 方式 1: 使用启动脚本（Windows）
start-dev.bat

# 方式 2: 手动启动
# 终端 1 - 后端
cd backend
npm run dev

# 终端 2 - 前端
cd frontend
npm run dev
```

访问 http://localhost:5173 查看应用。

## 使用 Puppeteer MCP

### 在 Claude Code 中运行

PriceCompare 需要 Puppeteer MCP 工具来爬取网页数据。

1. 确保已安装 Claude Code CLI
2. 在项目目录中启动 Claude Code
3. MCP 工具会自动加载

### 测试 MCP 集成

```bash
# 启动后端
cd backend
npm run dev

# 发送测试请求
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "query": "iPhone 15",
    "destination": "香港"
  }'
```

## API 使用

### 认证

#### 注册
```bash
POST /api/auth/register
Content-Type: application/json

{
  "username": "testuser",
  "email": "test@example.com",
  "password": "password123"
}
```

#### 登录
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "password123"
}
```

返回：
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "123",
      "username": "testuser",
      "email": "test@example.com"
    }
  }
}
```

### 比价

#### 执行比价
```bash
POST /api/compare
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "query": "iPhone 15 Pro",
  "destination": "香港"
}
```

返回：
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "platform": "Amazon",
        "productTitle": "Apple iPhone 15 Pro 256GB",
        "price": 999.99,
        "shipping": 20.00,
        "total": 1019.99,
        "currency": "USD",
        "link": "https://amazon.com/...",
        "deliveryDays": "10-15",
        "available": true
      },
      {
        "platform": "Walmart",
        "productTitle": "iPhone 15 Pro 256GB",
        "price": 1049.99,
        "shipping": 0,
        "total": 1049.99,
        "currency": "USD",
        "link": "https://walmart.com/...",
        "deliveryDays": "3-5",
        "available": true
      }
    ],
    "bestDeal": {
      "platform": "Amazon",
      "total": 1019.99,
      "savings": 30.00
    },
    "destination": "HK",
    "timestamp": "2026-02-13T10:30:00.000Z"
  }
}
```

#### 获取搜索历史
```bash
GET /api/compare/history?limit=20
Authorization: Bearer YOUR_TOKEN
```

#### 删除历史记录
```bash
DELETE /api/compare/history/:id
Authorization: Bearer YOUR_TOKEN
```

## 支持的目的地格式

### 城市名称（中文）
- 香港、澳门、台北
- 北京、上海、广州、深圳
- 东京、首尔、新加坡
- 纽约、洛杉矶、伦敦

### 国家代码（2位字母）
- US（美国）
- HK（香港）
- CN（中国）
- JP（日本）
- GB（英国）

## 常见问题

### 1. 爬虫失败怎么办？

**原因**：
- 网站反爬虫机制
- 网络连接问题
- 页面结构变化

**解决方案**：
- 检查网络连接
- 等待几分钟后重试
- 查看后端日志获取详细错误信息

### 2. 为什么有些平台没有结果？

**原因**：
- 商品在该平台不可用
- 不支持国际运输
- 爬取失败

**解决方案**：
- 尝试更通用的搜索关键词
- 检查平台是否支持你的目的地

### 3. 运费计算准确吗？

运费是**估算值**，基于：
- 目的地国家/地区
- 商品重量（默认 1 磅）
- 运输方式（标准/快递）

实际运费以平台结算页面为准。

### 4. 货币转换实时吗？

是的，使用 exchangerate-api.com 的实时汇率，缓存 1 小时。

### 5. 需要会员才能购买吗？

- **Costco**：需要会员
- **Sam's Club**：需要会员
- **Amazon**：不需要（Prime 会员有额外优惠）
- **Walmart**：不需要

## 性能优化

### 缓存机制

比价结果会缓存 1 小时，相同的搜索会直接返回缓存结果。

### 并发爬取

所有平台同时爬取，不是串行执行，大大提高速度。

### 请求限流

建议：
- 每分钟不超过 10 次比价请求
- 避免频繁搜索相同商品

## 开发调试

### 查看日志

```bash
# 后端日志
cd backend
npm run dev

# 日志会显示：
# 🔍 [Amazon] 开始搜索: iPhone 15
# ✅ [Amazon] 找到商品: Apple iPhone 15 Pro...
# 💰 获取汇率: USD -> CNY
```

### 模拟模式

如果 Puppeteer MCP 不可用，系统会自动切换到模拟模式：

```
⚠️ Puppeteer MCP 工具未找到，使用模拟模式
[模拟] 导航到: https://amazon.com/...
```

### 测试单个爬虫

```javascript
import { AmazonScraper } from './backend/src/scrapers/amazon.js';
import { McpService } from './backend/src/services/mcpService.js';

const scraper = new AmazonScraper();
const mcpService = new McpService(mcpTools);

const result = await scraper.search('iPhone 15', '香港', mcpService);
console.log(result);
```

## 部署建议

### 生产环境配置

1. 使用真实的 MongoDB 数据库
2. 配置代理池避免 IP 封禁
3. 添加请求限流中间件
4. 使用 PM2 管理进程
5. 配置 HTTPS

### 法律合规

- 添加免责声明
- 遵守各平台服务条款
- 不要用于商业用途（除非获得授权）
- 尊重 robots.txt

## 技术支持

如有问题，请查看：
- 项目 README.md
- 后端日志输出
- GitHub Issues

---

**注意**：本工具仅供个人学习和研究使用，请遵守相关法律法规和平台服务条款。
