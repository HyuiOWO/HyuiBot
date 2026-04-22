const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');
const questManager = require('../../utils/questManager');

module.exports = {
    name: 'daily',
    aliases: ['diemdanh', 'ngay'],
    cooldown: 3,
    description: '🎁 Nhận thưởng hàng ngày (Reset lúc 0h VN)',

    async execute(message, args, client) {
        const userId = message.author.id;
        const user = db.getUser(userId);

        const now = new Date();
        const vnTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));

        const today = `${vnTime.getFullYear()}-${String(vnTime.getMonth() + 1).padStart(2, '0')}-${String(vnTime.getDate()).padStart(2, '0')}`;
        const lastDailyDate = user.last_daily_date;

        // Đã nhận hôm nay rồi
        if (lastDailyDate === today) {
            const tomorrow = new Date(vnTime);
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(0, 0, 0, 0);

            const timeUntilMidnight = tomorrow - vnTime;
            const hours = Math.floor(timeUntilMidnight / (1000 * 60 * 60));
            const minutes = Math.floor((timeUntilMidnight % (1000 * 60 * 60)) / (1000 * 60));

            const embed = new EmbedBuilder()
                .setTitle('⚠️ ĐÃ NHẬN DAILY HÔM NAY!')
                .setDescription(`Bạn đã nhận daily hôm nay rồi!\nHãy quay lại sau **${hours}h ${minutes}m** (0h sáng mai)`)
                .setColor('#ff9900')
                .setThumbnail('https://media.tenor.com/TGp0kUuKQ1gAAAAAC/daily-reward.gif')
                .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() });

            return message.reply({ embeds: [embed] });
        }

        // Tính streak
        const yesterday = new Date(vnTime);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

        let streak = user.daily_streak || 0;
        if (lastDailyDate === yesterdayStr) {
            streak++;
        } else {
            streak = 1;
        }

        // Tính thưởng: base 500, +100/ngày streak (tối đa 2000), +random 0-500
        const base = 500;
        const streakBonus = (streak - 1) * 100;
        const randomBonus = Math.floor(Math.random() * 500);
        let amount = Math.min(base + streakBonus, 2000) + randomBonus;

        let newBalance = (user.balance || 1000) + amount;
        db.updateUser(userId, {
            balance: newBalance,
            last_daily_date: today,
            daily_streak: streak
        });

        questManager.updateProgress(userId, 'daily_streak', 1);

        const embed = new EmbedBuilder()
            .setTitle('🎁 ĐIỂM DANH HÀNG NGÀY')
            .setDescription(`**${message.author.username}** đã điểm danh thành công!`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/TGp0kUuKQ1gAAAAAC/daily-reward.gif')
            .addFields(
                { name: '🎁 Nhận được', value: `**+${amount.toLocaleString()}** xu`, inline: true },
                { name: '🔥 Streak', value: `**${streak}** ngày`, inline: true },
                { name: '💳 Số dư', value: `**${newBalance.toLocaleString()}** xu`, inline: true },
                { name: '⏰ Reset lúc', value: '**0h00 sáng mai (Giờ Việt Nam)**', inline: false }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();

        // Bonus streak đặc biệt
        if (streak === 7) {
            const bonus = 1000;
            amount += bonus;
            newBalance += bonus;
            db.updateUser(userId, { balance: newBalance });
            embed.addFields({ name: '🏆 THÀNH TỰU', value: '**7 NGÀY LIÊN TIẾP! Nhận thêm 1,000 xu!**', inline: false });
            embed.data.fields[0].value = `**+${amount.toLocaleString()}** xu`;
            embed.data.fields[2].value = `**${newBalance.toLocaleString()}** xu`;
        } else if (streak === 30) {
            const bonus = 5000;
            amount += bonus;
            newBalance += bonus;
            db.updateUser(userId, { balance: newBalance });
            embed.addFields({ name: '👑 HUYỀN THOẠI', value: '**30 NGÀY LIÊN TIẾP! Nhận thêm 5,000 xu!**', inline: false });
            embed.data.fields[0].value = `**+${amount.toLocaleString()}** xu`;
            embed.data.fields[2].value = `**${newBalance.toLocaleString()}** xu`;
        }

        await message.reply({ embeds: [embed] });

        if (client.logger) {
            client.logger.logEconomy(message, 'daily', amount, newBalance);
        }
    }
};
