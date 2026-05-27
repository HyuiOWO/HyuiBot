const musicPlayer = require('../../utils/musicPlayer');
const { getVoiceConnection } = require('@discordjs/voice');

module.exports = {
    name: 'stop',
    aliases: ['st', 'dung', 'leave'],
    cooldown: 2,
    description: '⏹️ Dừng nhạc và rời kênh',

    async execute(message, args, client) {
        // Dừng music player nếu đang phát
        musicPlayer.stop(message);
        
        // Ngắt kết nối voice
        const connection = getVoiceConnection(message.guild.id);
        if (connection) {
            connection.destroy();
        }

        const embed = new (require('discord.js').EmbedBuilder)()
            .setTitle('⏹️ ĐÃ DỪNG & RỜI KÊNH')
            .setDescription('Bot đã dừng nhạc và rời khỏi voice channel!')
            .setColor('#ffd700')
            .setFooter({ text: 'Hyui Casino', iconURL: client.user.displayAvatarURL() });

        await message.reply({ embeds: [embed] });
    }
};