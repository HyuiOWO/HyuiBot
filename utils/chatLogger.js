const fs = require('fs');
const path = require('path');

const chatLogPath = path.join(__dirname, '..', 'database', 'chatLogs.json');

// Đọc database chat log
function readChatLogs() {
    try {
        return JSON.parse(fs.readFileSync(chatLogPath, 'utf8') || '{}');
    } catch {
        return {};
    }
}

// Ghi database chat log
function writeChatLogs(data) {
    fs.writeFileSync(chatLogPath, JSON.stringify(data, null, 2));
}

// Lấy ngày hiện tại (YYYY-MM-DD) theo giờ VN
function getTodayVN() {
    const now = new Date();
    const vnTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
    return `${vnTime.getFullYear()}-${String(vnTime.getMonth() + 1).padStart(2, '0')}-${String(vnTime.getDate()).padStart(2, '0')}`;
}

// Log chat
function logChat(userId, username, channelId, channelName, guildId, guildName) {
    const logs = readChatLogs();
    const today = getTodayVN();
    
    if (!logs[today]) {
        logs[today] = {};
    }
    
    if (!logs[today][userId]) {
        logs[today][userId] = {
            username,
            count: 0,
            channels: {},
            guilds: {},
            lastActive: new Date().toISOString()
        };
    }
    
    logs[today][userId].count++;
    logs[today][userId].username = username;
    logs[today][userId].lastActive = new Date().toISOString();
    
    // Log theo kênh
    if (!logs[today][userId].channels[channelId]) {
        logs[today][userId].channels[channelId] = { name: channelName, count: 0 };
    }
    logs[today][userId].channels[channelId].count++;
    
    // Log theo server
    if (guildId && guildName) {
        if (!logs[today][userId].guilds[guildId]) {
            logs[today][userId].guilds[guildId] = { name: guildName, count: 0 };
        }
        logs[today][userId].guilds[guildId].count++;
    }
    
    writeChatLogs(logs);
}

// Lấy bảng xếp hạng chat hôm nay
function getTodayTopChatters(limit = 10) {
    const logs = readChatLogs();
    const today = getTodayVN();
    
    if (!logs[today]) return [];
    
    return Object.entries(logs[today])
        .map(([userId, data]) => ({
            userId,
            username: data.username,
            count: data.count,
            channels: data.channels,
            guilds: data.guilds,
            lastActive: data.lastActive
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);
}

// Lấy tổng số tin nhắn hôm nay
function getTodayTotalMessages() {
    const logs = readChatLogs();
    const today = getTodayVN();
    
    if (!logs[today]) return 0;
    
    return Object.values(logs[today]).reduce((total, user) => total + user.count, 0);
}

// Lấy tổng số người chat hôm nay
function getTodayTotalChatters() {
    const logs = readChatLogs();
    const today = getTodayVN();
    
    if (!logs[today]) return 0;
    
    return Object.keys(logs[today]).length;
}

// Reset log ngày mới (xóa dữ liệu cũ hơn 7 ngày)
function cleanOldLogs() {
    const logs = readChatLogs();
    const today = new Date();
    const vnTime = new Date(today.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
    
    Object.keys(logs).forEach(date => {
        const logDate = new Date(date);
        const diffDays = Math.floor((vnTime - logDate) / (1000 * 60 * 60 * 24));
        
        if (diffDays > 7) {
            delete logs[date];
        }
    });
    
    writeChatLogs(logs);
}

module.exports = {
    logChat,
    getTodayTopChatters,
    getTodayTotalMessages,
    getTodayTotalChatters,
    cleanOldLogs,
    getTodayVN
};