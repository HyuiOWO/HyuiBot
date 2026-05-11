const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');
const db = require('../database/db');

module.exports = {
    name: 'guildMemberAdd',
    once: false,
    
    async execute(member) {
        const { guild, user } = member;
        
        // Nếu là bot join thì bỏ qua
        if (user.bot) return;
        
        try {
            // 👉 TỰ ĐỘNG TÌM KÊNH CHÀO MỪNG
            let welcomeChannel = null;
            
            // 1. Ưu tiên kênh "system channel" (kênh hệ thống của Discord)
            if (guild.systemChannel) {
                welcomeChannel = guild.systemChannel;
            }
            
            // 2. Nếu không có, tìm kênh có tên liên quan đến welcome
            if (!welcomeChannel) {
                const welcomeKeywords = ['welcome', 'chào', 'chao', 'hello', 'greeting', 'join', 'member', 'new', 'general', 'chat', 'chung'];
                welcomeChannel = guild.channels.cache.find(c => 
                    c.type === 0 && // Text channel
                    welcomeKeywords.some(kw => c.name.toLowerCase().includes(kw))
                );
            }
            
            // 3. Nếu vẫn không có, lấy kênh text đầu tiên bot có quyền gửi
            if (!welcomeChannel) {
                welcomeChannel = guild.channels.cache
                    .filter(c => c.type === 0 && c.permissionsFor(guild.members.me).has('SendMessages'))
                    .sort((a, b) => a.position - b.position)
                    .first();
            }
            
            // 4. Nếu vẫn không có, bỏ qua
            if (!welcomeChannel) {
                console.log(`❌ Không tìm thấy kênh chào mừng trong server ${guild.name}!`);
                return;
            }
            
            // 👉 Tạo dữ liệu user trong database
            db.getUser(user.id);
            
            // Lấy thông tin server
            const memberCount = guild.memberCount;
            const serverName = guild.name;
            const serverIcon = guild.iconURL({ dynamic: true, size: 1024 });
            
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
            
            console.log(`✅ Đã gửi chào mừng ${user.username} tại #${welcomeChannel.name} (${guild.name})`);
            
        } catch (error) {
            console.error('❌ Lỗi guildMemberAdd:', error);
        }
    }
};