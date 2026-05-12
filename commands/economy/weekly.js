const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

module.exports = {
    name: 'weekly',
    aliases: ['tuan', 'week'],
    cooldown: 600000,
    description: '🎁 Nhận thưởng hàng tuần (7 ngày/lần)',
    examples: ['weekly'],

    async execute(message, args, client) {
        const userId = message.author.id;
        const user = await db.getUserAsync(userId); // 👈 Thêm await
        const now = new Date();
        const lastWeekly = user.lastWeekly ? new Date(user.lastWeekly) : null; // 👈 camelCase
        const cooldownTime = 7 * 24 * 60 * 60 * 1000;

        // Còn trong cooldown
        if (lastWeekly && (now - lastWeekly) < cooldownTime) {
            const remaining = cooldownTime - (now - lastWeekly);
            const days = Math.floor(remaining / (24 * 60 * 60 * 1000));
            const hours = Math.floor((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
            const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));

            const embed = new EmbedBuilder()
                .setTitle('⚠️ ĐÃ NHẬN THƯỞNG TUẦN NÀY!')
                .setDescription(`Bạn đã nhận thưởng tuần này rồi!\nHãy quay lại sau **${days} ngày ${hours} giờ ${minutes} phút**.`)
                .setColor('#ff9900')
                .setThumbnail('https://media.tenor.com/SxJf8n0kV9gAAAAAC/weekly-reward.gif')
                .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() });

            return message.reply({ embeds: [embed] });
        }

        // Tính thưởng ngẫu nhiên 5,000 - 20,000 xu
        const amount = Math.floor(Math.random() * 15001) + 5000;
        const newBalance = (user.balance || 1000) + amount;

        // 👈 Dùng await và camelCase
        await db.updateUser(userId, {
            balance: newBalance,
            lastWeekly: now.toISOString()
        });

        const embed = new EmbedBuilder()
            .setTitle('🎁 THƯỞNG HÀNG TUẦN')
            .setDescription(`Chúc mừng! Bạn nhận được **${amount.toLocaleString()}** xu!`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/SxJf8n0kV9gAAAAAC/weekly-reward.gif')
            .addFields(
                { name: '🎁 Nhận được', value: `**+${amount.toLocaleString()}** xu`, inline: true },
                { name: '💳 Số dư mới', value: `**${newBalance.toLocaleString()}** xu`, inline: true },
                { name: '⏰ Cooldown', value: '**7 ngày**', inline: true }
            )
            .setFooter({ text: `${message.author.username} • Hẹn gặp lại tuần sau!`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();

        await message.reply({ embeds: [embed] });
    }
};