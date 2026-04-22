const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

module.exports = {
    name: 'pay',
    aliases: ['chuyentien', 'give'],
    cooldown: 3,
    description: '💸 Chuyển tiền cho người chơi khác',
    usage: '<@user> <số tiền>',
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const target = message.mentions.users.first();
        const amount = parseInt(args[1]);
        
        if (!target) {
            return message.reply('❌ Vui lòng mention người nhận! Ví dụ: `hyui pay @nguoichoi 1000`');
        }
        
        if (target.id === userId) {
            return message.reply('❌ Bạn không thể chuyển tiền cho chính mình!');
        }
        
        if (target.bot) {
            return message.reply('❌ Không thể chuyển tiền cho bot!');
        }
        
        if (!amount || amount < 10) {
            return message.reply('❌ Vui lòng nhập số tiền ít nhất 10 xu!');
        }
        
        const user = db.getUser(userId);
        
        if ((user.balance || 0) < amount) {
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${user.balance.toLocaleString()}** xu`);
        }
        
        db.updateUser(userId, { balance: user.balance - amount });
        const targetUser = db.getUser(target.id);
        db.updateUser(target.id, { balance: (targetUser.balance || 0) + amount });
        
        const embed = new EmbedBuilder()
            .setTitle('💸 CHUYỂN TIỀN')
            .setDescription(`✅ Bạn đã chuyển **${amount.toLocaleString()}** xu cho ${target.username}!`)
            .setColor('#00ff00')
            .setThumbnail('https://media.tenor.com/YhUq3w3nX4IAAAAAC/money-transfer.gif')
            .addFields(
                { name: '👤 Người gửi', value: message.author.username, inline: true },
                { name: '👤 Người nhận', value: target.username, inline: true },
                { name: '💰 Số tiền', value: `${amount.toLocaleString()} xu`, inline: true },
                { name: '💳 Số dư còn lại', value: `${(user.balance - amount).toLocaleString()} xu`, inline: false }
            )
            .setFooter({ text: 'Hyui Casino', iconURL: client.user.displayAvatarURL() });
        
        await message.reply({ embeds: [embed] });
        
        // Thông báo cho người nhận
        try {
            await target.send(`💰 **${message.author.username}** vừa chuyển cho bạn **${amount.toLocaleString()}** xu!`);
        } catch (e) {
            // Không gửi được DM
        }
    }
};