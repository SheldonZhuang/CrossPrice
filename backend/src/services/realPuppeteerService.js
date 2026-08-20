import puppeteer from 'puppeteer';

/**
 * 真实的 Puppeteer 服务
 * 使用真实的 Puppeteer 库进行网页爬取
 */
export class RealPuppeteerService {
  constructor() {
    this.browser = null;
    this.page = null;
  }

  /**
   * 初始化浏览器
   */
  async init() {
    if (this.browser) return;

    console.log('🚀 启动 Puppeteer 浏览器...');

    this.browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1920x1080'
      ]
    });

    this.page = await this.browser.newPage();

    // 设置视口
    await this.page.setViewport({
      width: 1920,
      height: 1080
    });

    // 设置 User-Agent
    await this.page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );

    console.log('✅ Puppeteer 浏览器已启动');
  }

  /**
   * 导航到指定 URL
   * @param {string} url - 目标 URL
   */
  async navigate(url) {
    if (!this.page) await this.init();

    console.log(`🌐 导航到: ${url}`);

    try {
      await this.page.goto(url, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });
      return true;
    } catch (error) {
      console.error(`❌ 导航失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 执行 JavaScript 代码
   * @param {string} script - 要执行的 JavaScript 代码
   * @returns {Promise<any>} 执行结果
   */
  async evaluate(script) {
    if (!this.page) await this.init();

    try {
      // 如果 script 是函数字符串，需要包装执行
      const result = await this.page.evaluate((scriptStr) => {
        // 尝试执行脚本
        try {
          // 如果是立即执行函数表达式 (IIFE)
          if (scriptStr.trim().startsWith('(function')) {
            return eval(scriptStr);
          }
          // 否则直接执行
          return eval(`(${scriptStr})`);
        } catch (e) {
          console.error('Script execution error:', e);
          return null;
        }
      }, script);

      return result;
    } catch (error) {
      console.error(`❌ 脚本执行失败: ${error.message}`);
      return null;
    }
  }

  /**
   * 点击元素
   * @param {string} selector - CSS 选择器
   */
  async click(selector) {
    if (!this.page) await this.init();

    try {
      await this.page.click(selector);
      return true;
    } catch (error) {
      console.error(`❌ 点击失败 (${selector}): ${error.message}`);
      throw error;
    }
  }

  /**
   * 填充输入框
   * @param {string} selector - CSS 选择器
   * @param {string} value - 要填充的值
   */
  async fill(selector, value) {
    if (!this.page) await this.init();

    try {
      await this.page.type(selector, value);
      return true;
    } catch (error) {
      console.error(`❌ 填充失败 (${selector}): ${error.message}`);
      throw error;
    }
  }

  /**
   * 选择下拉框选项
   * @param {string} selector - CSS 选择器
   * @param {string} value - 要选择的值
   */
  async select(selector, value) {
    if (!this.page) await this.init();

    try {
      await this.page.select(selector, value);
      return true;
    } catch (error) {
      console.error(`❌ 选择失败 (${selector}): ${error.message}`);
      throw error;
    }
  }

  /**
   * 悬停在元素上
   * @param {string} selector - CSS 选择器
   */
  async hover(selector) {
    if (!this.page) await this.init();

    try {
      await this.page.hover(selector);
      return true;
    } catch (error) {
      console.error(`❌ 悬停失败 (${selector}): ${error.message}`);
      throw error;
    }
  }

  /**
   * 截图
   * @param {string} name - 截图名称
   * @param {Object} options - 截图选项
   */
  async screenshot(name, options = {}) {
    if (!this.page) await this.init();

    try {
      const path = `./screenshots/${name}.png`;
      await this.page.screenshot({
        path,
        fullPage: options.fullPage || false
      });
      console.log(`📸 截图已保存: ${path}`);
      return true;
    } catch (error) {
      console.error(`❌ 截图失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 等待指定时间
   * @param {number} ms - 毫秒数
   */
  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 等待元素出现
   * @param {string} selector - CSS 选择器
   * @param {number} timeout - 超时时间（毫秒）
   */
  async waitForSelector(selector, timeout = 30000) {
    if (!this.page) await this.init();

    try {
      await this.page.waitForSelector(selector, { timeout });
      return true;
    } catch (error) {
      console.error(`❌ 等待元素超时 (${selector}): ${error.message}`);
      return false;
    }
  }

  /**
   * 获取元素文本
   * @param {string} selector - CSS 选择器
   */
  async getText(selector) {
    if (!this.page) await this.init();

    try {
      const text = await this.page.$eval(selector, el => el.textContent.trim());
      return text;
    } catch (error) {
      console.error(`❌ 获取文本失败 (${selector}): ${error.message}`);
      return null;
    }
  }

  /**
   * 获取元素属性
   * @param {string} selector - CSS 选择器
   * @param {string} attribute - 属性名
   */
  async getAttribute(selector, attribute) {
    if (!this.page) await this.init();

    try {
      const value = await this.page.$eval(
        selector,
        (el, attr) => el.getAttribute(attr),
        attribute
      );
      return value;
    } catch (error) {
      console.error(`❌ 获取属性失败 (${selector}.${attribute}): ${error.message}`);
      return null;
    }
  }

  /**
   * 检查元素是否存在
   * @param {string} selector - CSS 选择器
   */
  async exists(selector) {
    if (!this.page) await this.init();

    try {
      const element = await this.page.$(selector);
      return element !== null;
    } catch (error) {
      return false;
    }
  }

  /**
   * 关闭浏览器
   */
  async close() {
    if (this.browser) {
      console.log('🔒 关闭 Puppeteer 浏览器...');
      await this.browser.close();
      this.browser = null;
      this.page = null;
      console.log('✅ Puppeteer 浏览器已关闭');
    }
  }
}
