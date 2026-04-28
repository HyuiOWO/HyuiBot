// utils/dragonBallManager.js - MongoDB version
const { User } = require('../database/mongodb');

const DRAGON_BALL_EMOJIS = ['⭐', '🌟', '💫', '✨', '🌠', '⚡', '🔥'];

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
