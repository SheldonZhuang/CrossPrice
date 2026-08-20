@echo off
echo ========================================
echo   启动 PriceCompare 开发服务器
echo ========================================
echo.

echo 正在启动后端服务器...
start "PriceCompare Backend" cmd /k "cd backend && npm run dev"

timeout /t 3 /nobreak >nul

echo 正在启动前端服务器...
start "PriceCompare Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ========================================
echo   服务器已启动！
echo ========================================
echo   后端: http://localhost:3000
echo   前端: http://localhost:5173
echo ========================================
echo.
echo 按任意键关闭此窗口...
pause >nul
