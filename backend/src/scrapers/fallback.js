import { buildResult, CONFIDENCE } from '../models/result.js';
import { getPlatformById } from '../config/platforms.js';

// 反爬/登录墙平台：生成搜索链接供人工确认，价格未知
export function buildFallbackResult(platformId, query) {
  const cfg = getPlatformById(platformId);
  const link = cfg.searchUrl(query);
  return buildResult({
    platform: cfg.name,
    title: `（需人工确认）${cfg.displayName} 搜索: ${query}`,
    currency: cfg.currency,
    link,
    shipsToDest: cfg.shipsInternational === true ? true : (cfg.shipsInternational === false ? false : null),
    deliveryToDoor: cfg.deliveryToDoor,
    allFeesIncluded: false,
    confidence: CONFIDENCE.UNKNOWN,
    available: true,
    extra: { manual: true }
  });
}
