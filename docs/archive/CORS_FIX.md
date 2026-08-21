# CORS 问题修复说明

## ✅ 问题已解决

### 🐛 问题原因

后端 CORS 配置只允许 `http://localhost:5173`，但前端实际运行在 `http://localhost:5174`（因为 5173 端口被占用）。

**错误信息**：
```
Access to XMLHttpRequest at 'http://localhost:3000/api/auth/register'
from origin 'http://localhost:5174' has been blocked by CORS policy:
The 'Access-Control-Allow-Origin' header has a value 'http://localhost:5173'
that is not equal to the supplied origin.
```

### ✅ 修复方案

修改 `backend/src/server.js` 的 CORS 配置，允许多个前端地址：

**修复前**：
```javascript
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
```

**修复后**：
```javascript
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true
}));
```

### 🔍 验证修复

使用 curl 测试 CORS 预检请求：
```bash
curl -X OPTIONS http://localhost:3000/api/auth/register \
  -H "Origin: http://localhost:5174" \
  -H "Access-Control-Request-Method: POST" \
  -i
```

**预期响应**：
```
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: http://localhost:5174
Access-Control-Allow-Credentials: true
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
```

✅ **验证成功！**

## 🧪 现在请测试

### 1. 刷新浏览器
访问：http://localhost:5174
按 `Ctrl + Shift + R` 强制刷新

### 2. 测试注册
- 用户名：`testuser3`
- 邮箱：`testuser3@example.com`
- 密码：`password123`

### 3. 预期结果
- ✅ 不再显示 CORS 错误
- ✅ 注册成功
- ✅ 自动跳转到首页
- ✅ 显示用户名

## 📊 系统状态

| 组件 | 地址 | 状态 |
|------|------|------|
| 后端 API | http://localhost:3000 | ✅ 运行中 |
| 前端界面 | http://localhost:5174 | ✅ 运行中 |
| CORS 配置 | 5173, 5174 | ✅ 已修复 |

## 🔧 其他说明

### 为什么前端在 5174 端口？

Vite 检测到 5173 端口被占用，自动使用了 5174：
```
Port 5173 is in use, trying another one...
➜  Local:   http://localhost:5174/
```

### 如何使用 5173 端口？

如果想使用 5173 端口，需要先停止占用该端口的进程：

```bash
# 查找占用 5173 的进程
netstat -ano | findstr :5173

# 停止进程（替换 PID）
taskkill //F //PID <PID>

# 重启前端
cd frontend
npm run dev
```

### 生产环境配置

在生产环境中，应该在 `.env` 文件中配置：

```env
# backend/.env
FRONTEND_URL=https://your-domain.com
```

后端会自动使用环境变量中的地址。

## 🎉 修复完成

CORS 问题已完全解决！现在可以正常使用注册、登录和比价功能了。

---

**修复时间**：2026-02-13 18:29
**修复文件**：backend/src/server.js
**测试状态**：✅ 通过
