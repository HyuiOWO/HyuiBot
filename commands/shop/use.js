const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

module.exports = {
    name: 'use',
    aliases: ['dungitem', 'dung'],
    cooldown: 3,
    description: '🎯 Sử dụng vật phẩm từ túi đồ',
    usage: '<item_id>',

    async execute(message, args, client) {
        const userId = message.author.id;
        const itemId = args[0]?.toLowerCase();

        if (!itemId) {
            const inv = await db.getInventory(userId);
            const shieldCount = inv['shield'] || 0;

            return message.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🎯 SỬ DỤNG VẬT PHẨM')
                    .setDescription([
                        '**Hiện tại không có vật phẩm nào cần dùng thủ công!**',
                        '',
                        '🛡️ **Khiên Bảo Vệ** — Tự động hoạt động khi bị cướp',
                        `📦 Bạn đang có: **${shieldCount}/3** khiên`,
                        '',
                        '*Mua khiên: `hyui buy shield`*'
                    ].join('\n'))
                    .setColor('#ffd700')
                    .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })]
            });
        }

        if (itemId === 'shield') {
            return message.reply('🛡️ **Khiên Bảo Vệ** tự động hoạt động khi có người cướp bạn, không cần kích hoạt thủ công!');
        }

        return message.reply('❌ Vật phẩm không tồn tại hoặc đang bảo trì!\nXem túi đồ: `hyui inv`');
    }
};
