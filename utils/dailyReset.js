// utils/dailyReset.js - MongoDB version
const cron = require('node-cron');
const { EmbedBuilder } = require('discord.js');
const { getTopChatters, resetTodayLogs } = require('./chatLogger');
const { updateBalance } = require('./economy');
const config = require('../config.json');

const CHAT_REWARDS = [
    { rank: 1, reward: 5000 },
    { rank: 2, reward: 3000 },
    { rank: 3, reward: 2000 },
    { rank: 4, reward: 1000 },
    { rank: 5, reward: 1000 },
    { rank: 6, reward: 1000 },
    { rank: 7, reward: 1000 },
    { rank: 8, reward: 1000 },
    { rank: 9, reward: 1000 },
    { rank: 10, reward: 1000 },
];

const RANK_MEDALS = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

async function doDailyReset(client) {
    try {
        const topChatters = await getTopChatters(10);
        if (!topChatters.length) return;

        const embed = new EmbedBuilder()
            .setTitle('🏆 KẾT QUẢ BẢNG XẾP HẠNG CHAT HÔM NAY')
            .setColor('#ffd700')
            .setDescription('Chúc mừng những người chat nhiều nhất hôm nay!')
            .setTimestamp();

        let description = '';
        for (let i = 0; i < Math.min(topChatters.length, 10); i++) {
            const chatter = topChatters[i];
            const reward  = CHAT_REWARDS[i]?.reward || 0;
            const medal   = RANK_MEDALS[i] || `${i + 1}.`;

            description += `${medal} **${chatter.username}** — ${chatter.count} tin nhắn`;
            if (reward > 0) {
                description += ` (+${reward.toLocaleString()} xu)`;
                await updateBalance(chatter.userId, reward);
            }
            description += '\n';
        }

        embed.setDescription(description);

        // Gửi vào kênh log
        const logChannelId = config.logChannelId || config.guildId;
        const guild = client.guilds.cache.get(config.guildId);
        if (guild) {
            const channels = guild.channels.cache.filter(c => c.isTextBased());
            const logCh    = channels.find(c => c.name?.includes('log') || c.name?.includes('general')) || channels.first();
            if (logCh) await logCh.send({ embeds: [embed] }).catch(() => {});
        }

        // Reset log hôm nay
        await resetTodayLogs();
        console.log('[DailyReset] ✅ Đã reset và trao thưởng chat');

    } catch (err) {
        console.error('[DailyReset] ❌ Lỗi:', err.message);
    }
}

function initDailyReset(client) {
    // Chạy lúc 23:00 VN mỗi ngày
    cron.schedule('0 23 * * *', () => doDailyReset(client), {
        timezone: 'Asia/Ho_Chi_Minh'
    });
    console.log('[DailyReset] ✅ Scheduler đã khởi động (23:00 VN)');
}

module.exports = { initDailyReset, doDailyReset };
