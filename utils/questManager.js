// utils/questManager.js - MongoDB version
const { Quest } = require('../database/mongodb');
const { updateBalance } = require('./economy');

const QUESTS = {
    daily: [
        { id: 'd1', name: '🎰 Chơi Casino',      type: 'play_game',     target: 5,  reward: 500,  description: 'Chơi 5 ván casino' },
        { id: 'd2', name: '🏆 Thắng Casino',      type: 'win_game',      target: 3,  reward: 800,  description: 'Thắng 3 ván casino' },
        { id: 'd3', name: '💰 Kiếm Tiền',         type: 'earn_money',    target: 2000, reward: 600, description: 'Kiếm 2,000 xu' },
        { id: 'd4', name: '🌾 Thu Hoạch Farm',     type: 'harvest',       target: 3,  reward: 400,  description: 'Thu hoạch 3 lần' },
        { id: 'd5', name: '💼 Đi Làm',            type: 'work',          target: 2,  reward: 300,  description: 'Dùng lệnh work 2 lần' },
        { id: 'd6', name: '🎁 Điểm Danh',         type: 'daily_streak',  target: 1,  reward: 200,  description: 'Điểm danh hôm nay' },
        { id: 'd7', name: '🦹 Phạm Tội',          type: 'crime',         target: 1,  reward: 350,  description: 'Dùng lệnh crime 1 lần' },
        { id: 'd8', name: '🐉 Thu Ngọc',          type: 'dragon_ball',   target: 1,  reward: 1000, description: 'Nhận được 1 viên ngọc rồng' },
    ],
    weekly: [
        { id: 'w1', name: '🎰 Chơi Casino Nhiều',  type: 'play_game',   target: 30,   reward: 3000,  description: 'Chơi 30 ván casino trong tuần' },
        { id: 'w2', name: '🏆 Thắng Casino Nhiều', type: 'win_game',    target: 15,   reward: 5000,  description: 'Thắng 15 ván casino trong tuần' },
        { id: 'w3', name: '💰 Kiếm Nhiều Tiền',    type: 'earn_money',  target: 20000,reward: 4000,  description: 'Kiếm 20,000 xu trong tuần' },
        { id: 'w4', name: '🌾 Nông Dân Chăm Chỉ', type: 'harvest',     target: 20,   reward: 3500,  description: 'Thu hoạch 20 lần trong tuần' },
        { id: 'w5', name: '🐉 Thu Ngọc Rồng',      type: 'dragon_ball', target: 3,    reward: 5000,  description: 'Nhận 3 viên ngọc rồng trong tuần' },
    ],
};

function getVNDateStr() {
    const now = new Date();
    const vn  = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
    return `${vn.getFullYear()}-${String(vn.getMonth()+1).padStart(2,'0')}-${String(vn.getDate()).padStart(2,'0')}`;
}

function getWeekStr() {
    const now = new Date();
    const vn  = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
    const day = vn.getDay();
    const monday = new Date(vn);
    monday.setDate(vn.getDate() - (day === 0 ? 6 : day - 1));
    return `${monday.getFullYear()}-W${String(monday.getDate()).padStart(2,'0')}`;
}

async function getOrCreateQuest(userId) {
    let quest = await Quest.findOne({ userId });
    if (!quest) quest = await Quest.create({ userId });
    return quest;
}

async function resetIfNeeded(userId) {
    const quest   = await getOrCreateQuest(userId);
    const today   = getVNDateStr();
    const thisWeek = getWeekStr();
    const updates = {};

    if (quest.lastReset !== today) {
        updates.lastReset = today;
        updates.daily     = new Map(QUESTS.daily.map(q  => [q.id, 0]));
        updates['completed.daily'] = [];
        updates['claimed.daily']   = [];
    }

    if (quest.weeklyReset !== thisWeek) {
        updates.weeklyReset = thisWeek;
        updates.weekly      = new Map(QUESTS.weekly.map(q => [q.id, 0]));
        updates['completed.weekly'] = [];
        updates['claimed.weekly']   = [];
    }

    if (Object.keys(updates).length > 0) {
        await Quest.findOneAndUpdate({ userId }, { $set: updates }, { upsert: true });
    }
}

async function updateProgress(userId, type, amount = 1) {
    await resetIfNeeded(userId);
    const quest = await Quest.findOne({ userId });
    if (!quest) return;

    const toUpdate = {};

    for (const q of QUESTS.daily) {
        if (q.type !== type) continue;
        const current = quest.daily?.get(q.id) || 0;
        const newVal  = Math.min(current + amount, q.target);
        toUpdate[`daily.${q.id}`] = newVal;
        if (newVal >= q.target && !quest.completed.daily.includes(q.id)) {
            toUpdate[`completed.daily`] = [...(quest.completed.daily || []), q.id];
        }
    }

    for (const q of QUESTS.weekly) {
        if (q.type !== type) continue;
        const current = quest.weekly?.get(q.id) || 0;
        const newVal  = Math.min(current + amount, q.target);
        toUpdate[`weekly.${q.id}`] = newVal;
        if (newVal >= q.target && !quest.completed.weekly.includes(q.id)) {
            toUpdate[`completed.weekly`] = [...(quest.completed.weekly || []), q.id];
        }
    }

    if (Object.keys(toUpdate).length > 0) {
        await Quest.findOneAndUpdate({ userId }, { $set: toUpdate });
    }
}

async function getFormattedQuests(userId) {
    await resetIfNeeded(userId);
    const quest = await Quest.findOne({ userId });

    const daily = QUESTS.daily.map(q => {
        const progress = quest?.daily?.get(q.id) || 0;
        const done     = quest?.completed?.daily?.includes(q.id) || false;
        const claimed  = quest?.claimed?.daily?.includes(q.id)   || false;
        return { ...q, progress, done, claimed };
    });

    const weekly = QUESTS.weekly.map(q => {
        const progress = quest?.weekly?.get(q.id) || 0;
        const done     = quest?.completed?.weekly?.includes(q.id) || false;
        const claimed  = quest?.claimed?.weekly?.includes(q.id)   || false;
        return { ...q, progress, done, claimed };
    });

    return { daily, weekly };
}

async function claimQuest(userId, questId) {
    await resetIfNeeded(userId);
    const quest = await Quest.findOne({ userId });
    if (!quest) return { success: false, message: 'Không tìm thấy quest!' };

    let questData = QUESTS.daily.find(q => q.id === questId);
    let category  = 'daily';
    if (!questData) {
        questData = QUESTS.weekly.find(q => q.id === questId);
        category  = 'weekly';
    }
    if (!questData) return { success: false, message: 'Quest không tồn tại!' };

    const completed = quest.completed?.[category]?.includes(questId);
    const claimed   = quest.claimed?.[category]?.includes(questId);

    if (!completed) return { success: false, message: 'Nhiệm vụ chưa hoàn thành!' };
    if (claimed)    return { success: false, message: 'Đã nhận thưởng rồi!' };

    const claimedList = [...(quest.claimed?.[category] || []), questId];
    await Quest.findOneAndUpdate(
        { userId },
        { $set: { [`claimed.${category}`]: claimedList } }
    );
    await updateBalance(userId, questData.reward);

    return { success: true, reward: questData.reward, questName: questData.name };
}

module.exports = {
    QUESTS,
    updateProgress,
    getFormattedQuests,
    claimQuest,
};
