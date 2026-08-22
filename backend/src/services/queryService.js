// 商品查询规范化：把用户粘贴的任意文本（分享文案/链接/广告）清洗成可检索关键词
// 纯函数为主，便于单测；网络抓取通过依赖注入传入

// 提取首个 http(s) 链接，无则返回 null
export function extractUrl(text) {
  const m = String(text).match(/https?:\/\/[^\s"'<>()]+/i);
  return m ? m[0].replace(/[),.;:!?，。；：！？、）】]+$/u, '') : null;
}

// 剥离广告/分隔线，只保留商品标题行
export function cleanShareText(text) {
  let s = String(text);
  // 截断分隔线（======== / -----）之后的推广内容：邀请码、优惠文案、附加链接
  s = s.split(/={3,}|-{3,}|\*{3,}/)[0];
  // 按 | 分段取最长段作为商品名主体（分享文本中 | 后是平台名；
  // og:title 中 | 前可能只是品牌名，如 "BOIRON | 【法國製】Boiron Camilia..."）
  const segs = s.split('|').map(x => x.trim()).filter(Boolean);
  if (segs.length > 1) s = segs.reduce((a, b) => (b.length > a.length ? b : a), '');
  // 去掉 URL
  s = s.replace(/https?:\/\/[^\s"'<>()]+/gi, ' ');
  // 去掉中文分享前缀（"分享一件商品給你:" 等）
  s = s.replace(/分享[^:：]*[:：]\s*/g, ' ');
  // 去掉方括号/圆括号里的元信息（【法國製】、(獨立包裝30支)、(1+M)）
  s = s.replace(/[【\[][^】\]]*[】\]]/g, ' ');
  s = s.replace(/\([^)]*\)/g, ' ');
  // 去掉商品名尾部常见噪声（新舊包裝隨機發貨 等 * 引导的备注）
  s = s.split(/\*|新舊包裝|新舊包装/)[0];
  // 去平台名
  s = s.replace(/\bHKTVmall\b/gi, ' ');
  // 压缩空白
  return s.replace(/[\s　]+/g, ' ').trim();
}

// 提取核心检索 token（拉丁品牌词组，按长度降序，取前 3）
// 长度降序让品牌名（camilia/boiron）排在 baby/care 等通用词之前
export function extractCoreTokens(text) {
  const words = String(text).toLowerCase().match(/[a-z0-9]+/g) || [];
  const stop = new Set(['the', 'and', 'for', 'with', 'new', 'size', 'month', 'months', 'doses', 'count']);
  const tokens = [...new Set(words)]
    .filter(w => w.length >= 3 && !stop.has(w))
    .sort((a, b) => b.length - a.length)
    .slice(0, 3);
  if (tokens.length > 0) return tokens;
  // 无拉丁词时回退：取 CJK 词段（≥2 字）作为核心 token
  const cjk = String(text).match(/[一-鿿]{2,}/g) || [];
  return [...new Set(cjk)].slice(0, 3);
}

// 编排：清洗文本 → 若有 URL 且清洗后无商品名 → 反查商品页标题 → 提取核心 token
export async function resolveQuery(rawQuery, { fetchTitle } = {}) {
  const raw = String(rawQuery).trim();
  let cleaned = cleanShareText(raw);
  const url = extractUrl(raw);

  // 清洗后无有效商品名（如"仅链接"输入）→ 用链接反查商品名
  const hasProductName = /[a-z]{2,}/i.test(cleaned) || /[一-鿿]{2,}/.test(cleaned);
  if (!hasProductName && url && fetchTitle) {
    try {
      const title = await fetchTitle(url);
      cleaned = cleanShareText(title) || cleaned;
    } catch {
      // 反查失败不阻断：保留原清洗结果，走降级链接
    }
  }

  // 核心 token：拉丁品牌词优先；无拉丁词时回退为 CJK 词段
  const coreTokens = extractCoreTokens(cleaned);
  return { keyword: cleaned, coreTokens, url, cleaned };
}
