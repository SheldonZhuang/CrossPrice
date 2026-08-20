# PriceCompare - 全球比价工具

一个基于 Vue 3 + Node.js + Puppeteer 的跨平台商品比价工具，支持 Amazon、Walmart、Costco 等海外电商平台。

## 功能特性

- ✅ 多平台比价（Amazon、Walmart、Costco、Sam's Club）
- ✅ 用户认证系统（注册/登录）
- ✅ 搜索历史保存
- ✅ 多语言支持（中文/英文）
- ✅ 响应式设计（手机/平板/电脑）
- ✅ 价格缓存机制（减少爬取频率）
- ✅ 智能运费计算（支持全球主要城市）
- ✅ 实时货币转换
- ✅ Puppeteer MCP 集成

## 技术栈

### 后端
- Node.js 18+
- Express
- MongoDB + Mongoose
- JWT 认证
- Puppeteer (通过 MCP 工具)

### 前端
- Vue 3
- Vite
- Vue Router
- Pinia (状态管理)
- Vue I18n (国际化)
- TailwindCSS

## 快速开始

### 1. 安装依赖

```bash
# 后端
cd backend
npm install

# 前端
cd frontend
npm install
```

### 2. 配置环境变量

复制 `backend/.env.example` 为 `backend/.env`，并修改配置：

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/pricecompare
JWT_SECRET=your-secret-key
FRONTEND_URL=http://localhost:5173
```

### 3. 启动 MongoDB

```bash
# 使用 Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# 或使用本地安装的 MongoDB
mongod
```

### 4. 启动开发服务器

```bash
# 后端（终端 1）
cd backend
npm run dev

# 前端（终端 2）
cd frontend
npm run dev
```

访问 http://localhost:5173 查看应用。

## 项目结构

```
PriceCompare/
├── backend/                 # Node.js 后端
│   ├── src/
│   │   ├── config/         # 配置文件
│   │   │   ├── database.js
│   │   │   └── platforms.js    # 平台配置
│   │   ├── models/         # 数据模型
│   │   ├── scrapers/       # 爬虫模块
│   │   │   ├── base.js
│   │   │   ├── amazon.js
│   │   │   ├── walmart.js
│   │   │   ├── costco.js
│   │   │   └── samsclub.js     # Sam's Club 爬虫
│   │   ├── services/       # 业务逻辑
│   │   │   ├── compareService.js
│   │   │   ├── mcpService.js   # MCP 服务封装
│   │   │   ├── currencyService.js  # 货币转换
│   │   │   └── shippingService.js  # 运费计算
│   │   ├── routes/         # API 路由
│   │   ├── middleware/     # 中间件
│   │   └── server.js       # 入口文件
│   └── package.json
│
├── frontend/               # Vue 3 前端
│   ├── src/
│   │   ├── components/    # 组件
│   │   ├── views/         # 页面
│   │   ├── stores/        # Pinia stores
│   │   ├── router/        # 路由配置
│   │   ├── i18n/          # 国际化
│   │   └── utils/         # 工具函数
│   └── package.json
│
└── README.md
```

## API 接口

### 认证
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/me` - 获取当前用户

### 比价
- `POST /api/compare` - 执行比价
- `GET /api/compare/history` - 获取搜索历史
- `DELETE /api/compare/history/:id` - 删除历史记录

## 重要说明

### Puppeteer MCP 集成

项目已集成 Puppeteer MCP 工具，支持以下功能：

- `navigate()` - 页面导航
- `evaluate()` - 执行 JavaScript
- `click()` - 点击元素
- `fill()` - 填充表单
- `screenshot()` - 页面截图

MCP 服务封装在 `backend/src/services/mcpService.js` 中，提供统一的接口。

### 支持的平台

| 平台 | 状态 | 国际运输 | 会员制 |
|------|------|----------|--------|
| Amazon | ✅ | 是 | 否 |
| Walmart | ✅ | 部分 | 否 |
| Costco | ✅ | 否 | 是 |
| Sam's Club | ✅ | 否 | 是 |

### 支持的收货地区

- 🇺🇸 北美：美国、加拿大、墨西哥
- 🇨🇳 亚洲：中国、香港、台湾、日本、韩国、新加坡等
- 🇬🇧 欧洲：英国、德国、法国、意大利、西班牙等
- 🇦🇺 大洋洲：澳大利亚、新西兰

### 货币支持

支持 10+ 种主要货币的实时转换：
- USD（美元）、CNY（人民币）、EUR（欧元）
- GBP（英镑）、JPY（日元）、HKD（港币）
- AUD（澳元）、CAD（加元）、SGD（新加坡元）、KRW（韩元）

### 反爬虫策略

为了避免被封禁，建议：
1. 使用代理 IP 池
2. 添加随机延迟
3. 使用真实的 User-Agent
4. 限制请求频率

### 法律合规

- 遵守各平台的服务条款
- 添加免责声明
- 不要用于商业用途（除非获得授权）

## 部署

### 后端部署（云服务器）

```bash
# 安装 PM2
npm install -g pm2

# 启动应用
cd backend
pm2 start src/server.js --name pricecompare-api

# 设置开机自启
pm2 startup
pm2 save
```

### 前端部署（Vercel/Netlify）

```bash
cd frontend
npm run build

# 部署到 Vercel
vercel --prod

# 或部署到 Netlify
netlify deploy --prod
```

### MongoDB Atlas（云数据库）

1. 注册 [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. 创建免费集群
3. 获取连接字符串
4. 更新 `.env` 中的 `MONGODB_URI`

## 开发计划

- [x] 添加 Sam's Club 平台
- [x] 实现货币转换服务
- [x] 实现智能运费计算
- [x] 集成 Puppeteer MCP
- [ ] 添加价格趋势图表
- [ ] 添加价格提醒功能
- [ ] 支持商品收藏
- [ ] 优化爬虫性能
- [ ] 添加代理池支持
- [ ] 移动端 App（React Native）

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！
