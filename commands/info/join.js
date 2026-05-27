const { joinVoiceChannel } = require('@discordjs/voice');

module.exports = {
    name: 'join',
    aliases: ['j', 'vao', 'voice', 'treo'],
    cooldown: 3,
    description: '🔊 Cho bot vào voice chat để treo',
    usage: '[tên kênh/ID]',
    examples: ['join', 'join Music', 'join 123456789'],

    async execute(message, args, client) {
        // 👉 FETCH MEMBER để lấy thông tin mới nhất
        const member = await message.guild.members.fetch(message.author.id);
        
        // Kiểm tra người dùng có trong voice không
        const voiceChannel = member.voice.channel;
        
        if (!voiceChannel) {
            return message.reply('❌ Bạn phải vào voice channel trước!');
        }

        // Kiểm tra bot đã ở trong voice chưa
        const botVoice = message.guild.members.me?.voice?.channel;
        if (botVoice && botVoice.id === voiceChannel.id) {
            return message.reply(`❌ Bot đã ở trong **${voiceChannel.name}** rồi!`);
        }

        // Kiểm tra quyền của bot
        const permissions = voiceChannel.permissionsFor(client.user);
        if (!permissions.has('Connect') || !permissions.has('Speak')) {
            return message.reply('❌ Bot cần quyền **Connect** và **Speak** để vào kênh!');
        }

        try {
            // Nếu bot đang ở kênh khác, rời đi trước
            const oldConnection = client.voice.adapters.get(message.guild.id);
            if (oldConnection) {
                oldConnection.destroy();
            }

            // Join voice channel
            const connection = joinVoiceChannel({
                channelId: voiceChannel.id,
                guildId: message.guild.id,
                adapterCreator: message.guild.voiceAdapterCreator,
                selfDeaf: true,
                selfMute: false
            });

            // Gửi thông báo thành công
            const embed = new (require('discord.js').EmbedBuilder)()
                .setTitle('🔊 ĐÃ VÀO VOICE CHAT')
                .setDescription(`Bot đã vào **${voiceChannel.name}** và đang treo!`)
                .setColor('#00ff00')
                .addFields(
                    { name: '📌 Kênh', value: `${voiceChannel.name}`, inline: true },
                    { name: '👤 Yêu cầu bởi', value: `${message.author.username}`, inline: true }
                )
                .setFooter({ text: 'Hyui Casino • Dùng hyui leave để bot rời kênh', iconURL: client.user.displayAvatarURL() })
                .setTimestamp();

            await message.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Lỗi join voice:', error);
            return message.reply('❌ Lỗi khi vào voice channel! Kiểm tra quyền của bot.');
        }
    }
};