import { buildResult, CONFIDENCE } from '../models/result.js';
import { PLATFORMS } from '../config/platforms.js';
import { fetchHtml } from './puppeteerBrowser.js';

// 解码 title 属性中的常见 HTML 实体
function decodeEntities(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

// iHerb 商品页有 Cloudflare 挑战，无头访问会被拦；搜索页可正常渲染 → 仅解析搜索结果页
// 真实页面把价格/库存/标题都放在商品链接 <a> 的 data 属性上（且 product-cell-container
// 也出现在 CSS 文本里，按它切块会切到样式块）→ 直接匹配所有 /pr/ 链接标签、逐个读属性
export function parseIherbSearchResults(html) {
  const anchors = String(html).match(/<a\s[^>]*href="https:\/\/www\.iherb\.com\/pr\/[^"]+"[^>]*>/g) || [];
  const out = [];
  const seen = new Set(); // 同一商品在 DOM 中渲染多份（主链接、星级链接、移动/桌面），按链接去重
  for (const tag of anchors) {
    if (out.length >= 5) break;
    // 属性顺序不保证 → 每个属性单独用小正则在整个标签串上提取
    const hrefMatch = tag.match(/href="([^"]+)"/);
    const priceMatch = tag.match(/data-ga-discount-price="([^"]*)"/);
    const titleMatch = tag.match(/title="([^"]*)"/);
    if (!hrefMatch || !priceMatch || !titleMatch) continue; // 星级等辅助链接没有价格属性，天然跳过
    if (/data-ga-is-out-of-stock="True"/i.test(tag)) continue; // 缺货
    if (/data-sponsored="True"/i.test(tag)) continue; // 赞助位
    const price = parseFloat(priceMatch[1]);
    if (!(price > 0)) continue; // 过滤无价/零价
    const link = hrefMatch[1].replace(/&amp;/g, '&').split('?')[0]; // 去掉查询串
    if (seen.has(link)) continue;
    const title = decodeEntities(titleMatch[1]).trim();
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
