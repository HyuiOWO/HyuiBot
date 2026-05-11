// utils/dragonBallManager.js - MongoDB version
const { User } = require('../database/mongodb');

// 👉 EMOJI NGỌC RỒNG CHUẨN (7 sao)
const DRAGON_BALL_EMOJIS = {
    1: '<:1sao:1496106091115843584>',
    2: '<:2sao:1496106174872031302>',
    3: '<:3sao:1496106172795715675>',
    4: '<:4sao:1496106170857816114>',
    5: '<:5sao:1496106168349753586>',
    6: '<:6sao:1496106166370173039>',
    7: '<:7sao:1496106163761053778>'
};

async function getDragonBalls(userId) {
    const user = await User.findOne({ userId });
    return user ? (user.dragonBalls || []) : [];
}

async function addDragonBall(userId, star) {
    const user = await User.findOneAndUpdate(
        { userId },
        {},
        { upsert: true, new: true }
    );
    if (!user.dragonBalls) user.dragonBalls = [];
    if (user.dragonBalls.includes(star)) return false; // đã có viên này

    user.dragonBalls.push(star);
    await User.findOneAndUpdate({ userId }, { $set: { dragonBalls: user.dragonBalls } });
    return true;
}

async function hasAllDragonBalls(userId) {
    const balls = await getDragonBalls(userId);
    for (let i = 1; i <= 7; i++) {
        if (!balls.includes(i)) return false;
    }
    return true;
}

async function summonDragon(userId) {
    const hasAll = await hasAllDragonBalls(userId);
    if (!hasAll) return { success: false, message: 'Chưa đủ 7 viên ngọc!' };

    await User.findOneAndUpdate({ userId }, { $set: { dragonBalls: [] } });
    return { success: true };
}

module.exports = {
    DRAGON_BALL_EMOJIS,
    getDragonBalls,
    addDragonBall,
    hasAllDragonBalls,
    summonDragon,
};