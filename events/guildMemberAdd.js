const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');
const User = require('../models/User');

module.exports = {
    name: 'guildMemberAdd',
    once: false,
    
    async execute(member) {
        const { guild, user } = member;
        
        // Nếu là bot join thì bỏ qua
        if (user.bot) return;
        
        try {
            // ID kênh chào mừng
            const WELCOME_CHANNEL_ID = '1397115894580248578';
            const welcomeChannel = guild.channels.cache.get(WELCOME_CHANNEL_ID);
            
            if (!welcomeChannel) {
                console.log('❌ Không tìm thấy kênh chào mừng!');
                return;
            }
            
            // 👉 Tự động tạo dữ liệu user trong MongoDB (async)
            let userData = await User.findOne({ userId: user.id });
            if (!userData) {
                await User.create({ userId: user.id });
                console.log(`✅ Đã tạo user mới: ${user.username}`);
            }
            
            // Lấy thông tin server
            const memberCount = guild.memberCount;
            const serverName = guild.name;
            
            // Đường dẫn file GIF
            const gifPath = path.join(__dirname, '..', 'gif', 'welcome.gif');
            
            // Tạo embed chào mừng
            const welcomeEmbed = new EmbedBuilder()
                .setTitle('✨ CHÀO MỪNG THÀNH VIÊN MỚI! ✨')
                .setDescription(`**Chào mừng ${user} đã đến với ${serverName}!**\n\nHãy đọc luật rồi react ✅ để có thể chat trong server!\n\n**Tổng số thành viên**\nHiện tại chúng ta có **${memberCount} thành viên.**`)
                .setColor('#ff69b4')
                .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 1024 }))
                .setFooter({ 
                    text: `${user.username} • ${new Date().toLocaleDateString('vi-VN')}`, 
                    iconURL: user.displayAvatarURL({ dynamic: true }) 
                })
                .setTimestamp();
            
            // Chuẩn bị tin nhắn
            const content = `**Vẫy tay để chào!**\nChào mừng ${user} đã đến server!`;
            
            // Kiểm tra file GIF có tồn tại không
            if (fs.existsSync(gifPath)) {
                const attachment = new AttachmentBuilder(gifPath, { name: 'welcome.gif' });
                welcomeEmbed.setImage('attachment://welcome.gif');
                
                await welcomeChannel.send({
                    content: content,
                    embeds: [welcomeEmbed],
                    files: [attachment]
                });
            } else {
                console.log('⚠️ Không tìm thấy file gif/welcome.gif, dùng embed không có GIF');
                await welcomeChannel.send({
                    content: content,
                    embeds: [welcomeEmbed]
                });
            }
            
        } catch (error) {
            console.error('❌ Lỗi guildMemberAdd:', error);
        }
    }
};