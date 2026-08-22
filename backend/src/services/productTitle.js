import axios from 'axios';

// 从商品页 HTML 提取标题：og:title（Open Graph 通用标准）优先，回退 <title>
export function parseOgTitle(html) {
  const s = String(html);
  const og = s.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["']/i)
    || s.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:title["']/i);
  if (og && og[1].trim()) return og[1].trim();
  const t = s.match(/<title[^>]*>([^<]*)<\/title>/i);
  return t ? t[1].trim() : '';
}

// 抓取商品页并反查商品名（用于"仅链接"输入）
// 用 axios 而非 puppeteer：og:title 在静态 HTML 里就有，无需渲染；
// 且 HKTVmall 商品页对 puppeteer 导航会超时，对普通 HTTP 请求正常返回
export async function fetchProductTitle(url) {
  const resp = await axios.get(url, {
    timeout: 15000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'zh-HK,zh;q=0.9,en;q=0.8'
    }
  });
  return parseOgTitle(resp.data);
}
