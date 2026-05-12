const { EmbedBuilder } = require('discord.js');
const antiAuto = require('../../utils/antiAuto');

module.exports = {
    name: 'checkauto',
    aliases: ['autocheck', 'checkclick'],
    cooldown: 5,
    description: '🔍 Kiểm tra trạng thái chống auto-click',

    async execute(message, args, client) {
        const userId = message.author.id;
        const status = antiAuto.checkStatus(userId);
        
        if (status.locked) {
            const embed = new EmbedBuilder()
                .setTitle('🔒 ĐANG BỊ KHÓA')
                .setDescription(`Bạn đang bị khóa do hành vi bất thường!`)
                .setColor('#ff0000')
                .addFields(
                    { name: '🔍 Lý do', value: status.reason, inline: false },
                    { name: '⏰ Mở khóa sau', value: status.remainingText, inline: true }
                );
            return message.reply({ embeds: [embed] });
        }
        
        const embed = new EmbedBuilder()
            .setTitle('✅ TRẠNG THÁI BÌNH THƯỜNG')
            .setDescription(`Hệ thống không phát hiện hành vi bất thường!`)
            .setColor('#00ff00')
            .addFields(
                { name: '🖱️ Số lần click', value: `${status.clickCount}/${status.maxClicks}`, inline: true },
                { name: '⏱️ Time window', value: `${antiAuto.CONFIG.TIME_WINDOW/1000}s`, inline: true }
            )
            .setFooter({ text: 'Click chậm lại để tránh bị khóa!' });
        
        await message.reply({ embeds: [embed] });
    }
};