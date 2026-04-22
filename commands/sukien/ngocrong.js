// commands/info/ngocrong.js
const { EmbedBuilder } = require('discord.js');
const { getDragonBalls, DRAGON_BALL_EMOJIS } = require('../../utils/dragonBallManager');

module.exports = {
    name: 'ngocrong',
    aliases: ['dragonball', 'db'],
    cooldown: 3,
    description: '🐉 Xem bộ sưu tập Ngọc Rồng',
    async execute(message, args, client) {
        const userId = message.author.id;
        const balls = getDragonBalls(userId);
        
        const embed = new EmbedBuilder()
            .setTitle('🐉 BỘ SƯU TẬP NGỌC RỒNG')
            .setColor('#ffd700')
            .setThumbnail(message.author.displayAvatarURL())
            .setFooter({ text: 'Hyui Casino • Thu thập đủ 7 sao để gọi Rồng Thần', iconURL: client.user.displayAvatarURL() });
        
        let description = '';
        for (let i = 1; i <= 7; i++) {
            const has = balls.includes(i);
            description += `${has ? DRAGON_BALL_EMOJIS[i] : '❓'} Ngọc ${i} sao ${has ? '✅' : '❌'}\n`;
        }
        description += `\n📊 **Tiến độ:** ${balls.length}/7`;
        embed.setDescription(description);
        
        // Hướng dẫn kiếm
        embed.addFields({
            name: '📖 Cách kiếm Ngọc Rồng',
            value: `1️⃣ **Beg** - 10% khi ăn xin\n2️⃣ **Slots** - 2%\n3️⃣ **Bầu Cua** - 3%\n4️⃣ **Crime** - 30%\n5️⃣ **Tài Xỉu** - 3%\n6️⃣ **Work** - 30%\n7️⃣ **Rob** - 30%`,
            inline: false
        });
        
        await message.reply({ embeds: [embed] });
    }
};