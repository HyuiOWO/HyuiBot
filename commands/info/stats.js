const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

module.exports = {
    name: 'stats',
    aliases: ['thongke', 'statistic'],
    cooldown: 5,
    description: '📊 Xem thống kê của bạn',
    
    async execute(message, args, client) {
        const target = message.mentions.users.first() || message.author;
        const userId = target.id;
        const user = db.getUser(userId);
        
        const winRate = user.total_bet > 0 ? ((user.total_win || 0) / user.total_bet * 100).toFixed(1) : '0.0';
        
        const embed = new EmbedBuilder()
            .setTitle(`📊 THỐNG KÊ - ${target.username.toUpperCase()}`)
            .setColor('#ffd700')
            .setThumbnail(target.displayAvatarURL())
            .addFields(
                { name: '💰 Số dư', value: `${(user.balance || 0).toLocaleString()} xu`, inline: true },
                { name: '🏆 Số lần thắng', value: `${user.wins || 0}`, inline: true },
                { name: '💔 Số lần thua', value: `${user.losses || 0}`, inline: true },
                { name: '💵 Tổng đã cược', value: `${(user.total_bet || 0).toLocaleString()} xu`, inline: true },
                { name: '💎 Tổng đã thắng', value: `${(user.total_win || 0).toLocaleString()} xu`, inline: true },
                { name: '📈 Tỉ lệ thắng', value: `${winRate}%`, inline: true },
                { name: '🔥 Daily Streak', value: `${user.daily_streak || 0} ngày`, inline: true }
            )
            .setFooter({ text: 'Hyui Casino', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
    }
};