const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

module.exports = {
    name: 'balance',
    aliases: ['bal', 'money', 'xu', 'tien','cash'],
    cooldown: 3,
    description: '💰 Xem số dư của bạn',
    
    async execute(message, args, client) {
        const target = message.mentions.users.first() || message.author;
        const userId = target.id;
        const user = db.getUser(userId);
        
        const embed = new EmbedBuilder()
            .setTitle('💰 SỐ DƯ TÀI KHOẢN')
            .setColor('#ffd700')
            .setThumbnail(target.displayAvatarURL())
            .addFields(
                { name: '👤 Người chơi', value: target.username, inline: true },
                { name: '💵 Số dư', value: `${(user.balance || 0).toLocaleString()} xu`, inline: true },
                { name: '📊 Thống kê', value: `🏆 Thắng: ${user.wins || 0}\n💔 Thua: ${user.losses || 0}`, inline: true }
            )
            .setFooter({ text: 'Hyui Casino', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
    }
};