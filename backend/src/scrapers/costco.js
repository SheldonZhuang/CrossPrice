import { BaseScraper } from './base.js';

/**
 * Costco 爬虫
 */
export class CostcoScraper extends BaseScraper {
  constructor() {
    super('Costco');
    this.baseUrl = 'https://www.costco.com';
  }

  async search(query, destination, mcpTools) {
    try {
      console.log(`🔍 [Costco] 开始搜索: ${query}`);

      const searchUrl = `${this.baseUrl}/s?keyword=${encodeURIComponent(query)}`;
      await mcpTools.navigate({ url: searchUrl });
      await this.delay(3000);

      const productData = await mcpTools.evaluate({
        script: `
          (function() {
            const firstProduct = document.querySelector('.product');
            if (!firstProduct) return null;

            const titleEl = firstProduct.querySelector('.description a');
            const title = titleEl ? titleEl.textContent.trim() : '';

            const priceEl = firstProduct.querySelector('.price');
            const price = priceEl ? priceEl.textContent : '';

            const link = titleEl ? titleEl.href : '';

            const imgEl = firstProduct.querySelector('img');
            const imageUrl = imgEl ? imgEl.src : '';

            return { title, price, link, imageUrl };
          })()
        `
      });

      if (!productData || !productData.title) {
        return this.formatResult({ title: '未找到商品', available: false });
      }

      console.log(`✅ [Costco] 找到商品: ${productData.title.substring(0, 50)}...`);

      return this.formatResult({
        title: productData.title,
        price: this.normalizePrice(productData.price),
        currency: 'USD',
        shipping: 0, // Costco 会员免运费
        link: productData.link,
        imageUrl: productData.imageUrl,
        deliveryDays: '5-7'
      });

    } catch (error) {
      console.error(`❌ [Costco] 爬取失败: ${error.message}`);
      return this.formatResult({
        title: '爬取失败',
        available: false,
        error: error.message
      });
    }
  }
}
