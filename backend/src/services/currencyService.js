import axios from 'axios';
import { CURRENCY_TO_USD } from '../models/result.js';

/**
 * 货币转换服务
 * 使用免费的汇率 API 进行实时货币转换
 */
export class CurrencyService {
  constructor() {
    // 使用 exchangerate-api.com 的免费 API
    this.apiUrl = 'https://api.exchangerate-api.com/v4/latest';
    this.cache = new Map();
    this.cacheExpiry = 60 * 60 * 1000; // 1小时缓存
  }

  /**
   * 获取汇率
   * @param {string} from - 源货币代码（如 'USD'）
   * @param {string} to - 目标货币代码（如 'CNY'）
   * @returns {Promise<number>} 汇率
   */
  async getRate(from = 'USD', to = 'USD') {
    if (from === to) return 1;

    // 离线汇率表查询（快速降级，不依赖网络）
    const f = CURRENCY_TO_USD[from], t = CURRENCY_TO_USD[to];
    if (f && t) return t / f;

    const cacheKey = `${from}_${to}`;
    const cached = this.cache.get(cacheKey);

    // 检查缓存
    if (cached && cached.expiresAt > Date.now()) {
      console.log(`💰 使用缓存汇率: 1 ${from} = ${cached.rate} ${to}`);
      return cached.rate;
    }

    try {
      console.log(`💰 获取汇率: ${from} -> ${to}`);

      const response = await axios.get(`${this.apiUrl}/${from}`, {
        timeout: 5000
      });

      const rate = response.data.rates[to];

      if (!rate) {
        throw new Error(`不支持的货币: ${to}`);
      }

      // 缓存汇率
      this.cache.set(cacheKey, {
        rate,
        expiresAt: Date.now() + this.cacheExpiry
      });

      console.log(`✅ 汇率获取成功: 1 ${from} = ${rate} ${to}`);
      return rate;

    } catch (error) {
      console.error(`❌ 获取汇率失败: ${error.message}`);

      // 如果有过期缓存，使用过期缓存
      if (cached) {
        console.log('⚠️ 使用过期缓存汇率');
        return cached.rate;
      }

      // 返回默认汇率
      return this.getDefaultRate(from, to);
    }
  }

  /**
   * 转换货币
   * @param {number} amount - 金额
   * @param {string} from - 源货币
   * @param {string} to - 目标货币
   * @returns {Promise<number>} 转换后的金额
   */
  async convert(amount, from = 'USD', to = 'USD') {
    if (from === to) return amount;

    const rate = await this.getRate(from, to);
    return amount * rate;
  }

  /**
   * 批量转换多个价格到统一货币
   * @param {Array} items - 商品列表，每个商品包含 price 和 currency
   * @param {string} targetCurrency - 目标货币
   * @returns {Promise<Array>} 转换后的商品列表
   */
  async convertAll(items, targetCurrency = 'USD') {
    const converted = [];

    for (const item of items) {
      const convertedPrice = await this.convert(
        item.price,
        item.currency,
        targetCurrency
      );

      const convertedShipping = await this.convert(
        item.shipping || 0,
        item.currency,
        targetCurrency
      );

      converted.push({
        ...item,
        originalPrice: item.price,
        originalCurrency: item.currency,
        price: convertedPrice,
        shipping: convertedShipping,
        total: convertedPrice + convertedShipping,
        currency: targetCurrency
      });
    }

    return converted;
  }

  /**
   * 获取默认汇率（备用）
   */
  getDefaultRate(from, to) {
    const defaultRates = {
      'USD_CNY': 7.2,
      'CNY_USD': 0.14,
      'USD_EUR': 0.92,
      'EUR_USD': 1.09,
      'USD_GBP': 0.79,
      'GBP_USD': 1.27,
      'USD_JPY': 149.5,
      'JPY_USD': 0.0067,
      'USD_HKD': 7.8,
      'HKD_USD': 0.13
    };

    const key = `${from}_${to}`;
    return defaultRates[key] || 1;
  }

  /**
   * 格式化货币显示
   * @param {number} amount - 金额
   * @param {string} currency - 货币代码
   * @returns {string} 格式化后的字符串
   */
  format(amount, currency = 'USD') {
    const symbols = {
      'USD': '$',
      'CNY': '¥',
      'EUR': '€',
      'GBP': '£',
      'JPY': '¥',
      'HKD': 'HK$'
    };

    const symbol = symbols[currency] || currency;
    return `${symbol}${amount.toFixed(2)}`;
  }

  /**
   * 获取支持的货币列表
   */
  getSupportedCurrencies() {
    return [
      { code: 'USD', name: '美元', symbol: '$' },
      { code: 'CNY', name: '人民币', symbol: '¥' },
      { code: 'EUR', name: '欧元', symbol: '€' },
      { code: 'GBP', name: '英镑', symbol: '£' },
      { code: 'JPY', name: '日元', symbol: '¥' },
      { code: 'HKD', name: '港币', symbol: 'HK$' },
      { code: 'AUD', name: '澳元', symbol: 'A$' },
      { code: 'CAD', name: '加元', symbol: 'C$' },
      { code: 'SGD', name: '新加坡元', symbol: 'S$' },
      { code: 'KRW', name: '韩元', symbol: '₩' }
    ];
  }
}
