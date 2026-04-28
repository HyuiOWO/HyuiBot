const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
    name: 'guildMemberRemove',
    once: false,
    
    async execute(member) {
        const { guild, user } = member;
        
        // Nếu là bot rời thì bỏ qua
        if (user.bot) return;
        
        try {
            // ID kênh thông báo (dùng chung kênh chào mừng hoặc kênh khác)
            const LEAVE_CHANNEL_ID = '1397115894580248578';
            const leaveChannel = guild.channels.cache.get(LEAVE_CHANNEL_ID);
            
            if (!leaveChannel) {
                console.log('❌ Không tìm thấy kênh thông báo!');
                return;
            }
            
            // Lấy thông tin server
            const memberCount = guild.memberCount;
            const serverName = guild.name;
            
            // Đường dẫn file GIF
            const gifPath = path.join(__dirname, '..', 'gif', 'leave.gif');
            
            // Tạo embed thông báo rời server
            const leaveEmbed = new EmbedBuilder()
                .setTitle('👋 TẠM BIỆT THÀNH VIÊN...')
                .setDescription(`**${user.username}** đã tự giải phóng bản thân **${serverName}**...\n\nHy vọng một ngày nào đó bạn sẽ quay trở lại! 💔\n\n**Tổng số thành viên còn lại**\nHiện tại chúng ta có **${memberCount} thành viên.**`)
                .setColor('#ff6b6b')
                .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 1024 }))
                .setFooter({ 
                    text: `${user.username} • ${new Date().toLocaleDateString('vi-VN')}`, 
                    iconURL: user.displayAvatarURL({ dynamic: true }) 
                })
                .setTimestamp();
            
            // Chuẩn bị tin nhắn
            const content = `**👋 Tạm biệt ${user.username}...**\nCảm ơn bạn đã từng là một phần của server!`;
            
            // Kiểm tra file GIF có tồn tại không
            if (fs.existsSync(gifPath)) {
                const attachment = new AttachmentBuilder(gifPath, { name: 'leave.gif' });
                leaveEmbed.setImage('attachment://leave.gif');
                
                await leaveChannel.send({
                    content: content,
                    embeds: [leaveEmbed],
                    files: [attachment]
                });
            } else {
                console.log('⚠️ Không tìm thấy file gif/leave.gif, dùng embed không có GIF');
                await leaveChannel.send({
                    content: content,
                    embeds: [leaveEmbed]
                });
            }
            
        } catch (error) {
            console.error('❌ Lỗi guildMemberRemove:', error);
        }
    }
};