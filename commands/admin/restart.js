const { EmbedBuilder } = require('discord.js');
const config = require('../../config.json');
const { spawn } = require('child_process');
const path = require('path');

module.exports = {
    name: 'restart',
    aliases: ['reboot', 'rs', 'khoi dong lai'],
    cooldown: 10,
    description: '🔄 Khởi động lại bot (Admin only)',
    
    async execute(message, args, client) {
        // Kiểm tra quyền admin
        if (!config.adminIds.includes(message.author.id)) {
            return message.reply('❌ Bạn không có quyền sử dụng lệnh này!');
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🔄 ĐANG KHỞI ĐỘNG LẠI...')
            .setDescription('Bot sẽ khởi động lại trong giây lát...')
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/wpSo-8CrXqUAAAAAC/loading-loading-forever.gif')
            .addFields(
                { name: '👤 Admin', value: message.author.username, inline: true },
                { name: '⏰ Thời gian', value: `<t:${Math.floor(Date.now() / 1000)}:T>`, inline: true }
            )
            .setFooter({ text: 'Hyui Casino • Đang khởi động lại...', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
        
        // Log restart
        client.logger.logBotStatus('warn', `Bot đang được restart bởi ${message.author.username}`);
        client.logger.separator();
        
        // Lưu channel ID để gửi thông báo sau khi restart
        const restartData = {
            channelId: message.channel.id,
            messageId: null,
            authorId: message.author.id,
            timestamp: Date.now()
        };
        
        // Lưu vào file tạm
        const fs = require('fs');
        const tempPath = path.join(__dirname, '..', '..', 'cache', 'restart.json');
        const cacheDir = path.join(__dirname, '..', '..', 'cache');
        
        if (!fs.existsSync(cacheDir)) {
            fs.mkdirSync(cacheDir, { recursive: true });
        }
        
        fs.writeFileSync(tempPath, JSON.stringify(restartData, null, 2));
        
        // Hủy tất cả connections và thoát
        setTimeout(() => {
            client.destroy();
            process.exit(0);
        }, 1000);
    }
};