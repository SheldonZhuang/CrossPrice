@echo off
echo ========================================
echo   CrossPrice 项目初始化
echo ========================================
echo.

echo [1/4] 安装后端依赖...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo 后端依赖安装失败！
    pause
    exit /b 1
)
echo.

echo [2/4] 安装 Puppeteer Chrome...
call npx puppeteer browsers install chrome
echo.

echo [3/4] 安装前端依赖...
cd ..\frontend
call npm install
if %errorlevel% neq 0 (
    echo 前端依赖安装失败！
    pause
    exit /b 1
)
cd ..
echo.

echo [4/4] 初始化完成！
echo.
echo ========================================
echo   下一步操作：
echo ========================================
echo 1. 双击 start-dev.bat 一键启动
echo    （或手动: cd backend ^&^& npm run dev / cd frontend ^&^& npm run dev）
echo 2. 访问: http://localhost:5173
echo ========================================
echo.
pause
