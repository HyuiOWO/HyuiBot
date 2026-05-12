// utils/topFarmManager.js - MongoDB version
const { TopFarm } = require('../database/mongodb');

async function addTopFarm(userId, username, seedId, value, kg, mutations, weatherMultiplier) {
    try {
        const mutationEmojis = {
            silver: '✨', gold: '👑', rainbow: '🌈',
            frozen: '❄️', moonlight: '🌙', rainy: '💧'
        };
        const mutationsText = (mutations || []).map(m => mutationEmojis[m] || m).join('');
        const weatherText = weatherMultiplier > 1 ? `🌤️x${weatherMultiplier}` : '';

        const cropName = `${mutationsText} ${seedId}`.trim();

        await TopFarm.create({
            userId, username,
            cropName, seedId,
            value, kg,
            mutations: mutations || [],
            harvestedAt: Date.now(),
        });

        // Xóa các bản ghi cũ hơn 30 ngày
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        await TopFarm.deleteMany({ harvestedAt: { $lt: cutoff } });

    } catch (err) {
        console.error('[TopFarm] Lỗi addTopFarm:', err.message);
    }
}

async function getTopFarm(limit = 15) {
    try {
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        const entries = await TopFarm.find({ harvestedAt: { $gte: cutoff } })
            .sort({ value: -1 })
            .limit(limit);

        return entries.map(e => ({
            userId:    e.userId,
            username:  e.username,
            cropName:  e.cropName,
            seedId:    e.seedId,
            value:     e.value,
            kg:        e.kg,
            mutations: (e.mutations || []).map(m => {
                const emojis = { silver:'✨', gold:'👑', rainbow:'🌈', frozen:'❄️', moonlight:'🌙', rainy:'💧' };
                return emojis[m] || m;
            }).join(''),
            weatherText: '',
            timestamp:  e.harvestedAt,
        }));
    } catch (err) {
        console.error('[TopFarm] Lỗi getTopFarm:', err.message);
        return [];
    }
}

async function getUserTopFarm(userId, limit = 10) {
    try {
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        const entries = await TopFarm.find({ userId, harvestedAt: { $gte: cutoff } })
            .sort({ value: -1 })
            .limit(limit);

        return entries.map(e => ({
            userId:    e.userId,
            username:  e.username,
            cropName:  e.cropName,
            seedId:    e.seedId,
            value:     e.value,
            kg:        e.kg,
            mutations: (e.mutations || []).map(m => {
                const emojis = { silver:'✨', gold:'👑', rainbow:'🌈', frozen:'❄️', moonlight:'🌙', rainy:'💧' };
                return emojis[m] || m;
            }).join(''),
            weatherText: '',
            timestamp:  e.harvestedAt,
        }));
    } catch (err) {
        console.error('[TopFarm] Lỗi getUserTopFarm:', err.message);
        return [];
    }
}

module.exports = { addTopFarm, getTopFarm, getUserTopFarm };
