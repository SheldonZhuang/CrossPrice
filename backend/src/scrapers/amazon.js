import { BaseScraper } from './base.js';

/**
 * Amazon 爬虫
 * 注意：这是示例实现，实际使用需要处理反爬虫机制
 */
export class AmazonScraper extends BaseScraper {
  constructor() {
    super('Amazon');
    this.baseUrl = 'https://www.amazon.com';
  }

  /**
   * 搜索 Amazon 商品
   * @param {string} query - 搜索关键词
   * @param {string} destination - 收货地址
   * @param {Object} mcpTools - Puppeteer MCP 工具集
   * @returns {Promise<Object>} 商品数据
   */
  async search(query, destination, mcpTools) {
    try {
      console.log(`🔍 [Amazon] 开始搜索: ${query}`);

      // 1. 导航到搜索页面
      const searchUrl = `${this.baseUrl}/s?k=${encodeURIComponent(query)}`;
      await mcpTools.navigate({ url: searchUrl });

      // 2. 等待页面加载
      await this.delay(3000);

      // 3. 提取第一个商品数据
      const productData = await mcpTools.evaluate({
        script: `
          (function() {
            const firstProduct = document.querySelector('[data-component-type="s-search-result"]');
            if (!firstProduct) return null;

            // 提取标题
            const titleEl = firstProduct.querySelector('h2 a span');
            const title = titleEl ? titleEl.textContent.trim() : '';

            // 提取价格
            const priceWhole = firstProduct.querySelector('.a-price-whole');
            const priceFraction = firstProduct.querySelector('.a-price-fraction');
            const price = priceWhole && priceFraction
              ? priceWhole.textContent + priceFraction.textContent
              : '';

            // 提取链接
            const linkEl = firstProduct.querySelector('h2 a');
            const link = linkEl ? linkEl.href : '';

            // 提取图片
            const imgEl = firstProduct.querySelector('img');
            const imageUrl = imgEl ? imgEl.src : '';

            // 提取评分
            const ratingEl = firstProduct.querySelector('.a-icon-star-small span');
            const rating = ratingEl ? ratingEl.textContent : '';

            return {
              title,
              price,
              link,
              imageUrl,
              rating
            };
          })()
        `
      });

      if (!productData || !productData.title) {
        console.log('⚠️ [Amazon] 未找到商品');
        return this.formatResult({
          title: '未找到商品',
          available: false
        });
      }

      // 4. 访问商品详情页检查运费
      if (productData.link) {
        await mcpTools.navigate({ url: productData.link });
        await this.delay(2000);

        // 检查国际运输信息
        const shippingInfo = await mcpTools.evaluate({
          script: `
            (function() {
              // 查找运费信息
              const deliveryEl = document.querySelector('#mir-layout-DELIVERY_BLOCK');
              const shippingText = deliveryEl ? deliveryEl.textContent : '';

              // 检查是否支持国际运输
              const supportsInternational = shippingText.includes('international') ||
                                           shippingText.includes('ships to');

              return {
                shippingText,
                supportsInternational
              };
            })()
          `
        });

        console.log(`✅ [Amazon] 找到商品: ${productData.title.substring(0, 50)}...`);

        return this.formatResult({
          title: productData.title,
          price: this.normalizePrice(productData.price),
          currency: 'USD',
          shipping: shippingInfo.supportsInternational ? 15 : 0, // 预估运费
          link: productData.link,
          imageUrl: productData.imageUrl,
          deliveryDays: '7-14',
          available: shippingInfo.supportsInternational
        });
      }

      return this.formatResult({
        title: productData.title,
        price: this.normalizePrice(productData.price),
        currency: 'USD',
        link: productData.link,
        imageUrl: productData.imageUrl
      });

    } catch (error) {
      console.error(`❌ [Amazon] 爬取失败: ${error.message}`);
      return this.formatResult({
        title: '爬取失败',
        available: false,
        error: error.message
      });
    }
  }
}
