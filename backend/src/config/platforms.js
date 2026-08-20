/**
 * 平台配置文件
 * 管理所有支持的电商平台配置
 */

export const PLATFORMS = {
  AMAZON: {
    id: 'amazon',
    name: 'Amazon',
    displayName: 'Amazon',
    baseUrl: 'https://www.amazon.com',
    enabled: true,
    supportedRegions: ['US', 'CA', 'GB', 'DE', 'FR', 'JP'],
    currency: 'USD',
    features: {
      internationalShipping: true,
      primeShipping: true,
      giftWrapping: true
    }
  },

  WALMART: {
    id: 'walmart',
    name: 'Walmart',
    displayName: 'Walmart',
    baseUrl: 'https://www.walmart.com',
    enabled: true,
    supportedRegions: ['US', 'CA', 'MX'],
    currency: 'USD',
    features: {
      internationalShipping: false,
      freeShipping: true,
      pickupInStore: true
    }
  },

  COSTCO: {
    id: 'costco',
    name: 'Costco',
    displayName: 'Costco',
    baseUrl: 'https://www.costco.com',
    enabled: true,
    supportedRegions: ['US', 'CA', 'MX', 'JP', 'KR', 'TW', 'AU'],
    currency: 'USD',
    features: {
      internationalShipping: false,
      membershipRequired: true,
      bulkPricing: true
    }
  },

  SAMSCLUB: {
    id: 'samsclub',
    name: 'SamsClub',
    displayName: "Sam's Club",
    baseUrl: 'https://www.samsclub.com',
    enabled: true,
    supportedRegions: ['US', 'MX', 'BR'],
    currency: 'USD',
    features: {
      internationalShipping: false,
      membershipRequired: true,
      bulkPricing: true,
      freeShipping: true
    }
  }
};

/**
 * 获取所有启用的平台
 */
export function getEnabledPlatforms() {
  return Object.values(PLATFORMS).filter(p => p.enabled);
}

/**
 * 根据 ID 获取平台配置
 */
export function getPlatformById(id) {
  return Object.values(PLATFORMS).find(p => p.id === id);
}

/**
 * 检查平台是否支持指定地区
 */
export function isPlatformSupportedInRegion(platformId, region) {
  const platform = getPlatformById(platformId);
  if (!platform) return false;

  return platform.supportedRegions.includes(region);
}

/**
 * 获取支持指定地区的所有平台
 */
export function getPlatformsByRegion(region) {
  return Object.values(PLATFORMS).filter(p =>
    p.enabled && p.supportedRegions.includes(region)
  );
}
