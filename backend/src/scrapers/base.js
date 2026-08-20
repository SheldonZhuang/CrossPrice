/**
 * 基础爬虫类
 * 所有平台爬虫的父类
 */
export class BaseScraper {
  constructor(platform) {
    this.platform = platform;
  }

  /**
   * 搜索商品（子类必须实现）
   * @param {string} query - 搜索关键词
   * @param {string} destination - 收货地址
   * @returns {Promise<Object>} 标准化的商品数据
   */
  async search(query, destination) {
    throw new Error('子类必须实现 search 方法');
  }

  /**
   * 标准化价格格式
   * @param {string} priceStr - 价格字符串，如 "$99.99"
   * @returns {number} 数字价格
   */
  normalizePrice(priceStr) {
    if (!priceStr) return 0;

    // 移除货币符号和逗号，提取数字
    const cleaned = priceStr.replace(/[^0-9.]/g, '');
    return parseFloat(cleaned) || 0;
  }

  /**
   * 生成缓存键
   * @param {string} query - 搜索关键词
   * @param {string} destination - 收货地址
   * @returns {string} 缓存键
   */
  getCacheKey(query, destination) {
    return `${this.platform}:${query}:${destination}`.toLowerCase();
  }

  /**
   * 延迟函数（避免请求过快）
   * @param {number} ms - 延迟毫秒数
   */
  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 格式化返回数据
   */
  formatResult(data) {
    return {
      platform: this.platform,
      productTitle: data.title || '',
      price: data.price || 0,
      currency: data.currency || 'USD',
      shipping: data.shipping || 0,
      total: (data.price || 0) + (data.shipping || 0),
      available: data.available !== false,
      link: data.link || '',
      deliveryDays: data.deliveryDays || 'Unknown',
      imageUrl: data.imageUrl || '',
      scrapedAt: new Date()
    };
  }
}
