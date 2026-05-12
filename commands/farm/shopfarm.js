const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { SEEDS, SHOP_PRICES, addSeedToInventory, buySlot, buyWateringCan } = require('../../utils/farmManager');
const { getBalance, updateBalance } = require('../../utils/economy');
const { FarmStock } = require('../../database/mongodb');

const STOCK_CONFIG = {
    resetInterval: 30 * 60 * 1000,
    maxStockPerItem: 10,
    minStockPerItem: 2
};

// ==================== QUẢN LÝ STOCK (MongoDB) ====================
async function getStock() {
    let stock = await FarmStock.findById('global');
    const now = Date.now();
    if (!stock || !stock.lastReset || now - stock.lastReset > STOCK_CONFIG.resetInterval) {
        return resetStock();
    }
    // Chuyển Map -> object
    const items = {};
    if (stock.items) for (const [k, v] of stock.items) items[k] = v;
    return { lastReset: stock.lastReset, items };
}

async function resetStock() {
    const items = new Map();
    for (const seedId of Object.keys(SEEDS)) {
        const quantity = Math.floor(Math.random() * (STOCK_CONFIG.maxStockPerItem - STOCK_CONFIG.minStockPerItem + 1)) + STOCK_CONFIG.minStockPerItem;
        items.set(seedId, { quantity, maxQuantity: quantity });
    }
    await FarmStock.findByIdAndUpdate('global', { _id: 'global', lastReset: Date.now(), items }, { upsert: true });
    // Trả về dạng object thường
    const itemsObj = {};
    for (const [k, v] of items) itemsObj[k] = v;
    return { lastReset: Date.now(), items: itemsObj };
}

async function buyFromStock(seedId, quantity) {
    const stock = await FarmStock.findById('global');
    if (!stock?.items?.get(seedId)) return { success: false, message: 'Hạt giống không tồn tại trong shop!' };
    const item = stock.items.get(seedId);
    if (item.quantity < quantity) return { success: false, message: `Chỉ còn ${item.quantity} hạt giống!` };
    item.quantity -= quantity;
    stock.items.set(seedId, item);
    await stock.save();
    return { success: true, remaining: item.quantity };
}

