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

// 👉 HÀM TỰ ĐỘNG TÌM KÊNH GỬI BẢNG XẾP HẠNG
function findLogChannel(guild) {
    if (!guild) return null;

    // 1. Ưu tiên kênh hệ thống
    if (guild.systemChannel) {
        return guild.systemChannel;
    }

    // 2. Tìm kênh có tên liên quan đến log, general, chat, chung
    const keywords = ['log', 'general', 'chat', 'chung', 'bot', 'spam', 'ranking', 'bxh', 'top'];
    const channel = guild.channels.cache.find(c => 
        c.type === 0 && // Text channel
        keywords.some(kw => c.name.toLowerCase().includes(kw)) &&
        c.permissionsFor(guild.members.me).has('SendMessages')
    );
    if (channel) return channel;

    // 3. Lấy kênh text đầu tiên bot có quyền gửi
    return guild.channels.cache
        .filter(c => c.type === 0 && c.permissionsFor(guild.members.me).has('SendMessages'))
        .sort((a, b) => a.position - b.position)
        .first();
}

async function doDailyReset(client) {
    try {
        const topChatters = await getTopChatters(10);
        if (!topChatters.length) return;

        // 👉 Lấy ngày hiện tại
        const now = new Date();
        const vnTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
        const dateStr = `${vnTime.getDate()}/${vnTime.getMonth() + 1}/${vnTime.getFullYear()}`;

        const embed = new EmbedBuilder()
            .setTitle(`🏆 BẢNG XẾP HẠNG CHAT NGÀY ${dateStr}`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/Sv5BmE2LU4QAAAAAC/leaderboard-rank.gif')
            .setTimestamp();

        let description = '';
        let totalMessages = 0;

        for (let i = 0; i < Math.min(topChatters.length, 10); i++) {
            const chatter = topChatters[i];
            const reward = CHAT_REWARDS[i]?.reward || 0;
            const medal = RANK_MEDALS[i] || `${i + 1}.`;
            totalMessages += chatter.count;

            description += `${medal} **${chatter.username}** — ${chatter.count.toLocaleString()} tin nhắn`;
            if (reward > 0) {
                description += ` (+${reward.toLocaleString()} xu)`;
                await updateBalance(chatter.userId, reward);

                // Thông báo DM cho người được thưởng
                try {
                    const user = await client.users.fetch(chatter.userId);
                    await user.send(`🎉 Chúc mừng! Bạn đã đứng **Top ${i + 1}** bảng xếp hạng chat ngày ${dateStr} và nhận được **${reward.toLocaleString()}** xu!`).catch(() => {});
                } catch (e) {}
            }
            description += '\n';
        }

        embed.setDescription(`📊 Tổng tin nhắn: **${totalMessages.toLocaleString()}**\n👥 Người chat: **${topChatters.length}**\n━━━━━━━━━━━━━━━━━━━━\n${description}`);
        embed.setFooter({ text: 'Hyui Casino • Tổng kết lúc 23:00', iconURL: client.user.displayAvatarURL() });

        // 👉 GỬI VÀO TẤT CẢ CÁC SERVER BOT CÓ MẶT
        for (const guild of client.guilds.cache.values()) {
            const logChannel = findLogChannel(guild);
            if (logChannel) {
                await logChannel.send({ embeds: [embed] }).catch(() => {});
                console.log(`[DailyReset] ✅ Đã gửi bảng xếp hạng tại #${logChannel.name} (${guild.name})`);
            }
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