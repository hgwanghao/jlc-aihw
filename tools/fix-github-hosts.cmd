@echo off
chcp 65001 >nul
set "SCRIPT=%~dp0fix-github-hosts.ps1"
set "ARG="
if /i "%~1"=="undo" set "ARG=-Undo"

echo 即将请求管理员权限（会弹出 UAC 窗口，请点「是」）
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','\"%SCRIPT%\"','%ARG%'"
