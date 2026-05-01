const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

module.exports = {
    name: 'shop',
    aliases: ['cuahang', 'store'],
    cooldown: 3,
    description: '🏪 Xem cửa hàng Hyui Casino',

    async execute(message, args, client) {
        const userId = message.author.id;
        const inv = await db.getInventory(userId);
        const shieldOwned = inv['shield'] || 0;

        // Tính đã mua khiên hôm nay
        const user = await db.getUserAsync(userId);
        const todayStr = new Date().toISOString().slice(0, 10);
        const boughtToday = (user.shield_bought_date === todayStr) ? (user.shield_bought_today || 0) : 0;
        const canBuyMore = Math.max(0, 3 - boughtToday);

        const embed = new EmbedBuilder()
            .setTitle('🏪 CỬA HÀNG HYUI CASINO')
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/cX6x9QKz0Y4AAAAAC/shop.gif')
            .setDescription('Dùng `hyui buy <item>` để mua hàng.\n━━━━━━━━━━━━━━━━━━━━')
            .addFields(
                {
                    name: '🛡️ Khiên Bảo Vệ — 3,000 xu',
                    value: [
                        'Bảo vệ khỏi bị cướp 1 lần (tự động kích hoạt)',
                        `ID: \`shield\``,
                        `📦 Bạn đang có: **${shieldOwned}/3** khiên`,
                        `🛒 Còn có thể mua hôm nay: **${canBuyMore}/3**`
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '🚧 Đang Bảo Trì',
                    value: [
                        '💎 Đá quý — *Đang bảo trì*',
                        '🎫 Vé quay số — *Đang bảo trì*',
                        '👑 VIP 1 ngày — *Đang bảo trì*',
                        '🍀 Bình may mắn — *Đang bảo trì*',
                    ].join('\n'),
                    inline: false
                }
            )
            .setFooter({ text: 'Hyui Casino • Giới hạn 3 khiên/ngày | Max 3 khiên trong túi', iconURL: client.user.displayAvatarURL() });

        await message.reply({ embeds: [embed] });
    }
};
