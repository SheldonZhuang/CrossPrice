import express from 'express';
import { CompareService } from '../services/compareService.js';
import { closeBrowser } from '../scrapers/puppeteerBrowser.js';

const router = express.Router();
const compareService = new CompareService();

router.post('/', async (req, res, next) => {
  try {
    const { query, destination } = req.body;
    if (!query || !destination) {
      return res.status(400).json({ success: false, message: '请提供商品关键词和收货地址' });
    }
    const data = await compareService.compare(query, destination);
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

router.get('/history', (req, res) => {
  res.json({ success: true, data: global.memoryStore.searchHistory.slice(-20).reverse() });
});

process.on('SIGINT', async () => { await closeBrowser(); process.exit(0); });
process.on('SIGTERM', async () => { await closeBrowser(); process.exit(0); });

export default router;
