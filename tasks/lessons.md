# Lessons — CrossPrice 项目积累

## 部署类

1. **Monorepo 连 GitHub 自动部署，两个平台都要显式指定子目录**（2026-08-21 两次踩坑）：
   - Railway：根目录放 `railway.json` 指定 `dockerfilePath`，且 Dockerfile 的 COPY 路径要按"仓库根为构建上下文"来写
   - Vercel：`vercel project update <name> --root-directory frontend`
   - 症状一致：构建失败/ENOENT package.json，因为默认从仓库根构建

2. **Git Bash (MSYS) 会把 `/data` 这类参数自动转换成 Windows 路径**（`C:/Program Files/Git/data`）传给 CLI。给云平台设置以 `/` 开头的环境变量时必须加 `MSYS_NO_PATHCONV=1` 前缀，设置后要回读验证。

3. **CLI 手动部署成功 ≠ GitHub 自动部署成功**：`railway up`/`vercel deploy` 从子目录上传，自动部署从仓库根构建，两条路径的构建上下文不同，必须分别验证。

## 爬虫类

4. **搜索页比商品页好爬**：iHerb 商品页有 Cloudflare 挑战，搜索页畅通且价格就在 `data-ga-discount-price` 属性里。先看搜索页能否满足需求，别急着进详情页。

5. **手写测试 fixture 无法代替真实 HTML 快照**：Amazon/iHerb 解析器在手写 fixture 上全绿、在真实页面上全挂。上线前必须用 `fetchHtml` 抓一份真实页面存为 fixture 并纳入测试。

6. **正则解析 HTML 必须先切块再提取**：跨块的懒惰匹配会把 A 商品标题配上 B 商品价格，且静默不报错。

7. **puppeteer 的 launch 失败/浏览器崩溃会永久缓存坏单例**：缓存 Promise 时要 `.catch(() => promise = null)` 并监听 `disconnected` 事件重置。

## 流程类

8. **审查者卡死时（10 分钟无进展）**：机械小任务直接由主控用 Bash 验证等价的审查点，不要傻等或重派。

9. **端到端验收要尽早跑**：本项目 Task 3/4 单元测试全绿，但 E2E 第一次跑就暴露两个爬虫在真实站点全部失效。快照测试保逻辑，E2E 保现实。

10. **比价类工具"能否直邮"比"标价高低"更决定结论**：Walmart 标价最低但不直邮香港，运费吃掉全部差价；iHerb 稍贵但直邮全球成为最优。总费用模型必须包含可达性判断。

11. **用户输入不是关键词，是"任意粘贴文本"**：分享文案（含链接/邀请码广告/繁体长标题）直接当搜索词会导致 0 结果或模糊兜底错配——而错配结果会静默成为 bestDeal，比搜不到更危险。入口必须有查询清洗层（compareService 统一做，爬虫和降级组共享），并配相关性守卫（结果标题必须命中核心 token）。

12. **同一站点对 puppeteer 和普通 HTTP 的响应可能完全相反**：HKTVmall 商品页 puppeteer 导航 30s 超时，axios 却 200/385KB 秒回且 og:title 齐全。抓静态元信息（og:title）优先用轻量 HTTP，别默认上无头浏览器。

13. **og:title 的 `|` 分段语义与分享文案相反**：分享文案 `商品名 | 平台名`（取前段），og:title 可能 `品牌 | 商品名`（取后段）。按"最长段"取商品名主体对两种格式都稳。
