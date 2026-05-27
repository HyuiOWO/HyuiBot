const { getVoiceConnection } = require('@discordjs/voice');

module.exports = {
    name: 'leave',
    aliases: ['l', 'roi', 'disconnect', 'dc', 'out'],
    cooldown: 3,
    description: '🔊 Cho bot rời voice chat',

    async execute(message, args, client) {
        // 👉 Kiểm tra kết nối voice hiện tại
        const connection = getVoiceConnection(message.guild.id);
        
        if (!connection) {
            return message.reply('❌ Bot không ở trong voice channel nào!');
        }

        try {
            // Hủy kết nối
            connection.destroy();
            
            const embed = new (require('discord.js').EmbedBuilder)()
                .setTitle('👋 ĐÃ RỜI VOICE CHAT')
                .setDescription('Bot đã rời khỏi voice channel!')
                .setColor('#ff6b6b')
                .setFooter({ text: 'Hyui Casino', iconURL: client.user.displayAvatarURL() });
            
            await message.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Lỗi rời voice:', error);
            return message.reply('❌ Lỗi khi rời voice channel!');
        }
    }
};