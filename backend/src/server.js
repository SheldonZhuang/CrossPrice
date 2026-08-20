import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import compareRoutes from './routes/compare.js';

// 加载环境变量
dotenv.config();

// 创建 Express 应用
const app = express();

// 内存存储（替代 MongoDB）
global.memoryStore = {
  users: [],
  searchHistory: [],
  priceCache: new Map()
};

// 中间件
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 请求日志
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'PriceCompare API 运行正常（内存模式）',
    timestamp: new Date(),
    storage: 'memory',
    stats: {
      users: global.memoryStore.users.length,
      history: global.memoryStore.searchHistory.length,
      cache: global.memoryStore.priceCache.size
    }
  });
});

// API 路由
app.use('/api/auth', authRoutes);
app.use('/api/compare', compareRoutes);

// 404 处理
app.use(notFound);

// 错误处理
app.use(errorHandler);

// 启动服务器
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════╗
║                                           ║
║   🚀 PriceCompare API 已启动              ║
║                                           ║
║   📍 地址: http://localhost:${PORT}        ║
║   🌍 环境: ${process.env.NODE_ENV || 'development'}                    ║
║   💾 存储: 内存模式 (Memory Store)         ║
║   📅 时间: ${new Date().toLocaleString('zh-CN')}   ║
║                                           ║
║   ⚠️  注意: 重启后数据会丢失              ║
║                                           ║
╚═══════════════════════════════════════════╝
  `);
});

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('👋 收到 SIGTERM 信号，正在关闭服务器...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n👋 收到 SIGINT 信号，正在关闭服务器...');
  process.exit(0);
});
