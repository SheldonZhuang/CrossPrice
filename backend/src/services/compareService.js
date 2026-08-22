import { AUTO_SCRAPERS } from '../scrapers/index.js';
import { buildFallbackResult } from '../scrapers/fallback.js';
import { getFallbackPlatforms } from '../config/platforms.js';
import { toUSD } from '../models/result.js';
import { saveHistory } from '../storage/history.js';
import { resolveQuery } from './queryService.js';
import { fetchProductTitle } from './productTitle.js';
import { isRelevant } from './relevance.js';

const CACHE_TTL_MS = 60 * 60 * 1000; // 1小时

export class CompareService {
  // 无法换算的结果排最后
  sortByTotal(results) {
    return [...results].sort((a, b) => {
      if (a.totalUSD == null && b.totalUSD == null) return 0;
      if (a.totalUSD == null) return 1;
      if (b.totalUSD == null) return -1;
      return a.totalUSD - b.totalUSD;
    });
  }

  computeTotalUSD(r) {
    const price = toUSD(r.price || 0, r.currency);
    const ship = toUSD(r.shipping || 0, r.currency);
    const tax = toUSD(r.tax || 0, r.currency);
    if (price == null || ship == null || tax == null) return null;
    return price + ship + tax;
  }

  async compare(query, destination) {
    // 查询清洗：剥离广告/链接，纯链接输入反查商品名，提取核心 token
    const { keyword, coreTokens } = await resolveQuery(query, { fetchTitle: fetchProductTitle });

    const key = `${keyword}|${destination}`.toLowerCase();
    const cached = global.memoryStore.priceCache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.data;

    // 全自动组并发爬取；每个爬虫单独 catch，失败不阻塞整体
    const autoResults = await Promise.all(
      Object.entries(AUTO_SCRAPERS).map(([id, s]) =>
        s.search(keyword, destination).catch(err => ({
          platform: id, available: false, error: err.message, confidence: 'unknown',
          price: 0, currency: 'USD', shipping: 0, tax: 0, link: '',
          shipsToDest: null, deliveryToDoor: null, allFeesIncluded: false
        }))
      )
    );

    // 降级组生成搜索链接
    const fallbackResults = getFallbackPlatforms().map(p => buildFallbackResult(p.id, keyword));

    let results = [...autoResults, ...fallbackResults]
      .map(r => ({ ...r, totalUSD: r.available && r.price > 0 ? this.computeTotalUSD(r) : null }));

    // 相关性守卫：仅对有真实标题的全自动结果校验（降级组 manual 结果标题是"需人工确认"，跳过）
    // 平台模糊兜底返回的不相关商品不进入 bestDeal，避免误导购买决策
    results = results.map(r => {
      const relevant = r.manual ? true : isRelevant(r.productTitle || '', coreTokens);
      return relevant ? r : { ...r, available: false, totalUSD: null };
    });

    results = this.sortByTotal(results);

    const bestDeal = results.find(r => r.available && r.totalUSD != null) || null;

    const data = { results, bestDeal, destination, timestamp: new Date() };
    const hadError = autoResults.some(r => r.error);
    // 含爬虫错误的结果不缓存，避免瞬时网络故障把平台"隐藏"一小时
    if (!hadError) {
      global.memoryStore.priceCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
    }
    global.memoryStore.searchHistory.push({ query, keyword, destination, results, bestDeal, searchedAt: new Date() });
    saveHistory(global.memoryStore.searchHistory); // DATA_DIR 未设置时为空操作
    return data;
  }
}
