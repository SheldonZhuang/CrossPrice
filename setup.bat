@echo off
echo ========================================
echo   PriceCompare 项目初始化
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

echo [2/4] 安装前端依赖...
cd ..\frontend
call npm install
if %errorlevel% neq 0 (
    echo 前端依赖安装失败！
    pause
    exit /b 1
)
echo.

echo [3/4] 检查环境变量...
cd ..\backend
if not exist .env (
    echo 创建 .env 文件...
    copy .env.example .env
)
echo.

echo [4/4] 初始化完成！
echo.
echo ========================================
echo   下一步操作：
echo ========================================
echo 1. 启动 MongoDB: mongod
echo 2. 启动后端: cd backend ^&^& npm run dev
echo 3. 启动前端: cd frontend ^&^& npm run dev
echo 4. 访问: http://localhost:5173
echo ========================================
echo.
pause
