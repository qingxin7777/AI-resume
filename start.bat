@echo off
title AI Resume Optimizer

set PATH=%PATH%;D:\Program Files\nodejs

echo ========================================
echo   AI Resume Optimizer
echo ========================================
echo.

echo [1/2] Starting backend (port 8000)...
start "Backend" cmd /c "cd /d E:\AI-resume\backend && python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

timeout /t 3 /nobreak >nul

echo [2/2] Starting frontend (port 3000)...
start "Frontend" cmd /c "cd /d E:\AI-resume\frontend && npm run dev"

echo.
echo ========================================
echo   Done! Open http://localhost:3000
echo   API docs: http://localhost:8000/docs
echo ========================================
echo.

pause
