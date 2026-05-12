const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const db = require('../../database/db');
const questManager = require('../../utils/questManager');

// Cấu hình streak milestones
const STREAK_MILESTONES = {
    7:  { title: '⭐ 7 NGÀY', bonus: 1000, emoji: '🌟', color: '#ffaa00' },
    14: { title: '💫 14 NGÀY', bonus: 2000, emoji: '✨', color: '#ff8800' },
    21: { title: '🔥 21 NGÀY', bonus: 3000, emoji: '💎', color: '#ff6600' },
    30: { title: '👑 30 NGÀY', bonus: 5000, emoji: '🏆', color: '#ffd700' },
    60: { title: '🐉 60 NGÀY', bonus: 10000, emoji: '🐲', color: '#00ffcc' },
    90: { title: '🎰 HUYỀN THOẠI 90 NGÀY', bonus: 20000, emoji: '🌟', color: '#ff00ff' }
};

module.exports = {
    name: 'daily',
    aliases: ['diemdanh', 'ngay'],
    cooldown: 3,
    description: '🎁 Nhận thưởng hàng ngày (Reset lúc 0h VN)',

    async execute(message, args, client) {
        const userId = message.author.id;
        const user = await db.getUserAsync(userId);

        // Lấy giờ Việt Nam
        const now = new Date();
        const vnTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
        const today = `${vnTime.getFullYear()}-${String(vnTime.getMonth() + 1).padStart(2, '0')}-${String(vnTime.getDate()).padStart(2, '0')}`;

        // ============================================
        // ĐÃ NHẬN DAILY HÔM NAY
        // ============================================
        if (user.lastDailyDate === today) {
            const tomorrow = new Date(vnTime);
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(0, 0, 0, 0);
            const remaining = tomorrow - vnTime;
            const hours = Math.floor(remaining / 3600000);
            const minutes = Math.floor((remaining % 3600000) / 60000);

            const progressBar = createProgressBar(24 - hours, 24);
            const streak = user.dailyStreak || 0;
            const streakIcons = getStreakIcons(streak);

            const embed = new EmbedBuilder()
                .setAuthor({ name: `${message.author.username}`, iconURL: message.author.displayAvatarURL() })
                .setTitle('⏰ ĐÃ NHẬN DAILY HÔM NAY!')
                .setDescription(`Bạn đã điểm danh hôm nay rồi!\nHãy quay lại sau **${hours}h ${minutes}m** (0h sáng mai)`)
                .setColor('#ff6b6b')
                .setThumbnail('https://media.tenor.com/TGp0kUuKQ1gAAAAAC/daily-cooldown.gif')
                .addFields(
                    { name: '⏳ Thời gian chờ', value: `${progressBar} **${hours}h ${minutes}m**`, inline: false },
                    { name: '🔥 Streak hiện tại', value: `${streakIcons} **${streak}** ngày`, inline: true },
                    { name: '💳 Số dư', value: `**${(user.balance || 0).toLocaleString()}** xu`, inline: true }
                )
                .setFooter({ text: 'Hyui Casino • Điểm danh mỗi ngày để nhận thưởng lớn!', iconURL: client.user.displayAvatarURL() })
                .setTimestamp();

            return message.reply({ embeds: [embed] });
        }

        // ============================================
        // TÍNH STREAK
        // ============================================
        const yesterday = new Date(vnTime);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

        let streak = user.dailyStreak || 0;
        if (user.lastDailyDate === yesterdayStr) {
            streak++; // Tăng streak nếu hôm qua đã điểm danh
        } else {
            streak = 1; // Reset streak nếu bỏ ngày
        }

        // ============================================
        // TÍNH THƯỞNG
        // ============================================
        const baseAmount = 500;
        const streakBonus = Math.min((streak - 1) * 100, 1500);
        const randomBonus = Math.floor(Math.random() * 500);
        let totalAmount = baseAmount + streakBonus + randomBonus;

        // Kiểm tra streak milestone
        const milestone = STREAK_MILESTONES[streak];
        if (milestone) {
            totalAmount += milestone.bonus;
        }

        let newBalance = (user.balance || 1000) + totalAmount;

        // ============================================
        // LƯU VÀO DATABASE
        // ============================================
        await db.updateUser(userId, {
            balance: newBalance,
            lastDailyDate: today,
            dailyStreak: streak
        });
        await questManager.updateProgress(userId, 'daily_streak', 1);

        // ============================================
        // TẠO EMBED ĐẸP
        // ============================================
        const streakBar = createStreakBar(streak);
        const streakIcons = getStreakIcons(streak);
        const nextMilestone = getNextMilestone(streak);

        const embed = new EmbedBuilder()
            .setAuthor({ name: `${message.author.username}`, iconURL: message.author.displayAvatarURL() })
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
                { name: '🔥 Streak', value: `${streakIcons} **${streak}** ngày\n${streakBar}`, inline: true },
                { name: '💳 Số dư mới', value: `**${newBalance.toLocaleString()}** xu`, inline: true }
            )
            .setFooter({ text: 'Hyui Casino • Reset lúc 0h sáng mai (Giờ VN)', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();

        // ============================================
        // MILESTONE ĐẶC BIỆT
        // ============================================
        if (milestone) {
            embed.addFields({
                name: `${milestone.emoji} MILESTONE: ${milestone.title}!`,
                value: `🎉 Chúc mừng! Bạn đã điểm danh **${streak} ngày liên tiếp**!\nNhận thêm **+${milestone.bonus.toLocaleString()}** xu!`,
                inline: false
            });
            embed.setColor(milestone.color);
            embed.setThumbnail('https://media.tenor.com/PKKCAakcUHkAAAAAC/jackpot-win.gif');
        }

        // ============================================
        // NEXT MILESTONE
        // ============================================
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
// HELPER FUNCTIONS
// ============================================

function createProgressBar(current, max, length = 10) {
    const percent = current / max;
    const filled = Math.floor(percent * length);
    const empty = length - filled;
    if (percent > 0.8) return '🟢'.repeat(filled) + '⬛'.repeat(empty);
    if (percent > 0.5) return '🟡'.repeat(filled) + '⬛'.repeat(empty);
    if (percent > 0.2) return '🟠'.repeat(filled) + '⬛'.repeat(empty);
    return '🔴'.repeat(filled) + '⬛'.repeat(empty);
}

function createStreakBar(streak, length = 10) {
    const max = 30;
    const percent = Math.min(streak / max, 1);
    const filled = Math.floor(percent * length);
    const empty = length - filled;
    
    let bar = '';
    for (let i = 0; i < filled; i++) {
        if (i < 3) bar += '🟢';
        else if (i < 5) bar += '🟡';
        else if (i < 7) bar += '🟠';
        else bar += '🔥';
    }
    bar += '⬛'.repeat(empty);
    
    return bar;
}

function getStreakIcons(streak) {
    if (streak >= 90) return '🐲👑🌟';
    if (streak >= 60) return '🐲🌟';
    if (streak >= 30) return '👑✨';
    if (streak >= 21) return '💎🔥';
    if (streak >= 14) return '✨💫';
    if (streak >= 7) return '⭐';
    return '🔥';
}

function getNextMilestone(streak) {
    const milestones = Object.entries(STREAK_MILESTONES)
        .map(([days, data]) => ({ days: parseInt(days), ...data }))
        .sort((a, b) => a.days - b.days);
    
    for (const milestone of milestones) {
        if (milestone.days > streak) {
            return {
                ...milestone,
                daysLeft: milestone.days - streak
            };
        }
    }
    return null;
}