// commands/info/goirong.js
const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { hasAllDragonBalls, summonDragon } = require('../../utils/dragonBallManager');
const path = require('path');

module.exports = {
    name: 'goirong',
    aliases: ['summon', 'rongthan'],
    cooldown: 10,
    description: '🐉 Gọi Rồng Thần khi có đủ 7 viên ngọc rồng',
    async execute(message, args, client) {
        const userId = message.author.id;
        if (!hasAllDragonBalls(userId)) {
            return message.reply('❌ Bạn chưa thu thập đủ 7 viên ngọc rồng!');
        }
        
        const success = summonDragon(userId);
        if (!success) return message.reply('❌ Có lỗi xảy ra, thử lại sau.');
        
        const gifPath = path.join(__dirname, '..', '..', 'gif', 'goirong.gif');
        const embed = new EmbedBuilder()
            .setTitle('🐉 RỒNG THẦN XUẤT HIỆN!')
            .setDescription(`**${message.author.username}** đã triệu hồi Rồng Thần!\n\n🎉 **Phần thưởng:**\n💰 +2,000,000 xu\n🏅 Danh hiệu **Rồng Thần** (nhận 10% thêm xu khi thắng casino)`)
            .setColor('#ffd700')
            .setImage('attachment://goirong.gif')
            .setFooter({ text: 'Hyui Casino • Chúc mừng bạn!', iconURL: client.user.displayAvatarURL() });
        
        if (require('fs').existsSync(gifPath)) {
            const attachment = new AttachmentBuilder(gifPath, { name: 'goirong.gif' });
            await message.reply({ embeds: [embed], files: [attachment] });
        } else {
            await message.reply({ embeds: [embed] });
        }
    }
};