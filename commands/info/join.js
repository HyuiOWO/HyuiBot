const { joinVoiceChannel } = require('@discordjs/voice');

module.exports = {
    name: 'join',
    aliases: ['j', 'vao', 'voice', 'treo'],
    cooldown: 3,
    description: '🔊 Cho bot vào voice chat để treo',
    usage: '[tên kênh/ID]',
    examples: ['join', 'join Music', 'join 123456789'],

    async execute(message, args, client) {
        const userId = message.author.id;

        // Kiểm tra người dùng có trong voice không
        const voiceChannel = message.member.voice.channel;
        if (!voiceChannel) {
            return message.reply('❌ Bạn phải vào voice channel trước!');
        }

        // Kiểm tra quyền của bot
        const permissions = voiceChannel.permissionsFor(client.user);
        if (!permissions.has('Connect') || !permissions.has('Speak')) {
            return message.reply('❌ Bot cần quyền **Connect** và **Speak** để vào kênh!');
        }

        try {
            // Kiểm tra nếu bot đã ở trong voice channel khác
            const existingConnection = client.voice.adapters.get(message.guild.id);
            if (existingConnection) {
                // Hủy kết nối cũ
                existingConnection.destroy();
            }

            // Join voice channel - CHỈ TREO, KHÔNG PHÁT GÌ
            const connection = joinVoiceChannel({
                channelId: voiceChannel.id,
                guildId: message.guild.id,
                adapterCreator: message.guild.voiceAdapterCreator,
                selfDeaf: true,  // Tự tắt mic để tránh echo
                selfMute: false  // Không mute để có thể phát nhạc sau này
            });

            // Lắng nghe sự kiện disconnect
            connection.on('stateChange', (oldState, newState) => {
                if (newState.status === 'disconnected') {
                    // Tự động hủy kết nối khi disconnect
                    try {
                        connection.destroy();
                    } catch (e) {}
                }
            });

            // Gửi thông báo thành công
            const embed = new (require('discord.js').EmbedBuilder)()
                .setTitle('🔊 ĐÃ VÀO VOICE CHAT')
                .setDescription(`Bot đã vào **${voiceChannel.name}** và đang treo!`)
                .setColor('#00ff00')
                .addFields(
                    { name: '📌 Kênh', value: `${voiceChannel.name}`, inline: true },
                    { name: '👤 Yêu cầu bởi', value: `${message.author.username}`, inline: true },
                    { name: '💡 Gợi ý', value: 'Dùng `hyui play <tên bài>` để phát nhạc!', inline: false }
                )
                .setFooter({ text: 'Hyui Casino • Dùng hyui stop để bot rời kênh', iconURL: client.user.displayAvatarURL() })
                .setTimestamp();

            await message.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Lỗi join voice:', error);
            return message.reply('❌ Lỗi khi vào voice channel! Kiểm tra quyền của bot.');
        }
    }
};