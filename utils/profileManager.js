// utils/profileManager.js - MongoDB version
const { Profile } = require('../database/mongodb');

const WALLPAPERS = [
    { id: 'default',   name: '🌌 Vũ Trụ',       price: 0,     emoji: '🌌' },
    { id: 'casino',    name: '🎰 Casino',          price: 5000,  emoji: '🎰' },
    { id: 'nature',    name: '🌿 Thiên Nhiên',    price: 3000,  emoji: '🌿' },
    { id: 'cyberpunk', name: '🌃 Cyberpunk',       price: 8000,  emoji: '🌃' },
    { id: 'ocean',     name: '🌊 Đại Dương',      price: 4000,  emoji: '🌊' },
    { id: 'dragon',    name: '🐉 Rồng Thần',      price: 15000, emoji: '🐉' },
    { id: 'galaxy',    name: '🪐 Dải Ngân Hà',   price: 10000, emoji: '🪐' },
    { id: 'farm',      name: '🌾 Trang Trại',     price: 6000,  emoji: '🌾' },
];

const TITLES = [
    'Tân Thủ', 'Tay Chơi', 'Cao Thủ',
    'Đại Gia', 'Huyền Thoại', 'Bá Chủ Casino'
];

const BADGES = {
    dragon_summoner: { name: '🐉 Triệu Hồi Rồng', description: 'Đã triệu hồi Rồng Thần' },
    rich:            { name: '💰 Đại Gia',          description: 'Có hơn 100,000 xu' },
    farmer:          { name: '🌾 Nông Gia',         description: 'Thu hoạch 100 lần' },
    gambler:         { name: '🎰 Cờ Bạc Thủ',      description: 'Chơi 500 ván casino' },
};

async function getProfile(userId) {
    let profile = await Profile.findOne({ userId });
    if (!profile) {
        profile = await Profile.create({ userId });
    }
    return profile.toObject();
}

async function updateProfile(userId, data) {
    await Profile.findOneAndUpdate(
        { userId },
        { $set: data },
        { upsert: true, new: true }
    );
}

async function buyWallpaper(userId, wallpaperId) {
    const wallpaper = WALLPAPERS.find(w => w.id === wallpaperId);
    if (!wallpaper) return { success: false, message: 'Wallpaper không tồn tại!' };

    const profile = await getProfile(userId);
    if ((profile.ownedWallpapers || []).includes(wallpaperId)) {
        return { success: false, message: 'Bạn đã sở hữu wallpaper này rồi!', alreadyOwned: true };
    }

    const owned = [...(profile.ownedWallpapers || []), wallpaperId];
    await Profile.findOneAndUpdate({ userId }, { $set: { ownedWallpapers: owned } }, { upsert: true });
    return { success: true, wallpaper };
}

async function setWallpaper(userId, wallpaperId) {
    const profile = await getProfile(userId);
    if (!(profile.ownedWallpapers || []).includes(wallpaperId)) {
        return { success: false, message: 'Bạn chưa sở hữu wallpaper này!' };
    }
    await Profile.findOneAndUpdate({ userId }, { $set: { wallpaper: wallpaperId } }, { upsert: true });
    return { success: true };
}

async function addBadge(userId, badgeId) {
    const profile = await getProfile(userId);
    if ((profile.badges || []).includes(badgeId)) return false;
    const badges = [...(profile.badges || []), badgeId];
    await Profile.findOneAndUpdate({ userId }, { $set: { badges } }, { upsert: true });
    return true;
}

module.exports = {
    WALLPAPERS,
    TITLES,
    BADGES,
    getProfile,
    updateProfile,
    buyWallpaper,
    setWallpaper,
    addBadge,
};
