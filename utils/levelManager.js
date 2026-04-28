// utils/levelManager.js - MongoDB version
const { Level } = require('../database/mongodb');
const { updateBalance } = require('./economy');

const XP_CONFIG = {
    CHAT_XP:    1,
    COMMAND_XP: 2,
    BASE_XP:    30,
    XP_PER_LEVEL: 10,
    BASE_REWARD:  1000,
    REWARD_PER_LEVEL: 500,
};

function getXpNeeded(level) {
    return XP_CONFIG.BASE_XP + (level - 1) * XP_CONFIG.XP_PER_LEVEL;
}

function getProgressBar(xp, xpNeeded) {
    const percent = Math.min(xp / xpNeeded, 1);
    const filled  = Math.floor(percent * 10);
    return '🟩'.repeat(filled) + '⬛'.repeat(10 - filled);
}

async function getUserLevel(userId) {
    let lvl = await Level.findOne({ userId });
    if (!lvl) lvl = await Level.create({ userId });
    return lvl.toObject();
}

async function addXp(userId, amount, client) {
    let lvl = await Level.findOneAndUpdate(
        { userId },
        { $inc: { xp: amount, totalXp: amount } },
        { upsert: true, new: true }
    );

    let leveledUp    = false;
    let totalReward  = 0;
    const levelMessages = [];

    while (true) {
        const needed = getXpNeeded(lvl.level);
        if (lvl.xp < needed) break;

        lvl.xp    -= needed;
        lvl.level += 1;
        leveledUp  = true;

        const reward = XP_CONFIG.BASE_REWARD + (lvl.level - 2) * XP_CONFIG.REWARD_PER_LEVEL;
        totalReward += reward;
        await updateBalance(userId, reward);
        levelMessages.push({ level: lvl.level, reward });
    }

    await Level.findOneAndUpdate(
        { userId },
        { $set: { level: lvl.level, xp: lvl.xp, lastChat: new Date().toISOString() } },
        { upsert: true }
    );

    return { leveledUp, newLevel: lvl.level, totalReward, levelMessages };
}

async function getTopLevels(limit = 10) {
    const levels = await Level.find({}).sort({ totalXp: -1 }).limit(limit);
    return levels.map(l => l.toObject());
}

module.exports = {
    XP_CONFIG,
    getXpNeeded,
    getProgressBar,
    getUserLevel,
    addXp,
    getTopLevels,
};
