import { buildResult, CONFIDENCE } from '../models/result.js';
import { PLATFORMS } from '../config/platforms.js';
import { fetchHtml } from './puppeteerBrowser.js';

// 从搜索结果页 HTML 提取前几个商品（正则解析，便于快照测试）
// 先按 s-search-result 标记切块，再在块内分别提取，避免跨块串位（N 的标题配 N+1 的价格）
export function parseAmazonSearchResults(html) {
  const blocks = String(html).split(/data-component-type="s-search-result"/).slice(1);
  const out = [];
  for (const block of blocks) {
    if (out.length >= 5) break;
    // 只认含 /dp/ 的商品链接（天然跳过纯 /sspa/ 赞助位）
    const linkMatch = block.match(/href="([^"]*\/dp\/[^"]*)"/);
    // 兼容旧结构 h2>a>span 与新结构 a>h2>span（两者标题都在 h2 内的第一个 span）
    const titleMatch = block.match(/<h2[^>]*>[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>/);
    const priceMatch = block.match(/a-offscreen[^>]*>([^<]+)</);
    if (!linkMatch || !titleMatch || !priceMatch) continue;
    const price = parseFloat(priceMatch[1].replace(/[^0-9.]/g, ''));
    if (!(price > 0)) continue; // 过滤无价/零价（如 "See options"）
    out.push({
      link: linkMatch[1].split('/ref=')[0].replace(/&amp;/g, '&'),
      title: titleMatch[1].trim(),
      price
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
    const { html } = await fetchHtml(cfg.searchUrl(query), {
      waitForSelector: '[data-component-type="s-search-result"]'
    });
    const items = parseAmazonSearchResults(html);
    if (!items.length) {
      // 无结果且页面异常短 → 大概率被反爬返回了壳页面；给出搜索链接供人工确认
      if (html.length < 50000) {
        return buildResult({
          platform: 'Amazon', available: false, confidence: CONFIDENCE.UNKNOWN,
          link: cfg.searchUrl(query), title: '（Amazon 反爬拦截，请点击链接人工确认）',
          extra: { blocked: true, manual: true }
        });
      }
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
      // 国际直邮的运费/税费未知 → allFeesIncluded 恒为 false
      allFeesIncluded: false, confidence: shipsToDest ? CONFIDENCE.ESTIMATED : CONFIDENCE.EXACT,
      available: true
    });
  }
}
