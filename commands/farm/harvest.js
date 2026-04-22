const { EmbedBuilder } = require('discord.js');
const { harvestPlant, SEEDS, MUTATIONS } = require('../../utils/farmManager');
const { getBalance } = require('../../utils/economy');
const { addTopFarm } = require('../../utils/topFarmManager');

module.exports = {
    name: 'harvest',
    aliases: ['thuhoach', 'thu'],
    cooldown: 3,
    description: '🌾 Thu hoạch cây trồng (nhận tiền ngay)',
    usage: '<slot/all>',
    examples: ['harvest 1', 'harvest all'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const slot = args[0]?.toLowerCase();
        
        if (!slot) {
            return message.reply('❌ Vui lòng nhập slot cần thu hoạch!\nVí dụ: `hyui harvest 1` hoặc `hyui harvest all`');
        }
        
        const result = harvestPlant(userId, slot);
        
        if (!result.success) {
            return message.reply(`❌ ${result.message}`);
        }
        
        if (result.all) {
            if (result.harvested.length === 0) {
                return message.reply('❌ Không có cây nào sẵn sàng thu hoạch!');
            }
            
            const embed = new EmbedBuilder()
                .setTitle('🌾 THU HOẠCH TẤT CẢ')
                .setColor('#ffd700')
                .setThumbnail(message.author.displayAvatarURL());
            
            const harvestList = result.harvested.map(h => {
                // Format chi tiết đột biến
                let mutationText = '';
                if (h.mutations && h.mutations.length > 0) {
                    mutationText = h.mutations.map(m => {
                        if (m === 'silver') return '✨ Bạc (x2)';
                        if (m === 'gold') return '👑 Vàng (x3)';
                        if (m === 'rainbow') return '🌈 Cầu Vồng (x5)';
                        return '';
                    }).join(' + ');
                }
                
                // Format thời tiết
                let weatherText = '';
                if (h.weatherMultiplier && h.weatherMultiplier > 1) {
                    weatherText = `🌤️ Thời tiết (x${h.weatherMultiplier})`;
                }
                
                // Tính tổng nhân
                const totalMultiplier = (h.mutations?.reduce((acc, m) => acc * (MUTATIONS[m]?.multiplier || 1), 1) || 1) * (h.weatherMultiplier || 1);
                
                let text = `✅ **Ô ${h.slot}:** ${h.seed}\n`;
                text += `   └ ⚖️ ${h.kg}kg × ${h.baseValue.toLocaleString()} = ${(h.kg * h.baseValue / 10).toFixed(0)} xu\n`;
                
                if (mutationText) {
                    text += `   └ ✨ ${mutationText}\n`;
                }
                
                if (weatherText) {
                    text += `   └ ${weatherText}\n`;
                }
                
                if (totalMultiplier > 1) {
                    text += `   └ 📈 Tổng nhân: **x${totalMultiplier}**\n`;
                }
                
                text += `   └ 💰 **Thành tiền: ${h.finalValue.toLocaleString()} xu**\n`;
                
                // 👉 Thêm vào bảng xếp hạng top farm
                addTopFarm(userId, message.author.username, h.seed, h.finalValue, h.kg, h.mutations || [], h.weatherMultiplier || 1);
                
                return text;
            }).join('\n');
            
            embed.setDescription(harvestList);
            embed.addFields(
                { name: '💰 Tổng thu nhập', value: `**${result.totalValue.toLocaleString()}** xu`, inline: true },
                { name: '📦 Số cây đã thu', value: `${result.harvested.length} cây`, inline: true },
                { name: '💳 Số dư mới', value: `**${getBalance(userId).toLocaleString()}** xu`, inline: true }
            );
            
            return message.reply({ embeds: [embed] });
        }
        
        // Thu hoạch 1 slot
        const h = result;
        
        // Format chi tiết đột biến
        let mutationText = '';
        if (h.mutations && h.mutations.length > 0) {
            mutationText = h.mutations.map(m => {
                if (m === 'silver') return '✨ Bạc (x2)';
                if (m === 'gold') return '👑 Vàng (x3)';
                if (m === 'rainbow') return '🌈 Cầu Vồng (x5)';
                return '';
            }).join(' + ');
        }
        
        // Format thời tiết
        let weatherText = '';
        if (h.weatherMultiplier && h.weatherMultiplier > 1) {
            weatherText = `🌤️ Thời tiết (x${h.weatherMultiplier})`;
        }
        
        // Tính tổng nhân
        const totalMultiplier = (h.mutations?.reduce((acc, m) => acc * (MUTATIONS[m]?.multiplier || 1), 1) || 1) * (h.weatherMultiplier || 1);
        
        // 👉 Thêm vào bảng xếp hạng top farm
        addTopFarm(userId, message.author.username, h.seed, h.finalValue, h.kg, h.mutations || [], h.weatherMultiplier || 1);
        
        const embed = new EmbedBuilder()
            .setTitle('🌾 THU HOẠCH THÀNH CÔNG')
            .setColor('#ffd700')
            .setThumbnail(message.author.displayAvatarURL())
            .setDescription(`✅ Đã thu hoạch ô **${h.slot}**!`)
            .addFields(
                { name: '🌱 Cây trồng', value: h.seed, inline: true },
                { name: '⚖️ Khối lượng', value: `${h.kg} kg`, inline: true },
                { name: '💰 Giá trị', value: `**${h.finalValue.toLocaleString()}** xu`, inline: true }
            );
        
        // Thêm chi tiết tính toán
        let calculationText = `• Giá cơ bản: ${h.kg}kg × ${h.baseValue.toFixed(0)} = ${(h.kg * h.baseValue / 10).toFixed(0)} xu`;
        
        if (mutationText) {
            calculationText += `\n• ${mutationText}`;
        }
        
        if (weatherText) {
            calculationText += `\n• ${weatherText}`;
        }
        
        if (totalMultiplier > 1) {
            calculationText += `\n• Tổng nhân: **x${totalMultiplier}**`;
        }
        
        embed.addFields({ name: '📊 Chi tiết', value: calculationText, inline: false });
        embed.addFields({ name: '💳 Số dư mới', value: `**${getBalance(userId).toLocaleString()}** xu`, inline: true });
        
        await message.reply({ embeds: [embed] });
    }
};