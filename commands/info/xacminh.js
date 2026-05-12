const { EmbedBuilder } = require('discord.js');
const antiAuto = require('../../utils/antiAuto');

module.exports = {
    name: 'xacminh',
    aliases: ['captcha', 'verify', 'unlock'],
    cooldown: 2,
    description: '🤖 Nhập mã xác minh để mở khóa khi bị phát hiện auto-click',
    usage: '<mã>',
    examples: ['xacminh ABC123'],

    async execute(message, args, client) {
        const userId = message.author.id;
        const code = args[0];
        
        // Nếu không nhập mã, kiểm tra trạng thái
        if (!code) {
            const status = antiAuto.checkStatus(userId);
            if (status.locked && status.captchaCode) {
                const embed = new EmbedBuilder()
                    .setTitle('🔐 BẠN ĐANG BỊ KHÓA!')
                    .setDescription(`Bạn cần xác minh để tiếp tục chơi!`)
                    .setColor('#ff0000')
                    .addFields(
                        { name: '🔍 Lý do', value: status.reason, inline: false },
                        { name: '📝 Mã xác minh', value: `\`hyui xacminh ${status.captchaCode}\``, inline: false },
                        { name: '⏰ Hết hạn sau', value: '5 phút', inline: true }
                    )
                    .setThumbnail('https://media.tenor.com/wpSo-8CrXqUAAAAAC/loading-captcha.gif');
                return message.reply({ embeds: [embed] });
            }
            return message.reply('✅ Bạn không bị khóa! Hãy dùng lệnh bình thường.');
        }
        
        // Xác minh mã
        const result = antiAuto.verifyCaptcha(userId, code);
        
        if (result.success) {
            const embed = new EmbedBuilder()
                .setTitle('✅ XÁC MINH THÀNH CÔNG!')
                .setDescription(result.message)
                .setColor('#00ff00')
                .setThumbnail('https://media.tenor.com/SxJf8n0kV9gAAAAAC/success-check.gif');
            return message.reply({ embeds: [embed] });
        }
        
        return message.reply(result.message);
    }
};