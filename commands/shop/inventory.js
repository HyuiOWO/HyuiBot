const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

module.exports = {
    name: 'inventory',
    aliases: ['inv', 'tuid', 'bag'],
    cooldown: 3,
    description: '🎒 Xem túi đồ của bạn',

    async execute(message, args, client) {
        const target = message.mentions.users.first() || message.author;
        const userId = target.id;

        const inv = await db.getInventory(userId);
        const shieldCount = inv['shield'] || 0;

        // Đã mua hôm nay
        const user = await db.getUserAsync(userId);
        const todayStr = new Date().toISOString().slice(0, 10);
        const boughtToday = (user.shield_bought_date === todayStr) ? (user.shield_bought_today || 0) : 0;
        const canBuyMore = Math.max(0, 3 - boughtToday);

        const embed = new EmbedBuilder()
            .setTitle(`🎒 TÚI ĐỒ CỦA ${target.username.toUpperCase()}`)
            .setColor('#ffd700')
            .setThumbnail(target.displayAvatarURL())
            .setFooter({ text: 'Hyui Casino', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();

        if (shieldCount === 0) {
            embed.setDescription([
                '❌ Túi đồ trống!',
                'Mua khiên bảo vệ bằng lệnh `hyui buy shield`'
            ].join('\n'));
        } else {
            const shieldBar = '🛡️'.repeat(shieldCount) + '⬜'.repeat(3 - shieldCount);
            embed.setDescription([
                `🛡️ **Khiên Bảo Vệ** — **${shieldCount}/3**`,
                `${shieldBar}`,
                '',
                `🛒 Còn có thể mua hôm nay: **${canBuyMore}/3**`,
                '',
                '*Khiên tự động hoạt động khi có người dùng lệnh* `rob` *để cướp bạn.*'
            ].join('\n'));
        }

        await message.reply({ embeds: [embed] });
    }
};
