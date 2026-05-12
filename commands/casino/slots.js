// ============================================
// HỆ THỐNG PHÁT HIỆN HÀNH VI BẤT THƯỜNG
// ============================================

// Lưu trữ lịch sử click của người dùng
const clickHistory = new Map(); // userId -> [{timestamp}, {timestamp}, ...]
const suspiciousUsers = new Map(); // userId -> {score, lockedUntil, verified}

// Cấu hình phát hiện bất thường
const DETECTION_CONFIG = {
    // Số lần click liên tục tối đa trong khoảng thời gian
    maxClicksPerMinute: 10,        // Tối đa 10 lần/phút
    
    // Khoảng cách đều nhau (bot macro)
    evenIntervalThreshold: 1000,    // Nếu 3 lần click có khoảng cách đều nhau ±1000ms
    
    // Điểm nghi ngờ
    rapidClickScore: 2,            // Mỗi lần click nhanh +2 điểm
    evenIntervalScore: 5,          // Phát hiện interval đều +5 điểm
    nightTimeScore: 3,             // Chơi vào ban đêm (0h-5h) +3 điểm
    
    // Ngưỡng khóa
    lockThreshold: 10,             // Điểm ≥ 10 sẽ bị khóa
    
    // Thời gian reset
    scoreResetTime: 30 * 60 * 1000, // Reset điểm sau 30 phút không click
    lockDuration: 10 * 60 * 1000,   // Khóa 10 phút
};

// Lấy giờ Việt Nam
function getVietnamHour() {
    const now = new Date();
    const vnTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
    return vnTime.getHours();
}

// Kiểm tra hành vi bất thường
function analyzeBehavior(userId) {
    const now = Date.now();
    let data = suspiciousUsers.get(userId);
    
    if (!data) {
        data = { score: 0, lockedUntil: null, verified: false, lastClick: null, clickIntervals: [] };
        suspiciousUsers.set(userId, data);
    }
    
    // Reset nếu hết thời gian khóa
    if (data.lockedUntil && now > data.lockedUntil) {
        data.lockedUntil = null;
        data.score = 0;
        data.verified = false;
    }
    
    // Reset điểm nếu quá 30 phút không click
    if (data.lastClick && (now - data.lastClick) > DETECTION_CONFIG.scoreResetTime) {
        data.score = Math.max(0, data.score - 5);
    }
    
    return data;
}

// Ghi nhận click và phân tích
function recordClick(userId) {
    const now = Date.now();
    let history = clickHistory.get(userId);
    if (!history) {
        history = [];
        clickHistory.set(userId, history);
    }
    
    // Xóa lịch sử cũ hơn 1 phút
    history = history.filter(t => now - t < 60000);
    history.push(now);
    clickHistory.set(userId, history);
    
    // Phân tích hành vi
    const behavior = analyzeBehavior(userId);
    
    // 1. Kiểm tra click quá nhanh (>10 lần/phút)
    if (history.length > DETECTION_CONFIG.maxClicksPerMinute) {
        behavior.score += DETECTION_CONFIG.rapidClickScore;
    }
    
    // 2. Kiểm tra khoảng cách đều nhau (bot macro)
    if (history.length >= 4) {
        const intervals = [];
        for (let i = 1; i < history.length; i++) {
            intervals.push(history[i] - history[i-1]);
        }
        
        // Kiểm tra 3 interval cuối có đều nhau không
        const last3 = intervals.slice(-3);
        const avg = last3.reduce((a, b) => a + b, 0) / last3.length;
        const isEven = last3.every(i => Math.abs(i - avg) < DETECTION_CONFIG.evenIntervalThreshold);
        
        if (isEven) {
            behavior.score += DETECTION_CONFIG.evenIntervalScore;
        }
        
        behavior.clickIntervals = last3;
    }
    
    // 3. Kiểm tra chơi vào ban đêm (0h-5h)
    const hour = getVietnamHour();
    if (hour >= 0 && hour < 5) {
        behavior.score += DETECTION_CONFIG.nightTimeScore;
    }
    
    // 4. Kiểm tra nếu bị khóa
    if (behavior.score >= DETECTION_CONFIG.lockThreshold && !behavior.lockedUntil) {
        behavior.lockedUntil = now + DETECTION_CONFIG.lockDuration;
        behavior.verified = false;
    }
    
    behavior.lastClick = now;
    suspiciousUsers.set(userId, behavior);
    
    return behavior;
}

// Tạo mã xác minh
function generateVerifyCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Bỏ ký tự dễ nhầm
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

// Xác minh người dùng
function verifyUser(userId, code, inputCode) {
    const behavior = suspiciousUsers.get(userId);
    if (!behavior) return false;
    
    if (inputCode === code) {
        behavior.verified = true;
        behavior.lockedUntil = null;
        behavior.score = 0;
        suspiciousUsers.set(userId, behavior);
        return true;
    }
    return false;
}

// Lấy lý do bị khóa
function getLockReason(userId) {
    const behavior = suspiciousUsers.get(userId);
    if (!behavior) return '';
    
    const reasons = [];
    if (behavior.score >= DETECTION_CONFIG.rapidClickScore * 5) reasons.push('Click quá nhanh');
    if (behavior.clickIntervals && behavior.clickIntervals.length >= 3) {
        const avg = behavior.clickIntervals.reduce((a, b) => a + b, 0) / behavior.clickIntervals.length;
        const isEven = behavior.clickIntervals.every(i => Math.abs(i - avg) < DETECTION_CONFIG.evenIntervalThreshold);
        if (isEven) reasons.push('Khoảng cách click đều nhau (nghi vấn bot)');
    }
    
    const hour = getVietnamHour();
    if (hour >= 0 && hour < 5) reasons.push('Chơi vào khung giờ đáng ngờ (0h-5h)');
    
    return reasons.join(', ');
}