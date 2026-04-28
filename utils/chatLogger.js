// utils/chatLogger.js - MongoDB version
const { ChatLog } = require('../database/mongodb');

function getTodayKey() {
    const now = new Date();
    const vn  = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
    return `${vn.getFullYear()}-${String(vn.getMonth()+1).padStart(2,'0')}-${String(vn.getDate()).padStart(2,'0')}`;
}

async function logChat(userId, username, channelId, channelName, guildId, guildName) {
    const date = getTodayKey();
    const key  = `users.${userId}`;

    await ChatLog.findOneAndUpdate(
        { date },
        {
            $inc:  { [`users.${userId}.count`]: 1 },
            $set:  {
                [`users.${userId}.username`]:   username,
                [`users.${userId}.lastActive`]: new Date().toISOString(),
            },
            $setOnInsert: { date },
        },
        { upsert: true }
    );
}

async function getTodayLogs() {
    const date = getTodayKey();
    const log  = await ChatLog.findOne({ date });
    if (!log) return {};
    const result = {};
    if (log.users) {
        for (const [k, v] of log.users.entries()) result[k] = v;
    }
    return result;
}

async function getTopChatters(limit = 15) {
    const date = getTodayKey();
    const log  = await ChatLog.findOne({ date });
    if (!log || !log.users) return [];

    const list = [];
    for (const [userId, data] of log.users.entries()) {
        list.push({ userId, ...data });
    }
    return list.sort((a, b) => b.count - a.count).slice(0, limit);
}

async function resetTodayLogs() {
    const date = getTodayKey();
    await ChatLog.findOneAndUpdate({ date }, { $set: { users: new Map() } }, { upsert: true });
}

module.exports = {
    logChat,
    getTodayLogs,
    getTopChatters,
    resetTodayLogs,
};
