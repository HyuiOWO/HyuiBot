const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');
const questManager = require('../../utils/questManager');

const STREAK_MILESTONES = {
    7:  { title: '⭐ 7 NGÀY',              bonus: 1000,  emoji: '🌟', color: '#ffaa00' },
    14: { title: '💫 14 NGÀY',             bonus: 2000,  emoji: '✨', color: '#ff8800' },
    21: { title: '🔥 21 NGÀY',             bonus: 3000,  emoji: '💎', color: '#ff6600' },
    30: { title: '👑 30 NGÀY',             bonus: 5000,  emoji: '🏆', color: '#ffd700' },
    60: { title: '🐉 60 NGÀY',             bonus: 10000, emoji: '🐲', color: '#00ffcc' },
    90: { title: '🎰 HUYỀN THOẠI 90 NGÀY', bonus: 20000, emoji: '🌟', color: '#ff00ff' }
};

module.exports = {
    name: 'daily',
    aliases: ['diemdanh', 'ngay'],
    cooldown: 3,
    description: '🎁 Nhận thưởng hàng ngày (Reset lúc 0h VN)',

    async execute(message, args, client) {
        const userId = message.author.id;
        const user   = await db.getUserAsync(userId);

        // Giờ Việt Nam
        const now    = new Date();
        const vnTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
        const today  = `${vnTime.getFullYear()}-${String(vnTime.getMonth() + 1).padStart(2, '0')}-${String(vnTime.getDate()).padStart(2, '0')}`;

        // ✅ Dùng đúng field MongoDB
        const lastDailyDate = user.last_daily_date || null;
        const streak        = user.daily_streak    || 0;

        // ============================================
        // ĐÃ NHẬN DAILY HÔM NAY → CHẶN SPAM
        // ============================================
        if (lastDailyDate === today) {
            const tomorrow = new Date(vnTime);
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(0, 0, 0, 0);
            const remaining = tomorrow - vnTime;
            const hours     = Math.floor(remaining / 3600000);
            const minutes   = Math.floor((remaining % 3600000) / 60000);

            return message.reply({
                embeds: [new EmbedBuilder()
                    .setAuthor({ name: message.author.username, iconURL: message.author.displayAvatarURL() })
                    .setTitle('⏰ ĐÃ NHẬN DAILY HÔM NAY!')
                    .setDescription(`Bạn đã điểm danh hôm nay rồi!\nHãy quay lại sau **${hours}h ${minutes}m** (0h sáng mai)`)
                    .setColor('#ff6b6b')
                    .setThumbnail('https://media.tenor.com/TGp0kUuKQ1gAAAAAC/daily-cooldown.gif')
                    .addFields(
                        { name: '⏳ Thời gian chờ', value: `${createProgressBar(24 - hours, 24)} **${hours}h ${minutes}m**`, inline: false },
                        { name: '🔥 Streak hiện tại', value: `${getStreakIcons(streak)} **${streak}** ngày`, inline: true },
                        { name: '💳 Số dư', value: `**${(user.balance || 0).toLocaleString()}** xu`, inline: true }
                    )
                    .setFooter({ text: 'Hyui Casino • Điểm danh mỗi ngày để nhận thưởng lớn!', iconURL: client.user.displayAvatarURL() })
                    .setTimestamp()]
            });
        }

        // ============================================
        // TÍNH STREAK
        // ============================================
        const yesterday    = new Date(vnTime);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

        const newStreak = lastDailyDate === yesterdayStr ? streak + 1 : 1;

        // ============================================
        // TÍNH THƯỞNG
        // ============================================
        const baseAmount  = 500;
        const streakBonus = Math.min((newStreak - 1) * 100, 1500);
        const randomBonus = Math.floor(Math.random() * 500);
        let totalAmount   = baseAmount + streakBonus + randomBonus;

        const milestone = STREAK_MILESTONES[newStreak];
        if (milestone) totalAmount += milestone.bonus;

        const newBalance = (user.balance || 1000) + totalAmount;

        // ============================================
        // ✅ LƯU ĐÚNG FIELD VÀO MONGODB
        // ============================================
        await db.updateUser(userId, {
            balance:         newBalance,
            last_daily_date: today,
            daily_streak:    newStreak
        });
        await questManager.updateProgress(userId, 'daily_streak', 1);

        // ============================================
        // TẠO EMBED
        // ============================================
        const nextMilestone = getNextMilestone(newStreak);

        const embed = new EmbedBuilder()
            .setAuthor({ name: message.author.username, iconURL: message.author.displayAvatarURL() })
            .setTitle('🎁 ĐIỂM DANH HÀNG NGÀY')
            .setDescription(`✅ **${message.author.username}** đã điểm danh thành công!`)
            .setColor(milestone ? milestone.color : '#ffd700')
            .setThumbnail('https://media.tenor.com/TGp0kUuKQ1gAAAAAC/daily-reward.gif')
            .addFields(
                {
                    name: '🎁 Chi tiết thưởng',
                    value: [
                        `📌 Cơ bản: **+${baseAmount.toLocaleString()}** xu`,
                        `🔥 Streak bonus: **+${streakBonus.toLocaleString()}** xu`,
                        `🎲 Ngẫu nhiên: **+${randomBonus.toLocaleString()}** xu`,
                        milestone ? `${milestone.emoji} Milestone: **+${milestone.bonus.toLocaleString()}** xu` : '',
                        `━━━━━━━━━━━━━━━━━━`,
                        `💰 **Tổng nhận: +${totalAmount.toLocaleString()} xu**`
                    ].filter(Boolean).join('\n'),
                    inline: false
                },
                { name: '🔥 Streak', value: `${getStreakIcons(newStreak)} **${newStreak}** ngày\n${createStreakBar(newStreak)}`, inline: true },
                { name: '💳 Số dư mới', value: `**${newBalance.toLocaleString()}** xu`, inline: true }
            )
            .setFooter({ text: 'Hyui Casino • Reset lúc 0h sáng mai (Giờ VN)', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();

        // Milestone đặc biệt
        if (milestone) {
            embed.addFields({
                name: `${milestone.emoji} MILESTONE: ${milestone.title}!`,
                value: `🎉 Chúc mừng! Bạn đã điểm danh **${newStreak} ngày liên tiếp**!\nNhận thêm **+${milestone.bonus.toLocaleString()}** xu!`,
                inline: false
            });
            embed.setColor(milestone.color);
            embed.setThumbnail('https://media.tenor.com/PKKCAakcUHkAAAAAC/jackpot-win.gif');
        }

        // Next milestone
        if (nextMilestone) {
            embed.addFields({
                name: '🎯 Mốc tiếp theo',
                value: `Còn **${nextMilestone.daysLeft}** ngày nữa → ${nextMilestone.emoji} **${nextMilestone.title}** (+${nextMilestone.bonus.toLocaleString()} xu)`,
                inline: false
            });
        }

        await message.reply({ embeds: [embed] });
    }
};

// ============================================
// HELPERS
// ============================================

function createProgressBar(current, max, length = 10) {
    const percent = Math.max(0, Math.min(current / max, 1));
    const filled  = Math.floor(percent * length);
    const empty   = length - filled;
    if (percent > 0.8) return '🟢'.repeat(filled) + '⬛'.repeat(empty);
    if (percent > 0.5) return '🟡'.repeat(filled) + '⬛'.repeat(empty);
    if (percent > 0.2) return '🟠'.repeat(filled) + '⬛'.repeat(empty);
    return '🔴'.repeat(Math.max(filled, 1)) + '⬛'.repeat(Math.max(empty - 1, 0));
}

function createStreakBar(streak, length = 10) {
    const percent = Math.min(streak / 30, 1);
    const filled  = Math.floor(percent * length);
    let bar = '';
    for (let i = 0; i < filled; i++) {
        if (i < 3)      bar += '🟢';
        else if (i < 5) bar += '🟡';
        else if (i < 7) bar += '🟠';
        else            bar += '🔥';
    }
    bar += '⬛'.repeat(length - filled);
    return bar;
}

function getStreakIcons(streak) {
    if (streak >= 90) return '🐲👑🌟';
    if (streak >= 60) return '🐲🌟';
    if (streak >= 30) return '👑✨';
    if (streak >= 21) return '💎🔥';
    if (streak >= 14) return '✨💫';
    if (streak >= 7)  return '⭐';
    return '🔥';
}

function getNextMilestone(streak) {
    const milestones = Object.entries(STREAK_MILESTONES)
        .map(([days, data]) => ({ days: parseInt(days), ...data }))
        .sort((a, b) => a.days - b.days);
    for (const m of milestones) {
        if (m.days > streak) return { ...m, daysLeft: m.days - streak };
    }
    return null;
}
