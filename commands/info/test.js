const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'test',
    aliases: ['testemoji', 'emoji'],
    cooldown: 3,
    description: '🧪 Test hiển thị emoji custom',
    
    async execute(message, args, client) {
        const guild = client.guilds.cache.get('1397115893741523075');
        
        if (!guild) {
            return message.reply('❌ Không tìm thấy server chứa emoji!');
        }
        
        // Cách 1: Dùng trực tiếp <:tên:id>
        const emoji1 = '<:yuji:1496103375547269160>';
        const emoji2 = '<:x2:1495409239852712046>';
        const emoji3 = '<:x3:1495408683050340432>';
        const emoji4 = '<:x5:1495408678436868126>';
        const emoji5 = '<:x10:1495408676167618580>';
        const emoji6 = '<:spin:1495413583234994176>';
        
        // Cách 2: Fetch từ guild
        const fetchedEmoji = guild.emojis.cache.find(e => e.name === 'yuji');
        const fetchedX2 = guild.emojis.cache.find(e => e.name === 'x2');
        const fetchedX3 = guild.emojis.cache.find(e => e.name === 'x3');
        const fetchedSpin = guild.emojis.cache.find(e => e.name === 'spin');
        
        // Nếu chưa cache thì fetch
        if (!fetchedEmoji) {
            await guild.emojis.fetch();
        }
        
        const finalEmoji = guild.emojis.cache.find(e => e.name === 'yuji') || '❓';
        const finalX2 = guild.emojis.cache.find(e => e.name === 'x2') || '❓';
        const finalX3 = guild.emojis.cache.find(e => e.name === 'x3') || '❓';
        const finalSpin = guild.emojis.cache.find(e => e.name === 'spin') || '❓';
        
        const embed = new EmbedBuilder()
            .setTitle('🧪 TEST EMOJI CUSTOM')
            .setColor('#ffd700')
            .setDescription('Kiểm tra hiển thị emoji từ Discord Developer Portal')
            .addFields(
                { 
                    name: '📌 Cách 1: Dùng trực tiếp <:tên:id>', 
                    value: `${emoji1} ${emoji2} ${emoji3} ${emoji4} ${emoji5} ${emoji6}`, 
                    inline: false 
                },
                { 
                    name: '📌 Cách 2: Fetch từ guild.cache', 
                    value: `${finalEmoji} ${finalX2} ${finalX3} ${finalSpin}`, 
                    inline: false 
                },
                {
                    name: '📌 Kết quả toString()',
                    value: `finalEmoji.toString() = ${finalEmoji.toString()}\nfinalX2.toString() = ${finalX2.toString()}`,
                    inline: false
                }
            )
            .setFooter({ text: 'Hyui Casino • Test Emoji', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        // Gửi thêm text để test
        await message.reply({ 
            content: `**Test trực tiếp:** ${emoji1} ${emoji2} ${emoji3} ${emoji4} ${emoji5} ${emoji6}`,
            embeds: [embed] 
        });
        
        // Test hiển thị trong description embed
        const embed2 = new EmbedBuilder()
            .setTitle('🎰 TEST SLOTS EMOJI')
            .setColor('#ffd700')
            .setDescription(`${finalX2} │ ${finalX3} │ ${finalX2}\n${finalX3} │ ${finalSpin} │ ${finalX3}\n${finalX2} │ ${finalX3} │ ${finalX2}`)
            .setFooter({ text: 'Test hiển thị slots với emoji' });
        
        await message.channel.send({ embeds: [embed2] });
    }
};