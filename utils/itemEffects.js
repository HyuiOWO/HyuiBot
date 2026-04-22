// utils/itemEffects.js
// ✅ Sửa #18: Module xử lý hiệu ứng thực tế của các item shop

const db = require('../database/db');

// Thời gian hiệu lực (milliseconds)
const EFFECT_DURATION = {
    vip1: 24 * 60 * 60 * 1000,      // 1 ngày
    luckypotion: 60 * 60 * 1000      // 1 giờ
};

// Kiểm tra shield còn không
function hasShield(userId) {
    const inv = db.getInventory(userId);
    return (inv['shield'] || 0) > 0;
}

// Dùng shield (khi bị cướp)
function useShield(userId) {
    const inv = db.getInventory(userId);
    const current = inv['shield'] || 0;
    if (current <= 0) return false;
    db.updateInventory(userId, 'shield', current - 1);
    return true;
}

// Kiểm tra VIP1 còn hiệu lực không
function hasVip(userId) {
    const user = db.getUser(userId);
    if (!user.vip_until) return false;
    return Date.now() < user.vip_until;
}

// Kích hoạt VIP1 (gọi khi dùng lệnh use vip1)
function activateVip(userId) {
    const inv = db.getInventory(userId);
    if ((inv['vip1'] || 0) <= 0) return { success: false, message: 'Bạn không có VIP 1 ngày!' };
    
    const until = Date.now() + EFFECT_DURATION.vip1;
    db.updateUser(userId, { vip_until: until });
    db.updateInventory(userId, 'vip1', (inv['vip1'] || 0) - 1);
    
    return { success: true, until };
}

// Kiểm tra Lucky Potion còn hiệu lực không
function hasLuckyPotion(userId) {
    const user = db.getUser(userId);
    if (!user.lucky_until) return false;
    return Date.now() < user.lucky_until;
}

// Kích hoạt Lucky Potion
function activateLuckyPotion(userId) {
    const inv = db.getInventory(userId);
    if ((inv['luckypotion'] || 0) <= 0) return { success: false, message: 'Bạn không có Bình may mắn!' };
    
    const until = Date.now() + EFFECT_DURATION.luckypotion;
    db.updateUser(userId, { lucky_until: until });
    db.updateInventory(userId, 'luckypotion', (inv['luckypotion'] || 0) - 1);
    
    return { success: true, until };
}

// Lấy hệ số thắng của user (áp dụng VIP + Lucky Potion)
function getWinMultiplier(userId) {
    let multiplier = 1.0;
    if (hasVip(userId)) multiplier += 0.05;       // +5% VIP
    if (hasLuckyPotion(userId)) multiplier += 0.10; // +10% Lucky Potion
    return multiplier;
}

// Áp dụng winMultiplier vào winAmount
function applyWinBonus(userId, winAmount) {
    const multiplier = getWinMultiplier(userId);
    if (multiplier <= 1.0) return winAmount;
    return Math.floor(winAmount * multiplier);
}

// Format thời gian còn lại
function formatTimeLeft(timestamp) {
    const remaining = timestamp - Date.now();
    if (remaining <= 0) return 'Hết hạn';
    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
}

// Lấy thông tin buff hiện tại của user
function getActiveBuffs(userId) {
    const user = db.getUser(userId);
    const buffs = [];
    
    if (hasShield(userId)) {
        const inv = db.getInventory(userId);
        buffs.push(`🛡️ Khiên bảo vệ: **${inv['shield']}** cái`);
    }
    if (hasVip(userId)) {
        buffs.push(`👑 VIP: còn **${formatTimeLeft(user.vip_until)}** (+5% thắng)`);
    }
    if (hasLuckyPotion(userId)) {
        buffs.push(`🍀 Bình may mắn: còn **${formatTimeLeft(user.lucky_until)}** (+10% thắng)`);
    }
    
    return buffs;
}

module.exports = {
    hasShield,
    useShield,
    hasVip,
    activateVip,
    hasLuckyPotion,
    activateLuckyPotion,
    getWinMultiplier,
    applyWinBonus,
    getActiveBuffs,
    formatTimeLeft
};
