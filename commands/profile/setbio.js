const { EmbedBuilder } = require('discord.js');
const { updateProfile, getProfile } = require('../../utils/profileManager');

module.exports = {
    name: 'setbio',
    aliases: ['bio', 'gioithieu'],
    cooldown: 5,
    description: '✏️ Sửa giới thiệu trên profile',
    usage: '<nội dung>',
    examples: ['setbio Tôi là đại gia casino!'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const bio = args.join(' ');
        
        if (!bio) {
            return message.reply('❌ Vui lòng nhập nội dung giới thiệu!\nVí dụ: `hyui setbio Tôi là đại gia casino!`');
        }
        
        if (bio.length > 100) {
            return message.reply('❌ Giới thiệu không được quá 100 ký tự!');
        }
        
        updateProfile(userId, { bio });
        
        const embed = new EmbedBuilder()
            .setTitle('✅ ĐÃ CẬP NHẬT')
            .setDescription(`Giới thiệu của bạn đã được đổi thành:\n**"${bio}"**`)
            .setColor('#00ff00')
            .setThumbnail(message.author.displayAvatarURL())
            .setFooter({ text: `Dùng hyui profile để xem`, iconURL: client.user.displayAvatarURL() });
        
        await message.reply({ embeds: [embed] });
    }
};