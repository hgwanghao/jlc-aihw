@echo off
chcp 65001 >nul
REM 启动 EasyEDA 桥接服务（node 不在 PATH，必须用完整路径）
set "NODE=D:\Program Files\node\node.exe"
set "SERVER=C:\Users\王浩\.dsh\skills\easyeda-api\scripts\bridge-server.mjs"

if not exist "%NODE%" (
  echo [FAIL] 找不到 node: %NODE%
  pause
  exit /b 1
)
if not exist "%SERVER%" (
  echo [FAIL] 找不到桥接服务: %SERVER%
  pause
  exit /b 1
)

echo 正在启动 EasyEDA 桥接服务...
echo 启动后请确认 EasyEDA 专业版已打开，且 API Gateway 菜单显示已连接。
echo 关闭本窗口即停止服务。
echo.
"%NODE%" "%SERVER%"
pause
