const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

const SHIELD_PRICE = 3000;
const SHIELD_MAX_PER_DAY = 3;
const SHIELD_MAX_OWNED = 3;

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

        // Chỉ có shield đang mở bán
        if (!itemId || itemId !== 'shield') {
            return message.reply([
                '❌ Vật phẩm không tồn tại hoặc đang bảo trì!',
                '✅ Vật phẩm có thể mua: `shield` (Khiên bảo vệ)',
                'Xem cửa hàng: `hyui shop`'
            ].join('\n'));
        }

        if (quantity < 1 || quantity > SHIELD_MAX_PER_DAY) {
            return message.reply(`❌ Số lượng phải từ 1 đến ${SHIELD_MAX_PER_DAY}!`);
        }

        const user = await db.getUserAsync(userId);
        const inv = await db.getInventory(userId);
        const shieldOwned = inv['shield'] || 0;

        // Kiểm tra max túi đồ
        if (shieldOwned >= SHIELD_MAX_OWNED) {
            return message.reply(`❌ Túi đồ đã đầy khiên! Bạn đang có **${shieldOwned}/${SHIELD_MAX_OWNED}** khiên.\nDùng khiên bằng cách để người khác cướp bạn hoặc đợi đến khi bị cướp.`);
        }

        // Kiểm tra giới hạn mua hôm nay
        const todayStr = new Date().toISOString().slice(0, 10);
        const boughtToday = (user.shield_bought_date === todayStr) ? (user.shield_bought_today || 0) : 0;
        const canBuyMore = SHIELD_MAX_PER_DAY - boughtToday;

        if (canBuyMore <= 0) {
            return message.reply(`❌ Bạn đã mua đủ **${SHIELD_MAX_PER_DAY} khiên** hôm nay rồi! Quay lại vào ngày mai nhé.`);
        }

        // Tính số lượng thực sự có thể mua
        const maxCanBuy = Math.min(quantity, canBuyMore, SHIELD_MAX_OWNED - shieldOwned);
        if (maxCanBuy <= 0) {
            return message.reply(`❌ Bạn không thể mua thêm khiên!\n📦 Trong túi: **${shieldOwned}/${SHIELD_MAX_OWNED}**\n🛒 Đã mua hôm nay: **${boughtToday}/${SHIELD_MAX_PER_DAY}**`);
        }

        const totalPrice = SHIELD_PRICE * maxCanBuy;

        if ((user.balance || 0) < totalPrice) {
            return message.reply(`❌ Bạn không đủ tiền! Cần **${totalPrice.toLocaleString()}** xu, bạn có **${(user.balance || 0).toLocaleString()}** xu`);
        }

        // Trừ tiền và cập nhật
        const newBalance = (user.balance || 0) - totalPrice;
        const newShieldCount = shieldOwned + maxCanBuy;
        const newBoughtToday = boughtToday + maxCanBuy;

        await db.updateUser(userId, {
            balance: newBalance,
            shield_bought_today: newBoughtToday,
            shield_bought_date: todayStr
        });
        await db.updateInventory(userId, 'shield', newShieldCount);

        const embed = new EmbedBuilder()
            .setTitle('🛒 MUA HÀNG THÀNH CÔNG')
            .setDescription(`✅ Bạn đã mua **${maxCanBuy}x 🛡️ Khiên Bảo Vệ**!\nKhiên tự động hoạt động khi có người cướp bạn.`)
            .setColor('#00ff00')
            .setThumbnail('https://media.tenor.com/l0K4D7H_Y9oAAAAAC/shopping-buy.gif')
            .addFields(
                { name: '💰 Tổng tiền', value: `${totalPrice.toLocaleString()} xu`, inline: true },
                { name: '💳 Số dư còn lại', value: `${newBalance.toLocaleString()} xu`, inline: true },
                { name: '📦 Khiên trong túi', value: `**${newShieldCount}/${SHIELD_MAX_OWNED}**`, inline: true },
                { name: '🛒 Đã mua hôm nay', value: `**${newBoughtToday}/${SHIELD_MAX_PER_DAY}** (còn lại: ${SHIELD_MAX_PER_DAY - newBoughtToday})`, inline: false }
            )
            .setFooter({ text: `${message.author.username} • Cảm ơn đã mua hàng!`, iconURL: message.author.displayAvatarURL() });

        await message.reply({ embeds: [embed] });
    }
};
