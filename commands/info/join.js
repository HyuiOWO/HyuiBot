const { joinVoiceChannel } = require('@discordjs/voice');

module.exports = {
    name: 'join',
    aliases: ['j', 'vao', 'voice', 'treo'],
    cooldown: 3,
    description: '🔊 Cho bot vào voice chat để treo',
    usage: '[tên kênh/ID]',
    examples: ['join', 'join Music', 'join 123456789'],

    async execute(message, args, client) {
        const guild = message.guild;
        let targetChannel = null;

        // 👉 Nếu có đối số (tên hoặc ID kênh)
        if (args[0]) {
            const input = args.join(' ').toLowerCase();
            
            // Thử tìm bằng ID trước
            targetChannel = guild.channels.cache.get(args[0]);
            
            // Nếu không tìm thấy bằng ID, tìm theo tên
            if (!targetChannel) {
                targetChannel = guild.channels.cache.find(c => 
                    c.type === 2 && // Voice channel
                    c.name.toLowerCase().includes(input)
                );
            }
            
            if (!targetChannel) {
                return message.reply(`❌ Không tìm thấy voice channel nào có tên **${input}**!`);
            }
        } else {
            // 👉 Nếu không có đối số, ưu tiên:
            // 1. Voice channel của người gọi lệnh
            const member = await guild.members.fetch(message.author.id);
            if (member.voice.channel) {
                targetChannel = member.voice.channel;
            } else {
                // 2. Voice channel đầu tiên có người
                targetChannel = guild.channels.cache.find(c => 
                    c.type === 2 && c.members.size > 0
                );
            }
            
            if (!targetChannel) {
                return message.reply('❌ Không tìm thấy voice channel nào! Hãy vào voice trước hoặc nhập tên kênh.\nVí dụ: `hyui join Music`');
            }
        }

        // Kiểm tra bot đã ở trong kênh này chưa
        const botVoice = guild.members.me?.voice?.channel;
        if (botVoice && botVoice.id === targetChannel.id) {
            return message.reply(`❌ Bot đã ở trong **${targetChannel.name}** rồi!`);
        }

        // Kiểm tra quyền
        const permissions = targetChannel.permissionsFor(client.user);
        if (!permissions.has('Connect') || !permissions.has('Speak')) {
            return message.reply('❌ Bot cần quyền **Connect** và **Speak** để vào kênh!');
        }

        try {
            // Rời kênh cũ nếu có
            const oldConnection = client.voice.adapters.get(guild.id);
            if (oldConnection) {
                oldConnection.destroy();
            }

            // Join voice channel
            const connection = joinVoiceChannel({
                channelId: targetChannel.id,
                guildId: guild.id,
                adapterCreator: guild.voiceAdapterCreator,
                selfDeaf: true,
                selfMute: false
            });

            const embed = new (require('discord.js').EmbedBuilder)()
                .setTitle('🔊 ĐÃ VÀO VOICE CHAT')
                .setDescription(`Bot đã vào **${targetChannel.name}** và đang treo!`)
                .setColor('#00ff00')
                .addFields(
                    { name: '📌 Kênh', value: `${targetChannel.name}`, inline: true },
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