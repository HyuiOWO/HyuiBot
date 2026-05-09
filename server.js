const http = require('http');
const fs = require('fs');
const path = require('path');

// Cache cho client và guilds
let client = null;
let cachedGuilds = [];
let cachedChannels = new Map();
let lastCacheTime = 0;
const CACHE_TTL = 30000; // 30 giây

// Hàm lấy client từ index.js
function setClient(discordClient) {
    client = discordClient;
}

// Hàm cập nhật cache guilds và channels
async function refreshCache() {
    if (!client || Date.now() - lastCacheTime < CACHE_TTL) return;
    
    cachedGuilds = client.guilds.cache.map(g => ({
        id: g.id,
        name: g.name,
        icon: g.iconURL({ dynamic: true, size: 64 }) || ''
    }));
    
    for (const guild of client.guilds.cache.values()) {
        const channels = guild.channels.cache
            .filter(c => c.type === 0) // Chỉ text channels
            .sort((a, b) => a.position - b.position)
            .map(c => ({
                id: c.id,
                name: c.name,
                guildId: guild.id,
                guildName: guild.name
            }));
        cachedChannels.set(guild.id, channels);
    }
    
    lastCacheTime = Date.now();
}

// HTML Template
function getMainPage(error = '') {
    return `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Hyui Casino - Remote Chat</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', Arial, sans-serif;
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
            color: #fff;
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
        }
        .container {
            background: rgba(0,0,0,0.4);
            border-radius: 20px;
            padding: 30px;
            max-width: 500px;
            width: 100%;
            border: 2px solid #ffd700;
            box-shadow: 0 10px 40px rgba(0,0,0,0.5);
        }
        .header {
            text-align: center;
            margin-bottom: 25px;
        }
        .emoji { font-size: 3em; }
        h1 { color: #ffd700; font-size: 2em; margin: 10px 0; }
        .subtitle { color: #aaa; font-size: 0.9em; margin-bottom: 5px; }
        .status { color: #00ff00; font-weight: bold; }
        select, input, button {
            width: 100%;
            padding: 12px 15px;
            margin: 8px 0;
            border-radius: 10px;
            border: 1px solid #444;
            background: rgba(255,255,255,0.1);
            color: #fff;
            font-size: 1em;
            transition: all 0.3s;
        }
        select:focus, input:focus {
            outline: none;
            border-color: #ffd700;
            background: rgba(255,255,255,0.2);
        }
        select option {
            background: #1a1a2e;
            color: #fff;
        }
        button {
            background: linear-gradient(135deg, #ffd700, #ffaa00);
            color: #1a1a2e;
            border: none;
            font-weight: bold;
            cursor: pointer;
            letter-spacing: 1px;
            margin-top: 15px;
        }
        button:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 20px rgba(255,215,0,0.4);
        }
        button:disabled {
            background: #555;
            cursor: not-allowed;
            transform: none;
            box-shadow: none;
        }
        .error { color: #ff4444; text-align: center; margin: 10px 0; font-size: 0.9em; }
        .success { color: #00ff00; text-align: center; margin: 10px 0; font-size: 0.9em; }
        .info { color: #aaa; text-align: center; font-size: 0.8em; margin-top: 15px; }
        .refresh-btn {
            background: transparent;
            border: 1px solid #ffd700;
            color: #ffd700;
            font-size: 0.8em;
            padding: 8px;
            margin-top: 5px;
        }
        .step { display: none; }
        .step.active { display: block; }
        .back-btn {
            background: transparent;
            border: 1px solid #666;
            color: #aaa;
            font-size: 0.8em;
            padding: 8px;
        }
        .avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            border: 2px solid #ffd700;
            display: inline-block;
            vertical-align: middle;
            margin-right: 10px;
            background: #333;
        }
        .server-info {
            display: flex;
            align-items: center;
            padding: 10px;
            background: rgba(255,255,255,0.05);
            border-radius: 10px;
            margin-bottom: 15px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="emoji">🎰</div>
            <h1>Hyui Casino</h1>
            <p class="subtitle">Remote Chat Control</p>
            <p>Bot: <span class="status">Online</span></p>
        </div>

        ${error ? `<div class="error">${error}</div>` : ''}

        <!-- Bước 1: Chọn Server -->
        <div class="step active" id="step1">
            <label>📌 Chọn Server:</label>
            <select id="guildSelect" onchange="onGuildSelect()">
                <option value="">-- Chọn Server --</option>
                ${cachedGuilds.map(g => `<option value="${g.id}">${g.name}</option>`).join('')}
            </select>
            <button class="refresh-btn" onclick="location.reload()">🔄 Làm mới danh sách</button>
        </div>

        <!-- Bước 2: Chọn Kênh -->
        <div class="step" id="step2">
            <button class="back-btn" onclick="goToStep(1)">◀ Quay lại chọn Server</button>
            <div class="server-info" id="serverInfo"></div>
            <label>💬 Chọn Kênh:</label>
            <select id="channelSelect">
                <option value="">-- Chọn Kênh --</option>
            </select>
            <button onclick="goToStep(3)">Tiếp tục →</button>
        </div>

        <!-- Bước 3: Gửi tin nhắn -->
        <div class="step" id="step3">
            <button class="back-btn" onclick="goToStep(2)">◀ Quay lại chọn Kênh</button>
            <div class="server-info" id="channelInfo"></div>
            <label>✏️ Nội dung tin nhắn:</label>
            <input type="text" id="messageContent" placeholder="Nhập tin nhắn..." maxlength="2000">
            <button id="sendBtn" onclick="sendMessage()">📨 Gửi tin nhắn</button>
            <div id="sendResult"></div>
        </div>

        <p class="info">Hyui Casino • Remote Chat v1.0</p>
    </div>

    <script>
        const guildChannels = ${JSON.stringify(Object.fromEntries(cachedChannels))};
        
        function goToStep(step) {
            document.querySelectorAll('.step').forEach(el => el.classList.remove('active'));
            document.getElementById('step' + step).classList.add('active');
            
            if (step === 2) updateServerInfo();
            if (step === 3) updateChannelInfo();
        }

        function onGuildSelect() {
            const guildId = document.getElementById('guildSelect').value;
            if (!guildId) return;
            
            const channels = guildChannels[guildId] || [];
            const channelSelect = document.getElementById('channelSelect');
            channelSelect.innerHTML = '<option value="">-- Chọn Kênh --</option>' +
                channels.map(c => `<option value="${c.id}">#${c.name}</option>`).join('');
            
            goToStep(2);
        }

        function updateServerInfo() {
            const guildId = document.getElementById('guildSelect').value;
            const guild = ${JSON.stringify(cachedGuilds)}.find(g => g.id === guildId);
            if (guild) {
                document.getElementById('serverInfo').innerHTML = 
                    (guild.icon ? `<img class="avatar" src="${guild.icon}" alt="">` : '') +
                    `<strong>${guild.name}</strong>`;
            }
        }

        function updateChannelInfo() {
            const guildId = document.getElementById('guildSelect').value;
            const guild = ${JSON.stringify(cachedGuilds)}.find(g => g.id === guildId);
            const channelId = document.getElementById('channelSelect').value;
            const channels = guildChannels[guildId] || [];
            const channel = channels.find(c => c.id === channelId);
            if (guild && channel) {
                document.getElementById('channelInfo').innerHTML = 
                    (guild.icon ? `<img class="avatar" src="${guild.icon}" alt="">` : '') +
                    `<strong>${guild.name}</strong> → #${channel.name}`;
            }
        }

        async function sendMessage() {
            const guildId = document.getElementById('guildSelect').value;
            const channelId = document.getElementById('channelSelect').value;
            const content = document.getElementById('messageContent').value.trim();
            const sendBtn = document.getElementById('sendBtn');
            const resultDiv = document.getElementById('sendResult');
            
            if (!guildId || !channelId) {
                resultDiv.innerHTML = '<div class="error">❌ Vui lòng chọn Server và Kênh!</div>';
                return;
            }
            if (!content) {
                resultDiv.innerHTML = '<div class="error">❌ Vui lòng nhập nội dung tin nhắn!</div>';
                return;
            }
            
            sendBtn.disabled = true;
            sendBtn.textContent = '⏳ Đang gửi...';
            resultDiv.innerHTML = '';
            
            try {
                const res = await fetch('/send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ guildId, channelId, content })
                });
                const data = await res.json();
                
                if (data.success) {
                    resultDiv.innerHTML = '<div class="success">✅ Đã gửi tin nhắn thành công!</div>';
                    document.getElementById('messageContent').value = '';
                } else {
                    resultDiv.innerHTML = `<div class="error">❌ ${data.error || 'Lỗi không xác định'}</div>`;
                }
            } catch (err) {
                resultDiv.innerHTML = '<div class="error">❌ Lỗi kết nối đến server!</div>';
            }
            
            sendBtn.disabled = false;
            sendBtn.textContent = '📨 Gửi tin nhắn';
        }

        // Xử lý Enter key
        document.getElementById('messageContent')?.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') sendMessage();
        });
    </script>
</body>
</html>`;
}

// Tạo HTTP Server
const server = http.createServer(async (req, res) => {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    // POST /send - Gửi tin nhắn
    if (req.method === 'POST' && req.url === '/send') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', async () => {
            try {
                const { guildId, channelId, content } = JSON.parse(body);
                
                if (!client) {
                    throw new Error('Bot chưa sẵn sàng');
                }
                
                const guild = client.guilds.cache.get(guildId);
                if (!guild) {
                    throw new Error('Không tìm thấy server');
                }
                
                const channel = guild.channels.cache.get(channelId);
                if (!channel) {
                    throw new Error('Không tìm thấy kênh');
                }
                
                await channel.send(content);
                
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: true, message: 'Đã gửi tin nhắn!' }));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: false, error: err.message }));
            }
        });
        return;
    }

    // GET / - Trang chính
    if (req.method === 'GET' && (req.url === '/' || req.url === '')) {
        await refreshCache();
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(getMainPage());
        return;
    }

    // 404
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found');
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`🌐 Web server đang chạy trên cổng ${PORT}`);
    console.log(`💬 Remote Chat: http://localhost:${PORT}`);
});

module.exports = { server, setClient };