import { AmazonScraper } from '../scrapers/amazon.js';
import { WalmartScraper } from '../scrapers/walmart.js';
import { CostcoScraper } from '../scrapers/costco.js';
import { SamsClubScraper } from '../scrapers/samsclub.js';
import { CurrencyService } from './currencyService.js';
import { ShippingService } from './shippingService.js';

/**
 * 比价服务（内存版本）
 * 协调多个爬虫并发执行，计算最优选项
 */
export class CompareService {
  constructor() {
    this.scrapers = {
      amazon: new AmazonScraper(),
      walmart: new WalmartScraper(),
      costco: new CostcoScraper(),
      samsclub: new SamsClubScraper()
    };

    this.currencyService = new CurrencyService();
    this.shippingService = new ShippingService();
  }

  /**
   * 执行比价
   * @param {string} query - 搜索关键词
   * @param {string} destination - 收货地址
   * @param {string} userId - 用户 ID
   * @param {Object} mcpService - MCP 服务实例
   * @returns {Promise<Object>} 比价结果
   */
  async compare(query, destination, userId, mcpService) {
    console.log(`\n🚀 开始比价: "${query}" -> ${destination}\n`);

    // 1. 检查缓存
    const cachedResults = this.checkCache(query, destination);
    if (cachedResults) {
      console.log('✅ 使用缓存数据');
      return cachedResults;
    }

    // 2. 并发爬取所有平台
    const results = await Promise.all([
      this.scrapers.amazon.search(query, destination, mcpService),
      this.scrapers.walmart.search(query, destination, mcpService),
      this.scrapers.costco.search(query, destination, mcpService),
      this.scrapers.samsclub.search(query, destination, mcpService)
    ]);

    // 3. 过滤可用商品
    let availableResults = results.filter(r => r.available);

    // 4. 增强运费信息
    availableResults = await this.enhanceShippingInfo(availableResults, destination);

    // 5. 统一货币（如果需要）
    // 目前所有平台都是 USD，暂时不需要转换
    // availableResults = await this.currencyService.convertAll(availableResults, 'USD');

    // 6. 计算最优选项
    const bestDeal = this.findBestDeal(availableResults);

    // 7. 保存到搜索历史（内存）
    const historyData = {
      _id: Date.now().toString(),
      userId,
      query,
      destination,
      results: availableResults,
      bestDeal,
      searchedAt: new Date()
    };

    global.memoryStore.searchHistory.push(historyData);

    // 8. 缓存结果
    this.cacheResults(query, destination, { results: availableResults, bestDeal });

    console.log(`\n✅ 比价完成！最优选择: ${bestDeal.platform} - $${bestDeal.total}\n`);

    return {
      results: availableResults,
      bestDeal,
      destination,
      timestamp: new Date()
    };
  }

  /**
   * 查找最优选项
   */
  findBestDeal(results) {
    if (results.length === 0) {
      return { platform: 'None', total: 0, savings: 0 };
    }

    // 按总价排序
    const sorted = results.sort((a, b) => a.total - b.total);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];

    return {
      platform: best.platform,
      productTitle: best.productTitle,
      price: best.price,
      shipping: best.shipping,
      total: best.total,
      link: best.link,
      savings: worst.total - best.total,
      deliveryDays: best.deliveryDays
    };
  }

  /**
   * 增强运费信息
   * 使用 ShippingService 重新计算更准确的运费
   */
  async enhanceShippingInfo(results, destination) {
    return results.map(result => {
      // 如果商品已有运费信息，保留原值
      // 否则使用 ShippingService 计算
      if (result.shipping === 0 && destination !== 'US') {
        const shippingInfo = this.shippingService.calculate(destination, {
          method: 'standard',
          weight: 1,
          value: result.price
        });

        return {
          ...result,
          shipping: shippingInfo.cost,
          deliveryDays: shippingInfo.deliveryDays,
          total: result.price + shippingInfo.cost
        };
      }

      return result;
    });
  }

  /**
   * 检查缓存（内存）
   */
  checkCache(query, destination) {
    const cacheKey = `compare:${query}:${destination}`.toLowerCase();
    const cached = global.memoryStore.priceCache.get(cacheKey);

    if (cached && cached.expiresAt > new Date()) {
      return cached.data;
    }

    return null;
  }

  /**
   * 缓存结果（内存）
   */
  cacheResults(query, destination, data) {
    const cacheKey = `compare:${query}:${destination}`.toLowerCase();

    global.memoryStore.priceCache.set(cacheKey, {
      data,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1小时
    });
  }

  /**
   * 获取搜索历史
   */
  async getHistory(userId, limit = 20) {
    return global.memoryStore.searchHistory
      .filter(h => h.userId === userId)
      .sort((a, b) => new Date(b.searchedAt) - new Date(a.searchedAt))
      .slice(0, limit);
  }

  /**
   * 删除搜索历史
   */
  async deleteHistory(userId, historyId) {
    const index = global.memoryStore.searchHistory.findIndex(
      h => h._id === historyId && h.userId === userId
    );

    if (index === -1) {
      throw new Error('历史记录不存在或无权删除');
    }

    global.memoryStore.searchHistory.splice(index, 1);
    return { message: '删除成功' };
  }
}
