import { AUTO_SCRAPERS } from '../scrapers/index.js';
import { buildFallbackResult } from '../scrapers/fallback.js';
import { getFallbackPlatforms } from '../config/platforms.js';
import { toUSD } from '../models/result.js';
import { saveHistory } from '../storage/history.js';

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
    const key = `${query}|${destination}`.toLowerCase();
    const cached = global.memoryStore.priceCache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.data;

    // 全自动组并发爬取；每个爬虫单独 catch，失败不阻塞整体
    const autoResults = await Promise.all(
      Object.entries(AUTO_SCRAPERS).map(([id, s]) =>
        s.search(query, destination).catch(err => ({
          platform: id, available: false, error: err.message, confidence: 'unknown',
          price: 0, currency: 'USD', shipping: 0, tax: 0, link: '',
          shipsToDest: null, deliveryToDoor: null, allFeesIncluded: false
        }))
      )
    );

    // 降级组生成搜索链接
    const fallbackResults = getFallbackPlatforms().map(p => buildFallbackResult(p.id, query));

    let results = [...autoResults, ...fallbackResults]
      .map(r => ({ ...r, totalUSD: r.available && r.price > 0 ? this.computeTotalUSD(r) : null }));
    results = this.sortByTotal(results);

    const bestDeal = results.find(r => r.available && r.totalUSD != null) || null;

    const data = { results, bestDeal, destination, timestamp: new Date() };
    const hadError = autoResults.some(r => r.error);
    // 含爬虫错误的结果不缓存，避免瞬时网络故障把平台"隐藏"一小时
    if (!hadError) {
      global.memoryStore.priceCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
    }
    global.memoryStore.searchHistory.push({ query, destination, results, bestDeal, searchedAt: new Date() });
    saveHistory(global.memoryStore.searchHistory); // DATA_DIR 未设置时为空操作
    return data;
  }
}
