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
        const user = await db.getUserAsync(userId);

        const now = new Date();
        const vnTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
        const today = `${vnTime.getFullYear()}-${String(vnTime.getMonth() + 1).padStart(2, '0')}-${String(vnTime.getDate()).padStart(2, '0')}`;

        if (user.last_daily_date === today) {
            const tomorrow = new Date(vnTime);
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(0, 0, 0, 0);
            const remaining = tomorrow - vnTime;
            const hours = Math.floor(remaining / 3600000);
            const minutes = Math.floor((remaining % 3600000) / 60000);

            return message.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('⚠️ ĐÃ NHẬN DAILY HÔM NAY!')
                    .setDescription(`Hãy quay lại sau **${hours}h ${minutes}m** (0h sáng mai)`)
                    .setColor('#ff9900')
                    .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })]
            });
        }

        // Tính streak
        const yesterday = new Date(vnTime);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

        let streak = user.daily_streak || 0;
        streak = user.last_daily_date === yesterdayStr ? streak + 1 : 1;

        // Tính thưởng
        let amount = Math.min(500 + (streak - 1) * 100, 2000) + Math.floor(Math.random() * 500);
        let newBalance = (user.balance || 1000) + amount;

        await db.updateUser(userId, { balance: newBalance, last_daily_date: today, daily_streak: streak });
        await questManager.updateProgress(userId, 'daily_streak', 1);

        const embed = new EmbedBuilder()
            .setTitle('🎁 ĐIỂM DANH HÀNG NGÀY')
            .setDescription(`**${message.author.username}** đã điểm danh thành công!`)
            .setColor('#ffd700')
            .addFields(
                { name: '🎁 Nhận được', value: `**+${amount.toLocaleString()}** xu`, inline: true },
                { name: '🔥 Streak', value: `**${streak}** ngày`, inline: true },
                { name: '💳 Số dư', value: `**${newBalance.toLocaleString()}** xu`, inline: true },
                { name: '⏰ Reset lúc', value: '**0h00 sáng mai (Giờ Việt Nam)**', inline: false }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();

        // Bonus streak đặc biệt
        if (streak === 7 || streak === 30) {
            const bonus = streak === 7 ? 1000 : 5000;
            const title = streak === 7 ? '🏆 7 NGÀY LIÊN TIẾP!' : '👑 30 NGÀY LIÊN TIẾP!';
            amount += bonus;
            newBalance += bonus;
            await db.updateUser(userId, { balance: newBalance });
            embed.addFields({ name: title, value: `Nhận thêm **${bonus.toLocaleString()}** xu!`, inline: false });
            embed.data.fields[0].value = `**+${amount.toLocaleString()}** xu`;
            embed.data.fields[2].value = `**${newBalance.toLocaleString()}** xu`;
        }

        await message.reply({ embeds: [embed] });
    }
};
