const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');
const { addDragonBall } = require('../../utils/dragonBallManager');

const RESPONSES = [
    { text: '🙏 Một người tốt bụng cho bạn', positive: true },
    { text: '😢 Bạn khóc lóc và được cho', positive: true },
    { text: '🎤 Hát rong và kiếm được', positive: true },
    { text: '😠 Bị đuổi đi và không được gì', positive: false },
    { text: '👮 Bị cảnh sát đuổi', positive: false },
    { text: '💩 Dẫm phải... và chẳng ai cho', positive: false },
    { text: 'Bất ngờ bạn gặp lại người yêu cũ, vì thấy tội nên đã cho bạn', positive: true}
];

module.exports = {
    name: 'beg',
    aliases: ['anxin', 'xin'],
    cooldown: 3,
    description: '🥺 Ăn xin để kiếm tiền (5 phút/lần)',
    examples: ['beg'],

    async execute(message, args, client) {
        const userId = message.author.id;
        const user = db.getUser(userId);

        const lastBeg = user.last_beg ? new Date(user.last_beg) : null;
        const now = new Date();
        const cooldownTime = 5 * 60 * 1000;

        if (lastBeg && (now - lastBeg) < cooldownTime) {
            const remaining = cooldownTime - (now - lastBeg);
            const minutes = Math.floor(remaining / 60000);
            const seconds = Math.floor((remaining % 60000) / 1000);
            return message.reply(`⏳ Đợi **${minutes}m ${seconds}s** nữa mới được ăn xin tiếp!`);
        }

        const response = RESPONSES[Math.floor(Math.random() * RESPONSES.length)];
        let amount = 0;

        if (response.positive) {
            amount = Math.floor(Math.random() * 91) + 10;
        }

        const newBalance = (user.balance || 1000) + amount;
        db.updateUser(userId, {
            balance: newBalance,
            last_beg: now.toISOString()
        });

        const embed = new EmbedBuilder()
            .setTitle('🥺 ĂN XIN - HYUI CASINO')
            .setDescription(`${response.text} ${amount > 0 ? `**${amount}** xu!` : '...'}`)
            .setColor(amount > 0 ? '#00ff00' : '#ff0000')
            .setThumbnail('https://media.tenor.com/YRl1nHjq9QkAAAAAC/begging-beg.gif')
            .addFields({ name: '💰 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false })
            .setFooter({ text: `${message.author.username} • 5 phút/lần`, iconURL: message.author.displayAvatarURL() });

        await message.reply({ embeds: [embed] });

        // 🐉 Ngọc Rồng 1 sao (10%)
        if (amount > 0 && Math.random() < 0.1) {
            const added = addDragonBall(userId, 1);
            if (added) {
                message.channel.send(`${message.author} 🐉 Bạn vừa nhặt được **Ngọc Rồng 1 sao** khi ăn xin!`);
            }
        }
    }
};