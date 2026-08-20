import { BaseScraper } from './base.js';

/**
 * Walmart 爬虫
 */
export class WalmartScraper extends BaseScraper {
  constructor() {
    super('Walmart');
    this.baseUrl = 'https://www.walmart.com';
  }

  async search(query, destination, mcpTools) {
    try {
      console.log(`🔍 [Walmart] 开始搜索: ${query}`);

      const searchUrl = `${this.baseUrl}/search?q=${encodeURIComponent(query)}`;
      await mcpTools.navigate({ url: searchUrl });
      await this.delay(3000);

      const productData = await mcpTools.evaluate({
        script: `
          (function() {
            const firstProduct = document.querySelector('[data-item-id]');
            if (!firstProduct) return null;

            const titleEl = firstProduct.querySelector('[data-automation-id="product-title"]');
            const title = titleEl ? titleEl.textContent.trim() : '';

            const priceEl = firstProduct.querySelector('[data-automation-id="product-price"]');
            const price = priceEl ? priceEl.textContent : '';

            const linkEl = firstProduct.querySelector('a[link-identifier]');
            const link = linkEl ? linkEl.href : '';

            const imgEl = firstProduct.querySelector('img');
            const imageUrl = imgEl ? imgEl.src : '';

            return { title, price, link, imageUrl };
          })()
        `
      });

      if (!productData || !productData.title) {
        return this.formatResult({ title: '未找到商品', available: false });
      }

      console.log(`✅ [Walmart] 找到商品: ${productData.title.substring(0, 50)}...`);

      return this.formatResult({
        title: productData.title,
        price: this.normalizePrice(productData.price),
        currency: 'USD',
        shipping: 0, // Walmart 部分商品免运费
        link: productData.link,
        imageUrl: productData.imageUrl,
        deliveryDays: '3-5'
      });

    } catch (error) {
      console.error(`❌ [Walmart] 爬取失败: ${error.message}`);
      return this.formatResult({
        title: '爬取失败',
        available: false,
        error: error.message
      });
    }
  }
}
