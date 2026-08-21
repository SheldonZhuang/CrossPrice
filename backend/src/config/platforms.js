// 平台分组：auto = 可无头爬取；fallback = 降级为搜索链接
export const PLATFORMS = {
  amazon: {
    id: 'amazon', name: 'Amazon', displayName: 'Amazon',
    baseUrl: 'https://www.amazon.com', searchUrl: (q) => `https://www.amazon.com/s?k=${encodeURIComponent(q)}`,
    currency: 'USD', group: 'auto', shipsInternational: 'varies', deliveryToDoor: true
  },
  iherb: {
    id: 'iherb', name: 'iHerb', displayName: 'iHerb',
    baseUrl: 'https://www.iherb.com', searchUrl: (q) => `https://www.iherb.com/search?kw=${encodeURIComponent(q)}`,
    currency: 'USD', group: 'auto', shipsInternational: true, deliveryToDoor: true,
    freeShipThresholdUSD: 30, // 满额免运费（香港）
    flatShipUSD: 6 // 不足免运门槛时的估运费
  },
  walmart: {
    id: 'walmart', name: 'Walmart', displayName: 'Walmart',
    baseUrl: 'https://www.walmart.com', searchUrl: (q) => `https://www.walmart.com/search?q=${encodeURIComponent(q)}`,
    currency: 'USD', group: 'fallback', shipsInternational: false, deliveryToDoor: true
  },
  costco: {
    id: 'costco', name: 'Costco', displayName: 'Costco',
    baseUrl: 'https://www.costco.com', searchUrl: (q) => `https://www.costco.com/CatalogSearch?dept=All&keyword=${encodeURIComponent(q)}`,
    currency: 'USD', group: 'fallback', shipsInternational: false, deliveryToDoor: true
  },
  samsclub: {
    id: 'samsclub', name: 'Sam\'s Club', displayName: "Sam's Club",
    baseUrl: 'https://www.samsclub.com', searchUrl: (q) => `https://www.samsclub.com/s/${encodeURIComponent(q)}`,
    currency: 'USD', group: 'fallback', shipsInternational: false, deliveryToDoor: true
  },
  taobao: {
    id: 'taobao', name: 'Taobao', displayName: '淘宝',
    baseUrl: 'https://s.taobao.com', searchUrl: (q) => `https://s.taobao.com/search?q=${encodeURIComponent(q)}`,
    currency: 'CNY', group: 'fallback', shipsInternational: 'varies', deliveryToDoor: true
  },
  tmall: {
    id: 'tmall', name: 'Tmall', displayName: '天猫',
    baseUrl: 'https://list.tmall.com', searchUrl: (q) => `https://list.tmall.com/search_product.htm?q=${encodeURIComponent(q)}`,
    currency: 'CNY', group: 'fallback', shipsInternational: 'varies', deliveryToDoor: true
  },
  jd: {
    id: 'jd', name: 'JD', displayName: '京东',
    baseUrl: 'https://search.jd.com', searchUrl: (q) => `https://search.jd.com/Search?keyword=${encodeURIComponent(q)}&enc=utf-8`,
    currency: 'CNY', group: 'fallback', shipsInternational: 'varies', deliveryToDoor: true
  },
  pdd: {
    id: 'pdd', name: 'Pinduoduo', displayName: '拼多多',
    baseUrl: 'https://mobile.yangkeduo.com', searchUrl: (q) => `https://mobile.yangkeduo.com/search_result.html?search_key=${encodeURIComponent(q)}`,
    currency: 'CNY', group: 'fallback', shipsInternational: false, deliveryToDoor: true
  }
};

export function getAutoPlatforms() { return Object.values(PLATFORMS).filter(p => p.group === 'auto'); }
export function getFallbackPlatforms() { return Object.values(PLATFORMS).filter(p => p.group === 'fallback'); }
export function getPlatformById(id) { return PLATFORMS[id]; }
