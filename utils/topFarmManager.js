const fs = require('fs');
const path = require('path');

const topFarmPath = path.join(__dirname, '..', 'database', 'topfarm.json');

// Đọc database
function readTopFarm() {
    try {
        return JSON.parse(fs.readFileSync(topFarmPath, 'utf8') || '[]');
    } catch {
        return [];
    }
}

// Ghi database
function writeTopFarm(data) {
    fs.writeFileSync(topFarmPath, JSON.stringify(data, null, 2));
}

// Thêm nông sản vào bảng xếp hạng
function addTopFarm(userId, username, cropName, value, kg, mutations, weatherMultiplier) {
    const topFarm = readTopFarm();
    
    // Format đột biến
    const mutationNames = mutations.map(m => {
        if (m === 'silver') return '✨';
        if (m === 'gold') return '👑';
        if (m === 'rainbow') return '🌈';
        return '';
    }).join('');
    
    // Format thời tiết
    const weatherText = weatherMultiplier > 1 ? `🌤️x${weatherMultiplier}` : '';
    
    const entry = {
        id: `${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        userId,
        username,
        cropName,
        value,
        kg,
        mutations: mutationNames,
        weatherMultiplier,
        weatherText,
        timestamp: new Date().toISOString()
    };
    
    topFarm.push(entry);
    
    // Sắp xếp theo giá trị giảm dần
    topFarm.sort((a, b) => b.value - a.value);
    
    // Giữ lại top 100
    const trimmed = topFarm.slice(0, 100);
    
    writeTopFarm(trimmed);
    
    return entry;
}

// Lấy top nông sản
function getTopFarm(limit = 10) {
    const topFarm = readTopFarm();
    return topFarm.slice(0, limit);
}

// Lấy top nông sản của user
function getUserTopFarm(userId, limit = 5) {
    const topFarm = readTopFarm();
    return topFarm.filter(e => e.userId === userId).slice(0, limit);
}

// Xóa dữ liệu cũ hơn 30 ngày
function cleanOldTopFarm() {
    const topFarm = readTopFarm();
    const now = Date.now();
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    
    const filtered = topFarm.filter(e => {
        const entryTime = new Date(e.timestamp).getTime();
        return now - entryTime < thirtyDays;
    });
    
    writeTopFarm(filtered);
}

module.exports = {
    addTopFarm,
    getTopFarm,
    getUserTopFarm,
    cleanOldTopFarm
};