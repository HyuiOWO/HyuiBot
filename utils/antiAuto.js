// ============================================
// HỆ THỐNG CHỐNG AUTO-CLICK + CAPTCHA
// ============================================

const users = new Map();

const CONFIG = {
    MAX_CMD_PER_MINUTE: 5,        // Tối đa 8 lần dùng lệnh/phút
    TIME_WINDOW: 60000,           // Cửa sổ 60 giây
    DELAY_TOLERANCE: 1000,         // Sai số delay đều nhau (ms)
    MIN_DELAY_BETWEEN_CMDS: 2000, // Khoảng cách tối thiểu giữa 2 lần dùng lệnh (2 giây)
    LOCK_DURATION: 60000,         // Khóa 60 giây
    MAX_WARNINGS: 3               // Số lần cảnh cáo trước khi khóa
};

// Lưu mã captcha đang active
const captchaCodes = new Map(); // userId -> { code, expires }

// ============================================
// CAPTCHA
// ============================================

function generateCaptcha() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Bỏ ký tự dễ nhầm (I, O, 0, 1)
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

function createCaptcha(userId) {
    const code = generateCaptcha();
    captchaCodes.set(userId, {
        code,
        expires: Date.now() + 5 * 60 * 1000
    });
    return code;
}

function verifyCaptcha(userId, inputCode) {
    const data = captchaCodes.get(userId);
    if (!data) return { success: false, message: '❌ Bạn chưa được yêu cầu xác minh! Hãy dùng lệnh bình thường.' };
    
    if (Date.now() > data.expires) {
        captchaCodes.delete(userId);
        return { success: false, message: '⏰ Mã xác minh đã hết hạn! Hãy dùng lệnh tiếp để nhận mã mới.' };
    }
    
    if (inputCode.toUpperCase() !== data.code) {
        return { success: false, message: '❌ Mã xác minh không đúng! Vui lòng thử lại.' };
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
        userData.captchaCode = null;
    }
    
    return { success: true, message: '✅ **Xác minh thành công!** Bạn đã được mở khóa và có thể tiếp tục chơi.' };
}

// ============================================
// QUẢN LÝ USER
// ============================================

function getUser(userId) {
    const now = Date.now();
    let data = users.get(userId);
    
    if (!data) {
        data = {
            timestamps: [],      // Mảng timestamp các lần dùng lệnh
            delays: [],          // Mảng delay giữa các lần
            locked: false,
            lockUntil: null,
            lockReason: '',
            warningCount: 0,
            verified: false,
            captchaCode: null
        };
        users.set(userId, data);
    }
    
    // Kiểm tra hết hạn khóa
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

// ============================================
// GHI NHẬN LỆNH
// ============================================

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
    
    // 👉 Đang bị khóa
    if (data.locked) {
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
    
    // 👉 Ghi nhận timestamp
    data.timestamps.push(now);
    
    // Tính delay từ lần trước
    if (data.timestamps.length >= 2) {
        const last = data.timestamps[data.timestamps.length - 1];
        const prev = data.timestamps[data.timestamps.length - 2];
        data.delays.push(last - prev);
    }
    
    // Xóa dữ liệu cũ ngoài TIME_WINDOW
    const cutoff = now - CONFIG.TIME_WINDOW;
    data.timestamps = data.timestamps.filter(t => t > cutoff);
    
    // Cập nhật lại delays sau khi xóa
    data.delays = [];
    for (let i = 1; i < data.timestamps.length; i++) {
        data.delays.push(data.timestamps[i] - data.timestamps[i-1]);
    }
    
    // 👉 KIỂM TRA 1: Dùng lệnh quá nhanh (< MIN_DELAY_BETWEEN_CMDS)
    if (data.delays.length >= 1) {
        const lastDelay = data.delays[data.delays.length - 1];
        if (lastDelay < CONFIG.MIN_DELAY_BETWEEN_CMDS) {
            data.warningCount++;
            if (data.warningCount >= CONFIG.MAX_WARNINGS) {
                const code = createCaptcha(userId);
                data.locked = true;
                data.lockUntil = now + CONFIG.LOCK_DURATION;
                data.lockReason = `Dùng lệnh quá nhanh (${lastDelay}ms) - ${data.warningCount} lần cảnh cáo`;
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
                message: `⚠️ **Cảnh cáo ${data.warningCount}/${CONFIG.MAX_WARNINGS}!** Bạn đang dùng lệnh quá nhanh (${lastDelay}ms). Vui lòng chậm lại!` 
            };
        }
    }
    
    // 👉 KIỂM TRA 2: Quá nhiều lệnh trong TIME_WINDOW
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
    
    // 👉 KIỂM TRA 3: Delay đều nhau (nghi vấn bot/macro)
    if (data.delays.length >= 5) {
        const last5Delays = data.delays.slice(-5);
        const avg = last5Delays.reduce((a, b) => a + b, 0) / last5Delays.length;
        const allSimilar = last5Delays.every(d => Math.abs(d - avg) < CONFIG.DELAY_TOLERANCE);
        
        if (allSimilar && avg > CONFIG.MIN_DELAY_BETWEEN_CMDS) {
            // Chỉ phát hiện nếu delay đều nhưng > MIN_DELAY (bot tinh vi)
            const code = createCaptcha(userId);
            data.locked = true;
            data.lockUntil = now + CONFIG.LOCK_DURATION * 2; // Khóa 2 phút
            data.lockReason = `Delay đều nhau (${Math.round(avg)}ms ±${CONFIG.DELAY_TOLERANCE}ms) - Nghi vấn bot`;
            data.captchaCode = code;
            return { 
                locked: true, 
                reason: data.lockReason, 
                remainingText: formatTime(CONFIG.LOCK_DURATION * 2),
                captchaCode: code
            };
        }
    }
    
    // Reset warning count nếu dùng bình thường
    if (data.delays.length >= 1 && data.delays[data.delays.length - 1] >= CONFIG.MIN_DELAY_BETWEEN_CMDS) {
        data.warningCount = Math.max(0, data.warningCount - 1);
    }
    
    return { locked: false };
}

// ============================================
// KIỂM TRA TRẠNG THÁI
// ============================================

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
        maxWarnings: CONFIG.MAX_WARNINGS,
        delays: data.delays.slice(-5),
        timeWindow: CONFIG.TIME_WINDOW
    };
}

// ============================================
// FORMAT THỜI GIAN
// ============================================

function formatTime(ms) {
    if (ms <= 0) return '0s';
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
}

// ============================================
// XÓA DỮ LIỆU USER (dùng cho admin)
// ============================================

function resetUser(userId) {
    users.delete(userId);
    captchaCodes.delete(userId);
    return { success: true, message: '✅ Đã reset trạng thái người dùng!' };
}

// ============================================
// EXPORT
// ============================================

module.exports = {
    recordCommand,
    checkStatus,
    verifyCaptcha,
    resetUser,
    CONFIG
};