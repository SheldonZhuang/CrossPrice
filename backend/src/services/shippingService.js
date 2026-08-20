/**
 * 国际运费计算服务
 * 根据目的地和商品信息估算运费
 */
export class ShippingService {
  constructor() {
    // 运费基础价格表（美元）
    this.baseRates = {
      // 北美
      'US': { standard: 0, express: 15 },
      'CA': { standard: 10, express: 25 },
      'MX': { standard: 15, express: 30 },

      // 亚洲
      'CN': { standard: 25, express: 50 },
      'HK': { standard: 20, express: 40 },
      'TW': { standard: 20, express: 40 },
      'JP': { standard: 25, express: 50 },
      'KR': { standard: 25, express: 50 },
      'SG': { standard: 20, express: 45 },
      'MY': { standard: 20, express: 45 },
      'TH': { standard: 20, express: 45 },
      'VN': { standard: 20, express: 45 },
      'PH': { standard: 20, express: 45 },
      'IN': { standard: 25, express: 50 },

      // 欧洲
      'GB': { standard: 20, express: 45 },
      'DE': { standard: 20, express: 45 },
      'FR': { standard: 20, express: 45 },
      'IT': { standard: 20, express: 45 },
      'ES': { standard: 20, express: 45 },
      'NL': { standard: 20, express: 45 },

      // 大洋洲
      'AU': { standard: 25, express: 50 },
      'NZ': { standard: 25, express: 50 }
    };

    // 城市到国家代码的映射
    this.cityToCountry = {
      // 中国城市
      '香港': 'HK', '澳门': 'MO', '台北': 'TW', '台湾': 'TW',
      '北京': 'CN', '上海': 'CN', '广州': 'CN', '深圳': 'CN',
      '成都': 'CN', '杭州': 'CN', '南京': 'CN', '武汉': 'CN',

      // 其他亚洲城市
      '东京': 'JP', '大阪': 'JP', '首尔': 'KR', '新加坡': 'SG',
      '曼谷': 'TH', '吉隆坡': 'MY', '马尼拉': 'PH', '河内': 'VN',
      '孟买': 'IN', '新德里': 'IN',

      // 北美城市
      '纽约': 'US', '洛杉矶': 'US', '旧金山': 'US', '芝加哥': 'US',
      '多伦多': 'CA', '温哥华': 'CA', '墨西哥城': 'MX',

      // 欧洲城市
      '伦敦': 'GB', '巴黎': 'FR', '柏林': 'DE', '罗马': 'IT',
      '马德里': 'ES', '阿姆斯特丹': 'NL',

      // 大洋洲城市
      '悉尼': 'AU', '墨尔本': 'AU', '奥克兰': 'NZ'
    };
  }

  /**
   * 解析目的地，提取国家代码
   * @param {string} destination - 目的地（城市名或国家代码）
   * @returns {string} 国家代码
   */
  parseDestination(destination) {
    if (!destination) return 'US';

    const dest = destination.trim();

    // 如果是国家代码（2个字母）
    if (dest.length === 2 && /^[A-Z]{2}$/.test(dest.toUpperCase())) {
      return dest.toUpperCase();
    }

    // 查找城市映射
    for (const [city, country] of Object.entries(this.cityToCountry)) {
      if (dest.includes(city)) {
        return country;
      }
    }

    // 默认返回美国
    console.log(`⚠️ 未识别的目的地: ${destination}，默认使用美国`);
    return 'US';
  }

  /**
   * 计算运费
   * @param {string} destination - 目的地
   * @param {Object} options - 选项
   * @param {string} options.method - 运输方式 ('standard' | 'express')
   * @param {number} options.weight - 重量（磅）
   * @param {number} options.value - 商品价值（美元）
   * @returns {Object} 运费信息
   */
  calculate(destination, options = {}) {
    const {
      method = 'standard',
      weight = 1,
      value = 0
    } = options;

    const countryCode = this.parseDestination(destination);
    const rates = this.baseRates[countryCode] || { standard: 30, express: 60 };

    // 基础运费
    let shippingCost = rates[method] || rates.standard;

    // 重量附加费（超过1磅，每磅加$5）
    if (weight > 1) {
      shippingCost += (weight - 1) * 5;
    }

    // 高价值商品附加费（超过$500，加10%保险费）
    if (value > 500) {
      shippingCost += value * 0.1;
    }

    // 预估配送时间
    const deliveryDays = this.estimateDeliveryTime(countryCode, method);

    // 是否支持国际运输
    const supportsInternational = countryCode !== 'US' || shippingCost > 0;

    return {
      destination: countryCode,
      method,
      cost: Math.round(shippingCost * 100) / 100,
      deliveryDays,
      supportsInternational,
      currency: 'USD'
    };
  }

  /**
   * 估算配送时间
   * @param {string} countryCode - 国家代码
   * @param {string} method - 运输方式
   * @returns {string} 配送时间范围
   */
  estimateDeliveryTime(countryCode, method) {
    const times = {
      'US': { standard: '3-5', express: '1-2' },
      'CA': { standard: '5-7', express: '2-3' },
      'MX': { standard: '7-10', express: '3-5' },
      'HK': { standard: '10-15', express: '5-7' },
      'CN': { standard: '15-20', express: '7-10' },
      'JP': { standard: '10-15', express: '5-7' },
      'KR': { standard: '10-15', express: '5-7' },
      'SG': { standard: '10-15', express: '5-7' },
      'GB': { standard: '10-15', express: '5-7' },
      'AU': { standard: '15-20', express: '7-10' }
    };

    const time = times[countryCode] || { standard: '15-25', express: '7-14' };
    return time[method] || time.standard;
  }

  /**
   * 检查是否支持国际运输
   * @param {string} destination - 目的地
   * @returns {boolean}
   */
  supportsInternationalShipping(destination) {
    const countryCode = this.parseDestination(destination);
    return this.baseRates.hasOwnProperty(countryCode);
  }

  /**
   * 获取所有支持的目的地
   * @returns {Array} 支持的国家列表
   */
  getSupportedDestinations() {
    return Object.keys(this.baseRates).map(code => ({
      code,
      name: this.getCountryName(code),
      standardRate: this.baseRates[code].standard,
      expressRate: this.baseRates[code].express
    }));
  }

  /**
   * 获取国家名称
   * @param {string} code - 国家代码
   * @returns {string} 国家名称
   */
  getCountryName(code) {
    const names = {
      'US': '美国', 'CA': '加拿大', 'MX': '墨西哥',
      'CN': '中国', 'HK': '香港', 'TW': '台湾',
      'JP': '日本', 'KR': '韩国', 'SG': '新加坡',
      'MY': '马来西亚', 'TH': '泰国', 'VN': '越南',
      'PH': '菲律宾', 'IN': '印度',
      'GB': '英国', 'DE': '德国', 'FR': '法国',
      'IT': '意大利', 'ES': '西班牙', 'NL': '荷兰',
      'AU': '澳大利亚', 'NZ': '新西兰'
    };

    return names[code] || code;
  }

  /**
   * 比较不同运输方式
   * @param {string} destination - 目的地
   * @param {Object} options - 商品选项
   * @returns {Object} 运输方式对比
   */
  compareShippingMethods(destination, options = {}) {
    const standard = this.calculate(destination, { ...options, method: 'standard' });
    const express = this.calculate(destination, { ...options, method: 'express' });

    return {
      standard,
      express,
      savings: express.cost - standard.cost
    };
  }
}
