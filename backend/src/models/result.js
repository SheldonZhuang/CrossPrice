export const CONFIDENCE = { EXACT: 'exact', ESTIMATED: 'estimated', UNKNOWN: 'unknown' };

// 1 USD = 该货币数量（离线基准汇率，2026-08 近似）
export const CURRENCY_TO_USD = {
  USD: 1, HKD: 7.8, CNY: 7.15, TWD: 32, JPY: 150, EUR: 0.92, GBP: 0.79,
  CAD: 1.37, AUD: 1.52, SGD: 1.34, KRW: 1360, MYR: 4.4, THB: 35
};

export const SUPPORTED_CURRENCIES = Object.keys(CURRENCY_TO_USD);

export function toUSD(amount, currency) {
  const rate = CURRENCY_TO_USD[currency];
  // 0 是有效值（运费、税费常为0）；仅拒绝 null/undefined/NaN/Infinity/字符串等非有限数字
  if (!rate || amount == null || !Number.isFinite(amount)) return null;
  return amount / rate;
}

export function buildResult({ platform, title = '', price = 0, currency = 'USD',
  shipping = 0, tax = 0, link = '', imageUrl = '', shipsToDest = null,
  deliveryToDoor = null, allFeesIncluded = false, confidence = CONFIDENCE.UNKNOWN,
  deliveryDays = null, available = true, extra = {} }) {
  return { ...extra, platform, productTitle: title, price, currency, shipping, tax, link,
    imageUrl, shipsToDest, deliveryToDoor, allFeesIncluded, confidence,
    deliveryDays, available };
}

// 总费用统一折算为 USD；无法换算时返回 null
export function computeTotal(result, targetCurrency = 'USD') {
  const priceUSD = toUSD(result.price, result.currency);
  const shipUSD = toUSD(result.shipping, result.currency);
  const taxUSD = toUSD(result.tax, result.currency);
  if (priceUSD === null || shipUSD === null || taxUSD === null) return null;
  const totalUSD = priceUSD + shipUSD + taxUSD;
  const targetRate = CURRENCY_TO_USD[targetCurrency];
  return targetRate ? totalUSD * targetRate : totalUSD;
}
