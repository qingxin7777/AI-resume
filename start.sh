#!/bin/bash
echo "========================================"
echo "  AI 简历优化助手 - 启动中..."
echo "========================================"
echo ""

DIR="$(cd "$(dirname "$0")" && pwd)"

# 启动后端
echo "[1/2] 启动后端服务..."
cd "$DIR/backend"
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &
echo "      后端: http://localhost:8000"

sleep 3

# 启动前端
echo "[2/2] 启动前端服务..."
cd "$DIR/frontend"
npm run dev &
echo "      前端: http://localhost:3000"

echo ""
echo "========================================"
echo "  启动完成！"
echo "  打开浏览器访问 http://localhost:3000"
echo "========================================"
echo ""
echo "  按 Ctrl+C 停止所有服务"

wait
