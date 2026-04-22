const fs = require('fs');
const path = require('path');
const db = require('../database/db');

const levelPath = path.join(__dirname, '..', 'database', 'levels.json');

// Cấu hình XP
const XP_CONFIG = {
    CHAT_XP: 1,           // XP khi chat thường
    COMMAND_XP: 2,        // XP khi dùng lệnh bot
    BASE_XP: 30,          // XP cần cho cấp 2
    XP_INCREMENT: 10,     // XP tăng thêm mỗi cấp
    BASE_REWARD: 1000,    // Thưởng cấp 2
    REWARD_INCREMENT: 500 // Thưởng tăng thêm mỗi cấp
};

// Đọc database level
function readLevels() {
    try {
        return JSON.parse(fs.readFileSync(levelPath, 'utf8') || '{}');
    } catch {
        return {};
    }
}

// Ghi database level
function writeLevels(data) {
    fs.writeFileSync(levelPath, JSON.stringify(data, null, 2));
}

// Lấy hoặc tạo dữ liệu level cho user
function getUserLevel(userId) {
    const levels = readLevels();
    if (!levels[userId]) {
        levels[userId] = {
            level: 1,
            xp: 0,
            totalXp: 0,
            lastChat: null
        };
        writeLevels(levels);
    }
    return levels[userId];
}

// Tính XP cần cho level tiếp theo
function getXpNeeded(level) {
    if (level === 1) return XP_CONFIG.BASE_XP;
    return XP_CONFIG.BASE_XP + (level - 1) * XP_CONFIG.XP_INCREMENT;
}

// Tính thưởng khi lên cấp
function getLevelReward(level) {
    if (level === 2) return XP_CONFIG.BASE_REWARD;
    return XP_CONFIG.BASE_REWARD + (level - 2) * XP_CONFIG.REWARD_INCREMENT;
}

// Thêm XP cho user
function addXp(userId, amount, client = null) {
    const levels = readLevels();
    const userLevel = getUserLevel(userId);
    
    let oldLevel = userLevel.level;
    let newLevel = oldLevel;
    let xp = userLevel.xp + amount;
    let totalXp = userLevel.totalXp + amount;
    let leveledUp = false;
    let totalReward = 0;
    
    // Kiểm tra lên cấp
    while (xp >= getXpNeeded(newLevel)) {
        xp -= getXpNeeded(newLevel);
        newLevel++;
        leveledUp = true;
        totalReward += getLevelReward(newLevel);
    }
    
    // Cập nhật database
    levels[userId] = {
        level: newLevel,
        xp: xp,
        totalXp: totalXp,
        lastChat: new Date().toISOString()
    };
    writeLevels(levels);
    
    // Nếu lên cấp, cộng thưởng vào balance
    if (leveledUp) {
        const userData = db.getUser(userId);
        db.updateUser(userId, { balance: (userData.balance || 1000) + totalReward });
    }
    
    return {
        oldLevel,
        newLevel,
        xp,
        xpNeeded: getXpNeeded(newLevel),
        totalXp,
        leveledUp,
        totalReward,
        amount
    };
}

// Lấy bảng xếp hạng level
function getTopLevels(limit = 10) {
    const levels = readLevels();
    return Object.entries(levels)
        .map(([userId, data]) => ({
            userId,
            level: data.level,
            xp: data.xp,
            totalXp: data.totalXp
        }))
        .sort((a, b) => {
            if (b.level !== a.level) return b.level - a.level;
            return b.xp - a.xp;
        })
        .slice(0, limit);
}

// Format progress bar
function getProgressBar(current, needed, length = 10) {
    const percent = Math.min(current / needed, 1);
    const filled = Math.floor(percent * length);
    const empty = length - filled;
    return '█'.repeat(filled) + '░'.repeat(empty);
}

module.exports = {
    XP_CONFIG,
    getUserLevel,
    getXpNeeded,
    getLevelReward,
    addXp,
    getTopLevels,
    getProgressBar
};