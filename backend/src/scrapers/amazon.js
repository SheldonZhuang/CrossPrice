import { buildResult, CONFIDENCE } from '../models/result.js';
import { PLATFORMS } from '../config/platforms.js';
import { fetchHtml } from './puppeteerBrowser.js';

// 从搜索结果页 HTML 提取前几个商品（正则解析，便于快照测试）
export function parseAmazonSearchResults(html) {
  const re = /<div[^>]*data-component-type="s-search-result"[\s\S]*?<h2[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>[\s\S]*?a-offscreen[^>]*>([^<]+)</g;
  const out = [];
  let m;
  while ((m = re.exec(html)) && out.length < 5) {
    out.push({
      link: m[1].split('/ref=')[0],
      title: m[2].trim(),
      price: parseFloat((m[3] || '').replace(/[^0-9.]/g, '')) || 0
    });
  }
  return out;
}

// 商品页是否可配送到当前选定目的地（不可直邮文案检测）
export function checkAmazonShipsToDest(html) {
  return !/cannot be shipped to your selected delivery location|does not ship to/i.test(html);
}

export class AmazonScraper {
  async search(query, destination) {
    const cfg = PLATFORMS.amazon;
    const { html } = await fetchHtml(cfg.searchUrl(query));
    const items = parseAmazonSearchResults(html);
    if (!items.length) {
      return buildResult({ platform: 'Amazon', available: false, confidence: CONFIDENCE.UNKNOWN });
    }

    const best = items[0];
    // 搜索结果中的链接通常是相对路径，补全为绝对地址
    const link = best.link.startsWith('http') ? best.link : cfg.baseUrl + best.link;
    // 打开商品页判断是否可直邮目的地
    const detail = await fetchHtml(link);
    const shipsToDest = checkAmazonShipsToDest(detail.html);

    return buildResult({
      platform: 'Amazon', title: best.title, price: best.price, currency: 'USD',
      link, shipsToDest, deliveryToDoor: shipsToDest,
      allFeesIncluded: shipsToDest, confidence: shipsToDest ? CONFIDENCE.ESTIMATED : CONFIDENCE.EXACT,
      available: true
    });
  }
}
