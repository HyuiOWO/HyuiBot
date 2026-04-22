#!/bin/bash

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  HYUI CASINO - AUTO RESTART"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

while true; do
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Khởi động bot..."
    node index.js
    
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Bot đã dừng. Đợi 5 giây trước khi khởi động lại..."
    sleep 5
done