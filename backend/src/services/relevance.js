// 相关性守卫：检索结果标题必须命中全部核心 token，防止平台模糊兜底
// 返回的不相关商品污染 bestDeal
export function isRelevant(productTitle, coreTokens) {
  if (!coreTokens || coreTokens.length === 0) return true; // 无 token 不误伤
  const title = String(productTitle).toLowerCase();
  return coreTokens.every(t => title.includes(String(t).toLowerCase()));
}
