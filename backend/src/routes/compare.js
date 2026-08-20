import express from 'express';
import { CompareService } from '../services/compareService.js';
import { McpService } from '../services/mcpService.js';
import { RealPuppeteerService } from '../services/realPuppeteerService.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
const compareService = new CompareService();

// 全局 Puppeteer 实例（复用浏览器）
let globalPuppeteerService = null;

/**
 * 获取或创建 Puppeteer 服务实例
 */
const getPuppeteerService = async () => {
  if (!globalPuppeteerService) {
    globalPuppeteerService = new RealPuppeteerService();
    await globalPuppeteerService.init();
  }
  return globalPuppeteerService;
};

/**
 * 创建 MCP 服务实例
 * 使用真实的 Puppeteer 服务
 */
const createMcpService = async () => {
  try {
    const puppeteerService = await getPuppeteerService();
    return new McpService(puppeteerService);
  } catch (error) {
    console.error('❌ 创建 Puppeteer 服务失败:', error.message);
    console.warn('⚠️ 降级到模拟模式');

    // 降级到模拟模式
    const mockTools = {
      navigate: async ({ url }) => {
        console.log(`[模拟] 导航到: ${url}`);
      },
      evaluate: async ({ script }) => {
        console.log(`[模拟] 执行脚本`);
        return null;
      },
      click: async ({ selector }) => {
        console.log(`[模拟] 点击: ${selector}`);
      },
      fill: async ({ selector, value }) => {
        console.log(`[模拟] 填充: ${selector} = ${value}`);
      },
      select: async ({ selector, value }) => {
        console.log(`[模拟] 选择: ${selector} = ${value}`);
      },
      hover: async ({ selector }) => {
        console.log(`[模拟] 悬停: ${selector}`);
      },
      screenshot: async ({ name, width, height }) => {
        console.log(`[模拟] 截图: ${name}`);
      }
    };

    return new McpService(mockTools);
  }
};

/**
 * @route   POST /api/compare
 * @desc    执行商品比价
 * @access  Private
 */
router.post('/', protect, async (req, res, next) => {
  try {
    const { query, destination } = req.body;

    if (!query || !destination) {
      return res.status(400).json({
        success: false,
        message: '请提供搜索关键词和收货地址'
      });
    }

    // 创建 MCP 服务实例
    const mcpService = await createMcpService();

    // 执行比价
    const result = await compareService.compare(
      query,
      destination,
      req.user._id,
      mcpService
    );

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/compare/history
 * @desc    获取搜索历史
 * @access  Private
 */
router.get('/history', protect, async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const history = await compareService.getHistory(req.user._id, limit);

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/compare/history/:id
 * @desc    删除搜索历史
 * @access  Private
 */
router.delete('/history/:id', protect, async (req, res, next) => {
  try {
    const result = await compareService.deleteHistory(req.user._id, req.params.id);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
});

// 优雅关闭：在进程退出时关闭浏览器
process.on('SIGTERM', async () => {
  console.log('👋 收到 SIGTERM 信号，关闭 Puppeteer...');
  if (globalPuppeteerService) {
    await globalPuppeteerService.close();
  }
});

process.on('SIGINT', async () => {
  console.log('\n👋 收到 SIGINT 信号，关闭 Puppeteer...');
  if (globalPuppeteerService) {
    await globalPuppeteerService.close();
  }
});

export default router;
