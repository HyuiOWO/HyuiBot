const http = require('http');
const fs = require('fs');
const path = require('path');

let client = null;
let cachedGuilds = [];
let cachedChannels = new Map();
let lastCacheTime = 0;
const CACHE_TTL = 30000;

function setClient(discordClient) {
    if (!client) {
        client = discordClient;
        console.log('✅ Web server đã kết nối với Discord client');
    }
}

async function refreshCache() {
    if (!client || Date.now() - lastCacheTime < CACHE_TTL) return;
    
    cachedGuilds = client.guilds.cache.map(g => ({
        id: g.id,
        name: g.name,
        icon: g.iconURL({ dynamic: true, size: 64 }) || ''
    }));
    
    for (const guild of client.guilds.cache.values()) {
        const channels = guild.channels.cache
            .filter(c => c.type === 0)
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

function getMainPage(error = '') {
    const guildsJson = JSON.stringify(cachedGuilds);
    const channelsJson = JSON.stringify(Object.fromEntries(cachedChannels));
    
    return `<!DOCTYPE html>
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
        .header { text-align: center; margin-bottom: 25px; }
        .emoji { font-size: 3em; }
        h1 { color: #ffd700; font-size: 2em; margin: 10px 0; }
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
        }
        select:focus, input:focus { outline: none; border-color: #ffd700; }
        select option { background: #1a1a2e; color: #fff; }
        button {
            background: linear-gradient(135deg, #ffd700, #ffaa00);
            color: #1a1a2e;
            border: none;
            font-weight: bold;
            cursor: pointer;
            margin-top: 15px;
        }
        button:hover { transform: translateY(-2px); }
        button:disabled { background: #555; cursor: not-allowed; transform: none; }
        .error { color: #ff4444; text-align: center; margin: 10px 0; }
        .success { color: #00ff00; text-align: center; margin: 10px 0; }
        .info { color: #aaa; text-align: center; font-size: 0.8em; margin-top: 15px; }
        .refresh-btn { background: transparent; border: 1px solid #ffd700; color: #ffd700; font-size: 0.8em; padding: 8px; margin-top: 5px; }
        .step { display: none; }
        .step.active { display: block; }
        .back-btn { background: transparent; border: 1px solid #666; color: #aaa; font-size: 0.8em; padding: 8px; }
        .avatar { width: 40px; height: 40px; border-radius: 50%; border: 2px solid #ffd700; display: inline-block; vertical-align: middle; margin-right: 10px; background: #333; }
        .server-info { display: flex; align-items: center; padding: 10px; background: rgba(255,255,255,0.05); border-radius: 10px; margin-bottom: 15px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="emoji">🎰</div>
            <h1>Hyui Casino</h1>
            <p>Bot: <span class="status">Online</span></p>
        </div>
        ${error ? '<div class="error">' + error + '</div>' : ''}
        <div class="step active" id="step1">
            <label>📌 Chọn Server:</label>
            <select id="guildSelect" onchange="onGuildSelect()">
                <option value="">-- Chọn Server --</option>
            </select>
            <button class="refresh-btn" onclick="location.reload()">🔄 Làm mới danh sách</button>
        </div>
        <div class="step" id="step2">
            <button class="back-btn" onclick="goToStep(1)">◀ Quay lại</button>
            <div class="server-info" id="serverInfo"></div>
            <label>💬 Chọn Kênh:</label>
            <select id="channelSelect"><option value="">-- Chọn Kênh --</option></select>
            <button onclick="goToStep(3)">Tiếp tục →</button>
        </div>
        <div class="step" id="step3">
            <button class="back-btn" onclick="goToStep(2)">◀ Quay lại</button>
            <div class="server-info" id="channelInfo"></div>
            <label>✏️ Nội dung tin nhắn:</label>
            <input type="text" id="messageContent" placeholder="Nhập tin nhắn..." maxlength="2000">
            <button id="sendBtn" onclick="sendMessage()">📨 Gửi tin nhắn</button>
            <div id="sendResult"></div>
        </div>
        <p class="info">Hyui Casino • Remote Chat</p>
    </div>
    <script>
        const guildChannels = ${channelsJson};
        const guilds = ${guildsJson};
        
        // Điền danh sách server
        const guildSelect = document.getElementById('guildSelect');
        guilds.forEach(g => {
            const opt = document.createElement('option');
            opt.value = g.id;
            opt.textContent = g.name;
            guildSelect.appendChild(opt);
        });
        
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
            channelSelect.innerHTML = '<option value="">-- Chọn Kênh --</option>';
            channels.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.id;
                opt.textContent = '#' + c.name;
                channelSelect.appendChild(opt);
            });
            goToStep(2);
        }
        
        function updateServerInfo() {
            const guildId = document.getElementById('guildSelect').value;
            const guild = guilds.find(g => g.id === guildId);
            if (guild) {
                document.getElementById('serverInfo').innerHTML = 
                    (guild.icon ? '<img class="avatar" src="' + guild.icon + '" alt="">' : '') +
                    '<strong>' + guild.name + '</strong>';
            }
        }
        
        function updateChannelInfo() {
            const guildId = document.getElementById('guildSelect').value;
            const guild = guilds.find(g => g.id === guildId);
            const channelId = document.getElementById('channelSelect').value;
            const channels = guildChannels[guildId] || [];
            const channel = channels.find(c => c.id === channelId);
            if (guild && channel) {
                document.getElementById('channelInfo').innerHTML = 
                    (guild.icon ? '<img class="avatar" src="' + guild.icon + '" alt="">' : '') +
                    '<strong>' + guild.name + '</strong> → #' + channel.name;
            }
        }
        
        async function sendMessage() {
            const guildId = document.getElementById('guildSelect').value;
            const channelId = document.getElementById('channelSelect').value;
            const content = document.getElementById('messageContent').value.trim();
            const sendBtn = document.getElementById('sendBtn');
            const resultDiv = document.getElementById('sendResult');
            if (!guildId || !channelId) { resultDiv.innerHTML = '<div class="error">❌ Chọn Server và Kênh!</div>'; return; }
            if (!content) { resultDiv.innerHTML = '<div class="error">❌ Nhập nội dung!</div>'; return; }
            sendBtn.disabled = true; sendBtn.textContent = '⏳...'; resultDiv.innerHTML = '';
            try {
                const res = await fetch('/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ guildId, channelId, content }) });
                const data = await res.json();
                resultDiv.innerHTML = data.success ? '<div class="success">✅ Đã gửi!</div>' : '<div class="error">❌ ' + data.error + '</div>';
                if (data.success) document.getElementById('messageContent').value = '';
            } catch (err) { resultDiv.innerHTML = '<div class="error">❌ Lỗi kết nối!</div>'; }
            sendBtn.disabled = false; sendBtn.textContent = '📨 Gửi tin nhắn';
        }
        
        document.getElementById('messageContent').addEventListener('keypress', function(e) { if (e.key === 'Enter') sendMessage(); });
    </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

    if (req.method === 'POST' && req.url === '/send') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', async () => {
            try {
                const { guildId, channelId, content } = JSON.parse(body);
                if (!client) throw new Error('Bot chưa sẵn sàng');
                const guild = client.guilds.cache.get(guildId);
                if (!guild) throw new Error('Không tìm thấy server');
                const channel = guild.channels.cache.get(channelId);
                if (!channel) throw new Error('Không tìm thấy kênh');
                await channel.send(content);
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: true }));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: false, error: err.message }));
            }
        });
        return;
    }

    if (req.method === 'GET') {
        await refreshCache();
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(getMainPage());
        return;
    }

    res.writeHead(404);
    res.end('404');
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log('🌐 Web server port ' + PORT);
});

module.exports = { server, setClient };