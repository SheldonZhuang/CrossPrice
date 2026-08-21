import { buildResult, CONFIDENCE } from '../models/result.js';
import { PLATFORMS } from '../config/platforms.js';
import { fetchHtml } from './puppeteerBrowser.js';

// iHerb 商品页有 Cloudflare 挑战，无头访问会被拦；搜索页可正常渲染 → 仅解析搜索结果页
// 与 amazon.js 同风格：按商品块切分后块内提取，避免跨块串位
export function parseIherbSearchResults(html) {
  const blocks = String(html).split(/product-cell-container/).slice(1);
  const out = [];
  const seen = new Set(); // iHerb 同一商品在 DOM 中渲染两份（移动端+桌面端），按链接去重
  for (const block of blocks) {
    if (out.length >= 5) break;
    // 只认 /pr/<slug>/<id> 形态的商品链接
    const linkMatch = block.match(/href="([^"]*\/pr\/[^"]*)"/);
    const priceMatch = block.match(/\$\s*([0-9][0-9,]*(?:\.[0-9]+)?)/);
    if (!linkMatch || !priceMatch) continue;
    const price = parseFloat(priceMatch[1].replace(/,/g, ''));
    if (!(price > 0)) continue; // 过滤无价/零价
    const link = linkMatch[1].replace(/&amp;/g, '&').split('?')[0]; // 去掉查询串
    if (seen.has(link)) continue;
    // 标题 = 链接内文本，剥离内层标签
    const textMatch = block.match(/href="[^"]*\/pr\/[^"]*"[^>]*>([\s\S]*?)<\/a>/);
    const title = textMatch ? textMatch[1].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() : '';
    if (!title) continue;
    seen.add(link);
    out.push({ link, title, price });
  }
  return out;
}

export class IherbScraper {
  async search(query, destination) {
    const cfg = PLATFORMS.iherb;
    const { html } = await fetchHtml(cfg.searchUrl(query));
    const items = parseIherbSearchResults(html);
    if (!items.length) {
      return buildResult({ platform: 'iHerb', available: false, confidence: CONFIDENCE.UNKNOWN });
    }
    const best = items[0];
    // iHerb 全球直邮；满额免运，否则按固定估算运费
    const shipping = best.price >= cfg.freeShipThresholdUSD ? 0 : cfg.flatShipUSD;
    return buildResult({
      platform: 'iHerb', title: best.title, price: best.price, currency: 'USD',
      shipping, link: best.link, shipsToDest: true, deliveryToDoor: true,
      // 与 Amazon 不同：运费已按免运/固定规则估入总价 → allFeesIncluded 为 true
      allFeesIncluded: true, confidence: CONFIDENCE.ESTIMATED, available: true,
      deliveryDays: '7-14'
    });
  }
}
