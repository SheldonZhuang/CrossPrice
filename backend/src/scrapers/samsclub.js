import { BaseScraper } from './base.js';

/**
 * Sam's Club 爬虫
 * Sam's Club 是沃尔玛旗下的会员制仓储超市
 */
export class SamsClubScraper extends BaseScraper {
  constructor() {
    super("Sam's Club");
    this.baseUrl = 'https://www.samsclub.com';
  }

  /**
   * 搜索 Sam's Club 商品
   * @param {string} query - 搜索关键词
   * @param {string} destination - 收货地址
   * @param {Object} mcpService - MCP 服务实例
   * @returns {Promise<Object>} 商品数据
   */
  async search(query, destination, mcpService) {
    try {
      console.log(`🔍 [Sam's Club] 开始搜索: ${query}`);

      // 1. 导航到搜索页面
      const searchUrl = `${this.baseUrl}/s/${encodeURIComponent(query)}`;
      await mcpService.navigate(searchUrl);

      // 2. 等待页面加载
      await mcpService.delay(3000);

      // 3. 提取第一个商品数据
      const productData = await mcpService.evaluate(`
        (function() {
          // Sam's Club 使用不同的选择器
          const firstProduct = document.querySelector('[data-automation-id="productTile"]') ||
                               document.querySelector('.sc-product-card') ||
                               document.querySelector('[itemtype="http://schema.org/Product"]');

          if (!firstProduct) return null;

          // 提取标题
          const titleEl = firstProduct.querySelector('[data-automation-id="product-title"]') ||
                         firstProduct.querySelector('.sc-product-card-title') ||
                         firstProduct.querySelector('[itemprop="name"]');
          const title = titleEl ? titleEl.textContent.trim() : '';

          // 提取价格
          const priceEl = firstProduct.querySelector('[data-automation-id="product-price"]') ||
                         firstProduct.querySelector('.sc-product-price') ||
                         firstProduct.querySelector('[itemprop="price"]');
          const price = priceEl ? priceEl.textContent.trim() : '';

          // 提取链接
          const linkEl = firstProduct.querySelector('a[href*="/prod"]') ||
                        firstProduct.querySelector('a');
          const link = linkEl ? linkEl.href : '';

          // 提取图片
          const imgEl = firstProduct.querySelector('img[data-automation-id="product-image"]') ||
                       firstProduct.querySelector('img');
          const imageUrl = imgEl ? (imgEl.src || imgEl.dataset.src) : '';

          // 提取评分
          const ratingEl = firstProduct.querySelector('[data-automation-id="product-rating"]') ||
                          firstProduct.querySelector('.sc-product-rating');
          const rating = ratingEl ? ratingEl.textContent.trim() : '';

          // 提取会员价标识
          const memberPriceEl = firstProduct.querySelector('[data-automation-id="member-price"]');
          const isMemberPrice = memberPriceEl !== null;

          return {
            title,
            price,
            link,
            imageUrl,
            rating,
            isMemberPrice
          };
        })()
      `);

      if (!productData || !productData.title) {
        console.log('⚠️ [Sam\'s Club] 未找到商品');
        return this.formatResult({
          title: '未找到商品',
          available: false
        });
      }

      // 4. 访问商品详情页检查运费和库存
      if (productData.link) {
        await mcpService.navigate(productData.link);
        await mcpService.delay(2000);

        // 检查运费和库存信息
        const detailInfo = await mcpService.evaluate(`
          (function() {
            // 检查库存状态
            const stockEl = document.querySelector('[data-automation-id="fulfillment-availability"]') ||
                           document.querySelector('.sc-availability');
            const inStock = stockEl ? !stockEl.textContent.includes('Out of Stock') : true;

            // 检查运费信息
            const shippingEl = document.querySelector('[data-automation-id="shipping-info"]') ||
                              document.querySelector('.sc-shipping-info');
            const shippingText = shippingEl ? shippingEl.textContent : '';

            // Sam's Club 会员通常享受免运费
            const freeShipping = shippingText.includes('Free') ||
                                shippingText.includes('免费') ||
                                shippingText.includes('会员免运费');

            // 检查是否支持国际运输
            const internationalEl = document.querySelector('[data-automation-id="international-shipping"]');
            const supportsInternational = internationalEl !== null ||
                                         shippingText.includes('international');

            // 获取更准确的价格
            const priceEl = document.querySelector('[data-automation-id="product-price"]') ||
                           document.querySelector('[itemprop="price"]');
            const accuratePrice = priceEl ? priceEl.textContent.trim() : '';

            return {
              inStock,
              freeShipping,
              supportsInternational,
              shippingText,
              accuratePrice: accuratePrice || productData.price
            };
          })()
        `);

        console.log(`✅ [Sam's Club] 找到商品: ${productData.title.substring(0, 50)}...`);

        // 计算运费
        let shippingCost = 0;
        if (!detailInfo.freeShipping) {
          // 非会员或不免运费的情况
          shippingCost = destination === 'US' ? 0 : 15;
        }

        return this.formatResult({
          title: productData.title,
          price: this.normalizePrice(detailInfo.accuratePrice),
          currency: 'USD',
          shipping: shippingCost,
          link: productData.link,
          imageUrl: productData.imageUrl,
          deliveryDays: destination === 'US' ? '2-3' : '7-14',
          available: detailInfo.inStock,
          notes: productData.isMemberPrice ? '会员价' : '',
          rating: productData.rating
        });
      }

      // 如果没有详情页链接，返回基本信息
      return this.formatResult({
        title: productData.title,
        price: this.normalizePrice(productData.price),
        currency: 'USD',
        link: productData.link,
        imageUrl: productData.imageUrl,
        notes: productData.isMemberPrice ? '会员价' : ''
      });

    } catch (error) {
      console.error(`❌ [Sam's Club] 爬取失败: ${error.message}`);
      return this.formatResult({
        title: '爬取失败',
        available: false,
        error: error.message
      });
    }
  }
}
