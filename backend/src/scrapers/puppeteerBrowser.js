import puppeteer from 'puppeteer';

let browserPromise = null;

const ARGS = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
  '--disable-gpu', '--window-size=1366,900'];

export function getBrowser() {
  if (!browserPromise) {
    browserPromise = puppeteer.launch({ headless: true, args: ARGS });
    // 浏览器崩溃/断开后清空单例；启动失败也不缓存失败 Promise，下次可重试
    // 仅当仍是当前单例时才清空，避免旧实例的事件误清新实例
    const p = browserPromise;
    p.then(b => b.on('disconnected', () => { if (browserPromise === p) browserPromise = null; }))
      .catch(() => { if (browserPromise === p) browserPromise = null; });
  }
  return browserPromise;
}

export async function fetchHtml(url, { waitMs = 3000, timeout = 30000 } = {}) {
  const browser = await getBrowser();
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout });
    await new Promise(r => setTimeout(r, waitMs));
    return { html: await page.content() };
  } finally {
    await page.close();
  }
}

export async function closeBrowser() {
  if (browserPromise) {
    const b = await browserPromise;
    await b.close();
    browserPromise = null;
  }
}
