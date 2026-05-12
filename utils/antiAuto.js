// ============================================
// HỆ THỐNG CHỐNG AUTO-CLICK + CAPTCHA
// ============================================

const users = new Map();

const CONFIG = {
    MAX_CMD_PER_MINUTE: 8,
    TIME_WINDOW: 60000,
    DELAY_TOLERANCE: 500,
    MIN_DELAY_BETWEEN_CMDS: 2000,
    LOCK_DURATION: 60000,
};

// Lưu mã captcha đang active
const captchaCodes = new Map(); // userId -> { code, expires }

// Tạo mã captcha ngẫu nhiên 6 ký tự
function generateCaptcha() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Bỏ ký tự dễ nhầm (I, O, 0, 1)
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

// Tạo captcha mới cho user
function createCaptcha(userId) {
    const code = generateCaptcha();
    captchaCodes.set(userId, {
        code,
        expires: Date.now() + 5 * 60 * 1000 // 5 phút
    });
    return code;
}

// Xác minh captcha
function verifyCaptcha(userId, inputCode) {
    const data = captchaCodes.get(userId);
    if (!data) return { success: false, message: '❌ Bạn chưa được yêu cầu xác minh! Hãy dùng lệnh bình thường.' };
    
    if (Date.now() > data.expires) {
        captchaCodes.delete(userId);
        return { success: false, message: '⏰ Mã xác minh đã hết hạn! Hãy dùng lệnh tiếp để nhận mã mới.' };
    }
    
    if (inputCode.toUpperCase() !== data.code) {
        return { success: false, message: `❌ Mã xác minh không đúng! Vui lòng thử lại.` };
    }
    
    // Xác minh thành công -> mở khóa
    captchaCodes.delete(userId);
    const userData = users.get(userId);
    if (userData) {
        userData.locked = false;
        userData.lockUntil = null;
        userData.lockReason = '';
        userData.warningCount = 0;
        userData.timestamps = [];
        userData.delays = [];
        userData.verified = true;
    }
    
    return { success: true, message: '✅ **Xác minh thành công!** Bạn đã được mở khóa và có thể tiếp tục chơi.' };
}

function getUser(userId) {
    const now = Date.now();
    let data = users.get(userId);
    
    if (!data) {
        data = {
            timestamps: [],
            delays: [],
            locked: false,
            lockUntil: null,
            lockReason: '',
            warningCount: 0,
            verified: false,
            captchaCode: null
        };
        users.set(userId, data);
    }
    
    if (data.locked && data.lockUntil && now > data.lockUntil) {
        data.locked = false;
        data.lockUntil = null;
        data.lockReason = '';
        data.timestamps = [];
        data.delays = [];
        data.warningCount = 0;
        data.captchaCode = null;
    }
    
    return data;
}

function recordCommand(userId) {
    const now = Date.now();
    const data = getUser(userId);
    
    // 👉 Nếu đã xác minh thành công trước đó, reset và cho qua
    if (data.verified) {
        data.verified = false;
        data.timestamps = [now];
        data.delays = [];
        data.warningCount = 0;
        data.locked = false;
        data.lockUntil = null;
        data.captchaCode = null;
        return { locked: false };
    }
    
    if (data.locked) {
        // 👉 Nếu chưa có captcha, tạo mới
        if (!data.captchaCode) {
            const code = createCaptcha(userId);
            data.captchaCode = code;
        }
        
        const remaining = Math.max(0, data.lockUntil - now);
        return { 
            locked: true, 
            reason: data.lockReason,
            remainingMs: remaining,
            remainingText: formatTime(remaining),
            captchaCode: data.captchaCode
        };
    }
    
    data.timestamps.push(now);
    
    if (data.timestamps.length >= 2) {
        const last = data.timestamps[data.timestamps.length - 1];
        const prev = data.timestamps[data.timestamps.length - 2];
        data.delays.push(last - prev);
    }
    
    const cutoff = now - CONFIG.TIME_WINDOW;
    data.timestamps = data.timestamps.filter(t => t > cutoff);
    
    data.delays = [];
    for (let i = 1; i < data.timestamps.length; i++) {
        data.delays.push(data.timestamps[i] - data.timestamps[i-1]);
    }
    
    // Kiểm tra dùng lệnh quá nhanh
    if (data.delays.length >= 1) {
        const lastDelay = data.delays[data.delays.length - 1];
        if (lastDelay < CONFIG.MIN_DELAY_BETWEEN_CMDS) {
            data.warningCount++;
            if (data.warningCount >= 3) {
                const code = createCaptcha(userId);
                data.locked = true;
                data.lockUntil = now + CONFIG.LOCK_DURATION;
                data.lockReason = `Dùng lệnh quá nhanh (${lastDelay}ms)`;
                data.captchaCode = code;
                return { 
                    locked: true, 
                    reason: data.lockReason, 
                    remainingText: formatTime(CONFIG.LOCK_DURATION),
                    captchaCode: code
                };
            }
            return { 
                locked: false, 
                warning: true, 
                message: `⚠️ **Cảnh cáo ${data.warningCount}/3!** Bạn đang dùng lệnh quá nhanh. Vui lòng chậm lại!` 
            };
        }
    }
    
    // Kiểm tra quá nhiều lệnh
    if (data.timestamps.length > CONFIG.MAX_CMD_PER_MINUTE) {
        const code = createCaptcha(userId);
        data.locked = true;
        data.lockUntil = now + CONFIG.LOCK_DURATION;
        data.lockReason = `Dùng lệnh quá nhiều (${data.timestamps.length} lần/${CONFIG.TIME_WINDOW/1000}s)`;
        data.captchaCode = code;
        return { 
            locked: true, 
            reason: data.lockReason, 
            remainingText: formatTime(CONFIG.LOCK_DURATION),
            captchaCode: code
        };
    }
    
    // Reset warning count nếu dùng bình thường
    if (data.delays.length >= 1 && data.delays[data.delays.length - 1] >= CONFIG.MIN_DELAY_BETWEEN_CMDS) {
        data.warningCount = Math.max(0, data.warningCount - 1);
    }
    
    return { locked: false };
}

function checkStatus(userId) {
    const data = getUser(userId);
    
    if (data.locked) {
        const remaining = data.lockUntil ? Math.max(0, data.lockUntil - Date.now()) : 0;
        return {
            locked: true,
            reason: data.lockReason,
            remainingMs: remaining,
            remainingText: formatTime(remaining),
            captchaCode: data.captchaCode
        };
    }
    
    return {
        locked: false,
        commandCount: data.timestamps.length,
        maxCommands: CONFIG.MAX_CMD_PER_MINUTE,
        warningCount: data.warningCount,
        delays: data.delays.slice(-5)
    };
}

function formatTime(ms) {
    if (ms <= 0) return '0s';
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
}

module.exports = {
    recordCommand,
    checkStatus,
    verifyCaptcha,
    CONFIG
};