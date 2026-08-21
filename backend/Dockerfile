# Railway 部署：Node + Chromium（Puppeteer 运行环境）
FROM node:20-slim

# 安装 Chromium 及运行依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    fonts-liberation \
    fonts-noto-cjk \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# 使用系统 Chromium，跳过 puppeteer 自带下载
ENV PUPPETEER_SKIP_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium \
    NODE_ENV=production

WORKDIR /app

# 构建上下文为仓库根（GitHub 自动部署），故路径带 backend/ 前缀
COPY backend/package*.json ./
RUN npm ci --omit=dev

COPY backend/src ./src

EXPOSE 3000
CMD ["node", "src/server.js"]
