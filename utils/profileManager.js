const fs = require('fs');
const path = require('path');

const profilePath = path.join(__dirname, '..', 'database', 'profiles.json');

// Danh sách wallpaper
const WALLPAPERS = {
    default: {
        id: 'default',
        name: '🎰 Mặc định',
        price: 0,
        color: '#1a1a2e',
        image: null,
        description: 'Wallpaper mặc định của Hyui Casino'
    },
    casino: {
        id: 'casino',
        name: '🎲 Casino Night',
        price: 5000,
        color: '#2d1b4e',
        image: 'https://media.tenor.com/2l4_h5W0L-kAAAAAC/casino-lights.gif',
        description: 'Ánh đèn casino rực rỡ'
    },
    gold: {
        id: 'gold',
        name: '👑 Vàng Son',
        price: 10000,
        color: '#ffd700',
        image: 'https://media.tenor.com/YQ0cLZVkOcgAAAAAC/gold-shine.gif',
        description: 'Lấp lánh ánh vàng quyền quý'
    },
    ocean: {
        id: 'ocean',
        name: '🌊 Đại Dương',
        price: 8000,
        color: '#0a2a4a',
        image: 'https://media.tenor.com/3nQyU4bLJwEAAAAAC/ocean-waves.gif',
        description: 'Sóng biển dịu dàng'
    },
    fire: {
        id: 'fire',
        name: '🔥 Lửa Đỏ',
        price: 8000,
        color: '#4a0a0a',
        image: 'https://media.tenor.com/Tz2Z9x8JXoIAAAAAC/fire-flames.gif',
        description: 'Ngọn lửa rực cháy'
    },
    galaxy: {
        id: 'galaxy',
        name: '✨ Ngân Hà',
        price: 15000,
        color: '#1a0a2e',
        image: 'https://media.tenor.com/Sv5BmE2LU4QAAAAAC/galaxy-space.gif',
        description: 'Vũ trụ bao la huyền ảo'
    },
    cherry: {
        id: 'cherry',
        name: '🌸 Hoa Anh Đào',
        price: 12000,
        color: '#ffc0cb',
        image: 'https://media.tenor.com/kL0Ncf5Gh2AAAAAC/cherry-blossom.gif',
        description: 'Sắc hồng hoa anh đào'
    },
    neon: {
        id: 'neon',
        name: '💜 Neon City',
        price: 20000,
        color: '#4a0a4a',
        image: 'https://media.tenor.com/PKKCAakcUHkAAAAAC/neon-city.gif',
        description: 'Thành phố ánh đèn neon'
    },
    jackpot: {
        id: 'jackpot',
        name: '🎉 Jackpot',
        price: 50000,
        color: '#ffaa00',
        image: 'https://media.tenor.com/PKKCAakcUHkAAAAAC/jackpot-win.gif',
        description: 'Wallpaper đặc biệt cho đại gia'
    }
};

// Badge (huy hiệu)
const BADGES = {
    vip: { emoji: '👑', name: 'VIP', description: 'Thành viên VIP' },
    og: { emoji: '🌟', name: 'OG', description: 'Người chơi đầu tiên' },
    rich: { emoji: '💰', name: 'Đại Gia', description: 'Sở hữu 1,000,000 xu' },
    gambler: { emoji: '🎰', name: 'Con Bạc', description: 'Chơi 1000 lần' },
    winner: { emoji: '🏆', name: 'Quán Quân', description: 'Vô địch giải đấu' },
    collector: { emoji: '📦', name: 'Nhà Sưu Tầm', description: 'Sở hữu 10+ item' },
    level10: { emoji: '⭐', name: 'Cao Thủ', description: 'Đạt Level 10' },
    level50: { emoji: '💫', name: 'Huyền Thoại', description: 'Đạt Level 50' }
};

// Đọc database profile
function readProfiles() {
    try {
        return JSON.parse(fs.readFileSync(profilePath, 'utf8') || '{}');
    } catch {
        return {};
    }
}

// Ghi database profile
function writeProfiles(data) {
    fs.writeFileSync(profilePath, JSON.stringify(data, null, 2));
}

// Lấy hoặc tạo profile
function getProfile(userId) {
    const profiles = readProfiles();
    if (!profiles[userId]) {
        profiles[userId] = {
            wallpaper: 'default',
            ownedWallpapers: ['default'],
            bio: 'Chưa có giới thiệu',
            title: 'Tân Thủ',
            badges: [],
            stats: {
                joined: new Date().toISOString(),
                lastActive: new Date().toISOString()
            }
        };
        writeProfiles(profiles);
    }
    return profiles[userId];
}

// Cập nhật profile
function updateProfile(userId, updates) {
    const profiles = readProfiles();
    if (!profiles[userId]) {
        profiles[userId] = getProfile(userId);
    }
    Object.assign(profiles[userId], updates);
    writeProfiles(profiles);
    return profiles[userId];
}

// Mua wallpaper
function buyWallpaper(userId, wallpaperId) {
    const wallpaper = WALLPAPERS[wallpaperId];
    if (!wallpaper) return { success: false, message: 'Wallpaper không tồn tại!' };
    
    const profile = getProfile(userId);
    if (profile.ownedWallpapers.includes(wallpaperId)) {
        return { success: false, message: 'Bạn đã sở hữu wallpaper này rồi!' };
    }
    
    return { success: true, wallpaper };
}

// Đổi wallpaper
function setWallpaper(userId, wallpaperId) {
    const profile = getProfile(userId);
    if (!profile.ownedWallpapers.includes(wallpaperId)) {
        return { success: false, message: 'Bạn chưa sở hữu wallpaper này!' };
    }
    
    updateProfile(userId, { wallpaper: wallpaperId });
    return { success: true, wallpaper: WALLPAPERS[wallpaperId] };
}

// Cập nhật badge tự động
function updateBadges(userId, userData, levelData, stats) {
    const profile = getProfile(userId);
    const badges = [...profile.badges];
    
    // Kiểm tra các điều kiện
    if (userData.balance >= 1000000 && !badges.includes('rich')) {
        badges.push('rich');
    }
    if (stats.total_games >= 1000 && !badges.includes('gambler')) {
        badges.push('gambler');
    }
    if (levelData.level >= 10 && !badges.includes('level10')) {
        badges.push('level10');
    }
    if (levelData.level >= 50 && !badges.includes('level50')) {
        badges.push('level50');
    }
    
    updateProfile(userId, { badges });
    return badges;
}

// Format profile thành embed
async function formatProfile(userId, user, client) {
    const db = require('../database/db');
    const levelManager = require('./levelManager');
    
    const profile = getProfile(userId);
    const userData = db.getUser(userId);
    const levelData = levelManager.getUserLevel(userId);
    const xpNeeded = levelManager.getXpNeeded(levelData.level);
    
    const wallpaper = WALLPAPERS[profile.wallpaper] || WALLPAPERS.default;
    
    // Badge string
    const badgeString = profile.badges.map(b => BADGES[b]?.emoji || '❓').join(' ') || 'Chưa có huy hiệu';
    
    // Wallpaper sở hữu
    const ownedCount = profile.ownedWallpapers.length;
    const totalWalls = Object.keys(WALLPAPERS).length;
    
    return {
        wallpaper,
        profile,
        userData,
        levelData,
        xpNeeded,
        badgeString,
        ownedCount,
        totalWalls
    };
}

module.exports = {
    WALLPAPERS,
    BADGES,
    getProfile,
    updateProfile,
    buyWallpaper,
    setWallpaper,
    updateBadges,
    formatProfile
};