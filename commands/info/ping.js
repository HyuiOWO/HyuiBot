const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'ping',
    aliases: ['pong', 'latency'],
    cooldown: 3,
    description: '🏓 Kiểm tra độ trễ của bot',
    
    async execute(message, args, client) {
        const sent = await message.reply('🏓 Đang đo ping...');
        
        const embed = new EmbedBuilder()
            .setTitle('🏓 PONG!')
            .setColor('#00ff00')
            .addFields(
                { name: '📡 Độ trễ WebSocket', value: `${client.ws.ping}ms`, inline: true },
                { name: '⏱️ Độ trễ tin nhắn', value: `${sent.createdTimestamp - message.createdTimestamp}ms`, inline: true }
            )
            .setFooter({ text: 'Hyui Casino', iconURL: client.user.displayAvatarURL() });
        
        await sent.edit({ content: null, embeds: [embed] });
    }
};