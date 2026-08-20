/**
 * Puppeteer MCP 服务封装
 * 提供统一的浏览器自动化接口
 */
export class McpService {
  constructor(mcpTools) {
    this.tools = mcpTools;
    this.currentUrl = null;
  }

  /**
   * 导航到指定 URL
   * @param {string} url - 目标 URL
   * @param {Object} options - 导航选项
   */
  async navigate(url, options = {}) {
    try {
      console.log(`🌐 导航到: ${url}`);

      // 直接调用底层工具的 navigate 方法
      // RealPuppeteerService 接受 URL 字符串
      // 模拟工具接受对象 { url }
      await this.tools.navigate(url);

      this.currentUrl = url;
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
    try {
      // 直接调用底层工具的 evaluate 方法
      // RealPuppeteerService 接受脚本字符串
      const result = await this.tools.evaluate(script);
      return result;
    } catch (error) {
      console.error(`❌ 脚本执行失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 点击元素
   * @param {string} selector - CSS 选择器
   */
  async click(selector) {
    try {
      await this.tools.click(selector);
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
    try {
      await this.tools.fill(selector, value);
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
    try {
      await this.tools.select(selector, value);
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
    try {
      await this.tools.hover(selector);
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
    try {
      await this.tools.screenshot(name, options);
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
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const exists = await this.evaluate(`
        (function() {
          return document.querySelector('${selector}') !== null;
        })()
      `);

      if (exists) {
        return true;
      }

      await this.delay(500);
    }

    throw new Error(`等待元素超时: ${selector}`);
  }

  /**
   * 获取元素文本
   * @param {string} selector - CSS 选择器
   */
  async getText(selector) {
    return await this.evaluate(`
      (function() {
        const el = document.querySelector('${selector}');
        return el ? el.textContent.trim() : null;
      })()
    `);
  }

  /**
   * 获取元素属性
   * @param {string} selector - CSS 选择器
   * @param {string} attribute - 属性名
   */
  async getAttribute(selector, attribute) {
    return await this.evaluate(`
      (function() {
        const el = document.querySelector('${selector}');
        return el ? el.getAttribute('${attribute}') : null;
      })()
    `);
  }

  /**
   * 检查元素是否存在
   * @param {string} selector - CSS 选择器
   */
  async exists(selector) {
    return await this.evaluate(`
      (function() {
        return document.querySelector('${selector}') !== null;
      })()
    `);
  }
}
