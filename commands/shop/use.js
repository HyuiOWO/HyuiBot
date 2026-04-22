// commands/shop/use.js
// ✅ Sửa #18: Lệnh dùng item từ inventory

const { EmbedBuilder } = require('discord.js');
const { activateVip, activateLuckyPotion, getActiveBuffs } = require('../../utils/itemEffects');

module.exports = {
    name: 'use',
    aliases: ['dungitem', 'dung'],
    cooldown: 3,
    description: '🎯 Sử dụng vật phẩm từ túi đồ',
    usage: '<item_id>',
    examples: ['use vip1', 'use luckypotion'],

    async execute(message, args, client) {
        const userId = message.author.id;
        const itemId = args[0]?.toLowerCase();

        if (!itemId) {
            const buffs = getActiveBuffs(userId);
            const embed = new EmbedBuilder()
                .setTitle('🎯 SỬ DỤNG VẬT PHẨM')
                .setDescription('Dùng: `hyui use <item_id>`\n\nCác item có thể dùng:\n`vip1` - Kích hoạt VIP 1 ngày (+5% thắng)\n`luckypotion` - Kích hoạt Bình may mắn (+10% thắng, 1 giờ)')
                .setColor('#ffd700')
                .addFields({
                    name: '✨ Buff đang hoạt động',
                    value: buffs.length > 0 ? buffs.join('\n') : 'Không có buff nào',
                    inline: false
                })
                .setFooter({ text: `${message.author.username} • Khiên bảo vệ tự động hoạt động`, iconURL: message.author.displayAvatarURL() });
            return message.reply({ embeds: [embed] });
        }

        let result;
        let description;
        let color;

        if (itemId === 'vip1') {
            result = activateVip(userId);
            if (!result.success) return message.reply(`❌ ${result.message}`);
            description = `👑 **VIP 1 ngày** đã được kích hoạt!\n⏰ Hiệu lực đến: <t:${Math.floor(result.until / 1000)}:R>\n✨ Hiệu ứng: **+5% xu thắng** trong tất cả game casino`;
            color = '#ffd700';

        } else if (itemId === 'luckypotion') {
            result = activateLuckyPotion(userId);
            if (!result.success) return message.reply(`❌ ${result.message}`);
            description = `🍀 **Bình may mắn** đã được kích hoạt!\n⏰ Hiệu lực đến: <t:${Math.floor(result.until / 1000)}:R>\n✨ Hiệu ứng: **+10% xu thắng** trong 1 giờ`;
            color = '#00ff00';

        } else if (itemId === 'shield') {
            return message.reply('🛡️ **Khiên bảo vệ** tự động hoạt động khi có người cướp bạn, không cần kích hoạt thủ công!');

        } else {
            return message.reply('❌ Item này không thể dùng hoặc không tồn tại!\nCác item có thể dùng: `vip1`, `luckypotion`');
        }

        const embed = new EmbedBuilder()
            .setTitle('✅ KÍCH HOẠT THÀNH CÔNG!')
            .setDescription(description)
            .setColor(color)
            .setThumbnail('https://media.tenor.com/SxJf8n0kV9gAAAAAC/success-check.gif')
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();

        await message.reply({ embeds: [embed] });
    }
};
