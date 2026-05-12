// ============================================
// HỆ THỐNG CHỐNG AUTO-CLICK & BOT
// ============================================

const users = new Map(); // userId -> { clicks, delays, lastReset, locked, lockUntil }

const CONFIG = {
    MAX_CLICKS: 5,              // Số lần click tối đa trong khoảng thời gian
    TIME_WINDOW: 40000,         // Khoảng thời gian kiểm tra (30 giây)
    DELAY_TOLERANCE: 500,       // Sai số cho phép khi so sánh delay (ms)
    LOCK_DURATION: 60000,       // Thời gian khóa (60 giây)
};

// Lấy hoặc tạo dữ liệu user
function getUser(userId) {
    const now = Date.now();
    let data = users.get(userId);
    
    if (!data || (now - data.lastReset) > CONFIG.TIME_WINDOW) {
        data = {
            clicks: [],       // Mảng timestamp các lần click
            delays: [],       // Mảng khoảng cách giữa các lần click
            lastReset: now,
            locked: false,
            lockUntil: null
        };
        users.set(userId, data);
    }
    
    // Kiểm tra hết hạn khóa
    if (data.locked && data.lockUntil && now > data.lockUntil) {
        data.locked = false;
        data.lockUntil = null;
        data.clicks = [];
        data.delays = [];
    }
    
    return data;
}

// Ghi nhận 1 lần click
function recordClick(userId) {
    const now = Date.now();
    const data = getUser(userId);
    
    // Nếu đang bị khóa, không ghi nhận
    if (data.locked) return { locked: true, reason: data.lockReason };
    
    // Thêm timestamp click
    data.clicks.push(now);
    
    // Tính delay giữa các lần click
    if (data.clicks.length >= 2) {
        const lastClick = data.clicks[data.clicks.length - 1];
        const prevClick = data.clicks[data.clicks.length - 2];
        data.delays.push(lastClick - prevClick);
    }
    
    // Xóa dữ liệu cũ ngoài time window
    const cutoff = now - CONFIG.TIME_WINDOW;
    data.clicks = data.clicks.filter(t => t > cutoff);
    data.delays = data.delays.filter((_, i) => data.clicks[i + 1] > cutoff);
    
    // 👉 KIỂM TRA 1: Click quá nhiều trong time window
    if (data.clicks.length > CONFIG.MAX_CLICKS) {
        data.locked = true;
        data.lockUntil = now + CONFIG.LOCK_DURATION;
        data.lockReason = `Click quá nhanh (${data.clicks.length} lần/${CONFIG.TIME_WINDOW/1000}s)`;
        return { locked: true, reason: data.lockReason };
    }
    
    // 👉 KIỂM TRA 2: Delay đều nhau (nghi vấn bot/macro)
    if (data.delays.length >= 4) {
        const last5Delays = data.delays.slice(-5);
        const avg = last5Delays.reduce((a, b) => a + b, 0) / last5Delays.length;
        
        // Kiểm tra tất cả delay có gần bằng nhau không
        const allSimilar = last5Delays.every(d => Math.abs(d - avg) < CONFIG.DELAY_TOLERANCE);
        
        if (allSimilar) {
            data.locked = true;
            data.lockUntil = now + CONFIG.LOCK_DURATION * 2; // Khóa 2 phút
            data.lockReason = `Delay đều nhau (${Math.round(avg)}ms ±${CONFIG.DELAY_TOLERANCE}ms) - Nghi vấn bot`;
            return { locked: true, reason: data.lockReason };
        }
    }
    
    data.lastReset = now;
    users.set(userId, data);
    
    return { locked: false };
}

// Kiểm tra trạng thái user
function checkStatus(userId) {
    const data = getUser(userId);
    
    if (data.locked) {
        const remaining = data.lockUntil ? Math.max(0, data.lockUntil - Date.now()) : 0;
        return {
            locked: true,
            reason: data.lockReason,
            remainingMs: remaining,
            remainingText: formatTime(remaining)
        };
    }
    
    return {
        locked: false,
        clickCount: data.clicks.length,
        maxClicks: CONFIG.MAX_CLICKS,
        delays: data.delays.slice(-5)
    };
}

// Format thời gian
function formatTime(ms) {
    if (ms <= 0) return '0s';
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
}

module.exports = {
    recordClick,
    checkStatus,
    CONFIG
};