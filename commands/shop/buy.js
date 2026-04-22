const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

const SHOP_ITEMS = {
    'gem': { name: '💎 Đá quý', price: 5000 },
    'ticket': { name: '🎫 Vé quay số', price: 1000 },
    'vip1': { name: '👑 VIP 1 ngày', price: 20000 },
    'shield': { name: '🛡️ Khiên bảo vệ', price: 3000 },
    'luckypotion': { name: '🍀 Bình may mắn', price: 2000 }
};

module.exports = {
    name: 'buy',
    aliases: ['mua'],
    cooldown: 3,
    description: '🛒 Mua vật phẩm từ cửa hàng',
    usage: '<item_id> [số lượng]',
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const itemId = args[0]?.toLowerCase();
        const quantity = parseInt(args[1]) || 1;
        
        if (!itemId || !SHOP_ITEMS[itemId]) {
            const items = Object.keys(SHOP_ITEMS).map(k => `\`${k}\``).join(', ');
            return message.reply(`❌ Vật phẩm không tồn tại! Các item có sẵn: ${items}\nVí dụ: \`hyui buy gem 2\``);
        }
        
        if (quantity < 1 || quantity > 100) {
            return message.reply('❌ Số lượng phải từ 1 đến 100!');
        }
        
        const item = SHOP_ITEMS[itemId];
        const totalPrice = item.price * quantity;
        
        const user = db.getUser(userId);
        
        if ((user.balance || 0) < totalPrice) {
            return message.reply(`❌ Bạn không đủ tiền! Cần **${totalPrice.toLocaleString()}** xu, bạn có **${(user.balance || 0).toLocaleString()}** xu`);
        }
        
        // Trừ tiền
        db.updateUser(userId, { balance: user.balance - totalPrice });
        
        // Thêm vào inventory
        const inventory = db.getInventory(userId);
        const currentQty = inventory[itemId] || 0;
        db.updateInventory(userId, itemId, currentQty + quantity);
        
        const embed = new EmbedBuilder()
            .setTitle('🛒 MUA HÀNG THÀNH CÔNG')
            .setDescription(`✅ Bạn đã mua **${quantity}x ${item.name}**`)
            .setColor('#00ff00')
            .setThumbnail('https://media.tenor.com/l0K4D7H_Y9oAAAAAC/shopping-buy.gif')
            .addFields(
                { name: '💰 Tổng tiền', value: `${totalPrice.toLocaleString()} xu`, inline: true },
                { name: '📦 Số lượng hiện có', value: `${currentQty + quantity}`, inline: true },
                { name: '💳 Số dư còn lại', value: `${(user.balance - totalPrice).toLocaleString()} xu`, inline: false }
            )
            .setFooter({ text: `${message.author.username} • Cảm ơn đã mua hàng!`, iconURL: message.author.displayAvatarURL() });
        
        await message.reply({ embeds: [embed] });
    }
};