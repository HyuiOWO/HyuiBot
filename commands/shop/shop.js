const { EmbedBuilder } = require('discord.js');

const SHOP_ITEMS = [
    { id: 'gem', name: '💎 Đá quý', price: 5000, description: 'Đá quý để mua vật phẩm VIP' },
    { id: 'ticket', name: '🎫 Vé quay số', price: 1000, description: 'Dùng để quay thưởng đặc biệt' },
    { id: 'vip1', name: '👑 VIP 1 ngày', price: 20000, description: 'Tăng tỉ lệ thắng 5% trong 1 ngày' },
    { id: 'shield', name: '🛡️ Khiên bảo vệ', price: 3000, description: 'Bảo vệ khỏi bị cướp 1 lần' },
    { id: 'luckypotion', name: '🍀 Bình may mắn', price: 2000, description: 'Tăng 10% tỉ lệ thắng trong 1 giờ' }
];

module.exports = {
    name: 'shop',
    aliases: ['cuahang', 'store'],
    cooldown: 3,
    description: '🏪 Xem cửa hàng Hyui Casino',
    
    async execute(message, args, client) {
        const embed = new EmbedBuilder()
            .setTitle('🏪 CỬA HÀNG HYUI CASINO')
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/cX6x9QKz0Y4AAAAAC/shop.gif')
            .setDescription('Dùng `hyui buy <item>` để mua hàng.\n━━━━━━━━━━━━━━━━━━━━')
            .setFooter({ text: 'Hyui Casino', iconURL: client.user.displayAvatarURL() });
        
        SHOP_ITEMS.forEach(item => {
            embed.addFields({
                name: `${item.name} - ${item.price.toLocaleString()} xu`,
                value: `${item.description}\nID: \`${item.id}\``,
                inline: false
            });
        });
        
        await message.reply({ embeds: [embed] });
    }
};