const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

const ITEM_NAMES = {
    'gem': '💎 Đá quý',
    'ticket': '🎫 Vé quay số',
    'vip1': '👑 VIP 1 ngày',
    'shield': '🛡️ Khiên bảo vệ',
    'luckypotion': '🍀 Bình may mắn'
};

module.exports = {
    name: 'inventory',
    aliases: ['inv', 'tuid', 'bag'],
    cooldown: 3,
    description: '🎒 Xem túi đồ của bạn',
    
    async execute(message, args, client) {
        const target = message.mentions.users.first() || message.author;
        const userId = target.id;
        const inventory = db.getInventory(userId);
        
        const embed = new EmbedBuilder()
            .setTitle(`🎒 TÚI ĐỒ CỦA ${target.username.toUpperCase()}`)
            .setColor('#ffd700')
            .setThumbnail(target.displayAvatarURL())
            .setFooter({ text: 'Hyui Casino', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        const items = Object.entries(inventory);
        
        if (items.length === 0) {
            embed.setDescription('❌ Túi đồ trống! Hãy mua vật phẩm bằng lệnh `hyui shop`.');
        } else {
            let description = '';
            for (const [itemId, quantity] of items) {
                const name = ITEM_NAMES[itemId] || itemId;
                description += `${name}: **${quantity}**\n`;
            }
            embed.setDescription(description);
        }
        
        await message.reply({ embeds: [embed] });
    }
};