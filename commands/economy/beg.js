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
    { text: 'Bất ngờ bạn gặp lại người yêu cũ, vì thấy tội nên đã cho bạn', positive: true }
];

module.exports = {
    name: 'beg',
    aliases: ['anxin', 'xin'],
    cooldown: 3,
    description: '🥺 Ăn xin để kiếm tiền (5 phút/lần)',

    async execute(message, args, client) {
        const userId = message.author.id;
        const user = await db.getUserAsync(userId);
        const now = new Date();
        const lastBeg = user.lastBeg ? new Date(user.lastBeg) : null;

        if (lastBeg && (now - lastBeg) < 5 * 60 * 1000) {
            const remaining = 5 * 60 * 1000 - (now - lastBeg);
            const minutes = Math.floor(remaining / 60000);
            const seconds = Math.floor((remaining % 60000) / 1000);
            return message.reply(`⏳ Đợi **${minutes}m ${seconds}s** nữa mới được ăn xin tiếp!`);
        }

        const response = RESPONSES[Math.floor(Math.random() * RESPONSES.length)];
        const amount = response.positive ? Math.floor(Math.random() * 91) + 10 : 0;
        // 👉 Sửa lỗi cộng 1000: lấy đúng balance hiện tại (có thể là 0)
        const newBalance = user.balance + amount;

        await db.updateUser(userId, { balance: newBalance, lastBeg: now.toISOString() });

        await message.reply({
            embeds: [new EmbedBuilder()
                .setTitle('🥺 ĂN XIN - HYUI CASINO')
                .setDescription(`${response.text} ${amount > 0 ? `**${amount}** xu!` : '...'}`)
                .setColor(amount > 0 ? '#00ff00' : '#ff0000')
                .setThumbnail('https://media.tenor.com/YRl1nHjq9QkAAAAAC/begging-beg.gif')
                .addFields({ name: '💰 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false })
                .setFooter({ text: `${message.author.username} • 5 phút/lần`, iconURL: message.author.displayAvatarURL() })]
        });

        if (amount > 0 && Math.random() < 0.1) {
            const added = await addDragonBall(userId, 1);
            if (added) message.channel.send(`${message.author} 🐉 Bạn vừa nhặt được **Ngọc Rồng 1 sao** khi ăn xin!`);
        }
    }
};