// ==================== LỆNH SHOPFARM ====================
module.exports = {
    name: 'shopfarm',
    aliases: ['cuahangfarm', 'farmstore', 'shopnongtrai'],
    cooldown: 3,
    description: '🛒 Xem cửa hàng nông trại',
    usage: '<buy> <item> [số lượng]',
    examples: ['shopfarm', 'shopfarm buy carrot 5', 'shopfarm buy slot', 'shopfarm buy watering_can 3'],

    async execute(message, args, client) {
        const userId = message.author.id;
        const action = args[0]?.toLowerCase();

        // 👉 MUA HÀNG
        if (action === 'buy') {
            const item = args[1]?.toLowerCase();
            const quantity = parseInt(args[2]) || 1;
            if (!item) return message.reply('❌ Vui lòng nhập tên vật phẩm!');

            let cost = 0;
            try {
                if (item === 'slot') {
                    // ✅ Kiểm tra balance trước
                    const balance = await getBalance(userId); // ✅ await
                    cost = SHOP_PRICES.slot;
                    if (balance < cost) return message.reply(`❌ Bạn không đủ xu! Cần **${cost.toLocaleString()}** xu, bạn có **${balance.toLocaleString()}** xu`);
                    await updateBalance(userId, -cost); // ✅ await
                    const result = await buySlot(userId); // ✅ await
                    if (!result.success) { await updateBalance(userId, cost); return message.reply(`❌ ${result.message}`); }

                } else if (item === 'watering_can' || item === 'water') {
                    const balance = await getBalance(userId); // ✅ await
                    cost = SHOP_PRICES.watering_can * quantity;
                    if (balance < cost) return message.reply(`❌ Bạn không đủ xu! Cần **${cost.toLocaleString()}** xu, bạn có **${balance.toLocaleString()}** xu`);
                    await updateBalance(userId, -cost); // ✅ await
                    const result = await buyWateringCan(userId, quantity); // ✅ await
                    if (!result.success) { await updateBalance(userId, cost); return message.reply(`❌ ${result.message}`); }

                } else if (SEEDS[item]) {
                    const balance = await getBalance(userId); // ✅ await
                    cost = SEEDS[item].price * quantity;
                    if (balance < cost) return message.reply(`❌ Bạn không đủ xu! Cần **${cost.toLocaleString()}** xu, bạn có **${balance.toLocaleString()}** xu`);
                    const stockResult = await buyFromStock(item, quantity); // ✅ await
                    if (!stockResult.success) return message.reply(`❌ ${stockResult.message}`);
                    await updateBalance(userId, -cost); // ✅ await
                    await addSeedToInventory(userId, item, quantity); // ✅ await

                } else {
                    const seedList = Object.keys(SEEDS).join(', ');
                    return message.reply(`❌ Vật phẩm không tồn tại!\n🌱 Hạt giống: ${seedList}\n🔧 Khác: slot, watering_can`);
                }

                const newBalance = await getBalance(userId); // ✅ await
                const embed = new EmbedBuilder()
                    .setTitle('✅ MUA THÀNH CÔNG')
                    .setColor('#00ff00')
                    .addFields(
                        { name: '🛒 Vật phẩm', value: item, inline: true },
                        { name: '📦 Số lượng', value: `${quantity}`, inline: true },
                        { name: '💰 Tổng tiền', value: `${cost.toLocaleString()} xu`, inline: true },
                        { name: '💳 Số dư còn lại', value: `${newBalance.toLocaleString()} xu`, inline: false }
                    );
                return message.reply({ embeds: [embed] });
            } catch (err) {
                console.error('Lỗi khi mua hàng:', err);
                return message.reply('❌ Đã xảy ra lỗi khi mua hàng, vui lòng thử lại.');
            }
        }

        // 👉 XEM CỬA HÀNG
        try {
            const stock = await getStock(); // ✅ await
            const now = Date.now();
            const timeUntilReset = (stock.lastReset + STOCK_CONFIG.resetInterval) - now;
            const resetTime = formatTime(timeUntilReset);

            const embed = new EmbedBuilder()
                .setTitle('🛒 CỬA HÀNG NÔNG TRẠI - HYUI FARM')
                .setDescription(`Dùng \`hyui shopfarm buy <tên> [số lượng]\` để mua\n━━━━━━━━━━━━━━━━━━━━`)
                .setColor('#ffd700')
                .setThumbnail(client.user.displayAvatarURL())
                .setFooter({ text: `Hyui Farm • Reset stock sau: ${resetTime}`, iconURL: client.user.displayAvatarURL() })
                .setTimestamp();

            let seedList = '';
            for (const [id, seed] of Object.entries(SEEDS)) {
                const stockItem = stock.items[id] || { quantity: 0, maxQuantity: STOCK_CONFIG.maxStockPerItem };
                const stockQuantity = stockItem.quantity;
                const maxStock = stockItem.maxQuantity;
                const stockBar = getStockBar(stockQuantity, maxStock);

                if (stockQuantity > 0) {
                    seedList += `${seed.name} (\`${id}\`): **${seed.price.toLocaleString()}** xu\n`;
                    seedList += `  ${stockBar} **${stockQuantity}/${maxStock}** còn lại\n`;
                    seedList += `  ⏳ ${seed.growTime / 60000} phút | 📦 ~${seed.baseSell} xu\n`;
                } else {
                    seedList += `${seed.name} (\`${id}\`): **${seed.price.toLocaleString()}** xu\n`;
                    seedList += `  ❌ **HẾT HÀNG**\n`;
                    seedList += `  ⏳ ${seed.growTime / 60000} phút | 📦 ~${seed.baseSell} xu\n`;
                }
            }

            // Chia nhỏ field để không vượt quá 1024 ký tự
            const seedLines = seedList.split('\n').filter(line => line.trim() !== '');
            const chunkSize = 5;
            for (let i = 0; i < seedLines.length; i += chunkSize) {
                const chunk = seedLines.slice(i, i + chunkSize).join('\n');
                embed.addFields({
                    name: i === 0 ? '🌱 HẠT GIỐNG (Có giới hạn)' : '🌱 (tiếp theo)',
                    value: chunk,
                    inline: false
                });
            }

            embed.addFields({
                name: '🔧 VẬT PHẨM KHÁC (Không giới hạn)',
                value: `💧 **Bình Tưới** (\`watering_can\`): **${SHOP_PRICES.watering_can}** xu\n  ⏱️ Giảm 20% thời gian | ∞ còn lại\n\n🟫 **Slot Đất** (\`slot\`): **${SHOP_PRICES.slot.toLocaleString()}** xu\n  ➕ Tăng thêm 1 ô trồng | ∞ còn lại`,
                inline: false
            });

            embed.addFields({
                name: '⏰ THÔNG TIN RESET STOCK',
                value: `🔄 Reset sau: **${resetTime}**\n📊 Mỗi loại có **${STOCK_CONFIG.minStockPerItem}-${STOCK_CONFIG.maxStockPerItem}** hạt mỗi lần`,
                inline: false
            });

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('shop_refresh').setLabel('🔄 Làm Mới').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('shop_farm').setLabel('🌾 Xem Farm').setStyle(ButtonStyle.Primary)
            );

            const reply = await message.reply({ embeds: [embed], components: [row] });

            const filter = i => i.user.id === message.author.id;
            const collector = reply.createMessageComponentCollector({ filter, time: 60000 });

            collector.on('collect', async i => {
                if (i.customId === 'shop_refresh') {
                    await i.deferUpdate();
                    collector.stop();
                    await this.execute(message, [], client);
                }
                if (i.customId === 'shop_farm') {
                    await i.reply({ content: '🌾 Dùng lệnh: `hyui farm` để xem trang trại của bạn!', ephemeral: true });
                }
            });

        } catch (err) {
            console.error('Lỗi hiển thị shop:', err);
            return message.reply('❌ Không thể tải cửa hàng, vui lòng thử lại sau.');
        }
    }
};

// ==================== HELPER FUNCTIONS ====================
function getStockBar(current, max) {
    if (max === 0) return '⚪'.repeat(10);
    const percent = current / max;
    const filled = Math.floor(percent * 10);
    const empty = 10 - filled;
    if (percent > 0.7) return '🟢'.repeat(filled) + '⚪'.repeat(empty);
    if (percent > 0.3) return '🟡'.repeat(filled) + '⚪'.repeat(empty);
    return '🔴'.repeat(filled) + '⚪'.repeat(empty);
}

function formatTime(ms) {
    if (ms <= 0) return 'Đang reset...';
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
}
