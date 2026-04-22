const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getFarm, SEEDS, WEATHERS, formatTime, DEFAULT_MUTATIONS, WEATHER_MUTATIONS } = require('../../utils/farmManager');

module.exports = {
    name: 'farm',
    aliases: ['nongtrai', 'trangtrai'],
    cooldown: 3,
    description: '🌾 Xem trang trại của bạn',
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const farm = getFarm(userId);
        const weather = WEATHERS[farm.weather];
        
        const embed = new EmbedBuilder()
            .setTitle(`🌾 TRANG TRẠI CỦA ${message.author.username.toUpperCase()}`)
            .setColor('#2d5a27')
            .setThumbnail(message.author.displayAvatarURL())
            .setFooter({ text: `Hyui Farm • Dùng hyui shopfarm để mua`, iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        // Hiển thị thời tiết
        const timeLeft = farm.weatherUntil ? formatTime(farm.weatherUntil - Date.now()) : '???';
        let weatherText = `${weather.emoji} **${weather.name}**`;
        if (weather.weatherMutation) {
            const mut = WEATHER_MUTATIONS[weather.weatherMutation.type];
            weatherText += `\n🎲 Cơ hội nhận ${mut.emoji} ${mut.name}: **${(weather.weatherMutation.chance * 100).toFixed(0)}%**`;
        } else {
            weatherText += `\n🎲 Không có đột biến thời tiết`;
        }
        weatherText += `\n⏳ Còn: ${timeLeft}`;
        
        embed.addFields({
            name: '🌤️ **THỜI TIẾT**',
            value: weatherText,
            inline: false
        });
        
        // Hiển thị các ô đất (slot bắt đầu từ 1)
        let plotsText = '';
        for (let i = 1; i <= farm.slots; i++) {
            const plot = farm.plots[i];
            
            if (!plot || plot.harvested) {
                plotsText += `🟫 **Ô ${i}:** Trống\n\n`;
            } else {
                const seed = SEEDS[plot.seed];
                const progressBar = getProgressBar(plot.growPercent || 0);
                
                if (plot.ready) {
                    plotsText += `✅ **Ô ${i}:** ${seed.name}\n`;
                    plotsText += `⚖️ ${plot.kg}kg `;
                    
                    // Hiển thị đột biến mặc định
                    if (plot.defaultMutation) {
                        const mut = DEFAULT_MUTATIONS[plot.defaultMutation];
                        if (mut) plotsText += `${mut.emoji} `;
                    }
                    
                    // Hiển thị đột biến thời tiết
                    if (plot.weatherMutation) {
                        const mut = WEATHER_MUTATIONS[plot.weatherMutation];
                        if (mut) plotsText += `${mut.emoji} `;
                    }
                    
                    plotsText += `**SẴN SÀNG!**\n\n`;
                } else {
                    const elapsed = Date.now() - plot.plantedAt;
                    let growTime = seed.growTime;
                    if (plot.watered) growTime *= 0.8;
                    const remaining = growTime - elapsed;
                    
                    plotsText += `🌱 **Ô ${i}:** ${seed.name}`;
                    if (plot.watered) {
                        plotsText += ` 💧 (Đã tưới)`;
                    }
                    plotsText += `\n`;
                    plotsText += `${progressBar} ${(plot.growPercent || 0).toFixed(1)}%\n`;
                    plotsText += `⏳ Còn: ${formatTime(remaining)}\n\n`;
                }
            }
        }
        
        embed.setDescription(plotsText || '🟫 **Chưa có ô đất nào!**\nDùng `hyui shopfarm buy slot` để mua thêm!');
        
        // Thông tin inventory
        const seedsList = Object.entries(farm.inventory.seeds || {})
            .map(([id, qty]) => `🌱 ${SEEDS[id]?.name || id}: ${qty}`).join('\n') || 'Trống';
        
        embed.addFields(
            { name: '🌱 **Kho Hạt Giống**', value: seedsList, inline: true },
            { name: '💧 **Bình Tưới**', value: `${farm.inventory.watering_cans || 0} bình`, inline: true },
            { name: '🟫 **Ô Đất**', value: `${farm.slots} ô`, inline: true }
        );
        
        // Hàng nút
        const row1 = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('farm_grow').setLabel('🌱 Trồng').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId('farm_water').setLabel('💧 Tưới').setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId('farm_harvest').setLabel('🌾 Thu Hoạch').setStyle(ButtonStyle.Success)
        );
        
        const row2 = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('farm_shop').setLabel('🛒 Shop Farm').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('farm_refresh').setLabel('🔄 Làm Mới').setStyle(ButtonStyle.Secondary)
        );
        
        const reply = await message.reply({ embeds: [embed], components: [row1, row2] });
        
        const filter = i => i.user.id === message.author.id;
        const collector = reply.createMessageComponentCollector({ filter, time: 120000 });
        
        collector.on('collect', async i => {
            if (i.customId === 'farm_grow') {
                const seedList = Object.keys(SEEDS).map(s => `\`${s}\``).join(', ');
                await i.reply({ 
                    content: `🌱 **Hướng dẫn trồng cây:**\nDùng lệnh: \`hyui grow <tên seed> <slot/all>\`\n\n📋 **Hạt giống:** ${seedList}\n\n💡 **Ví dụ:**\n\`hyui grow carrot 1\` - Trồng cà rốt vào ô 1\n\`hyui grow potato all\` - Trồng khoai tây tất cả các ô`, 
                    ephemeral: true 
                });
            }
            if (i.customId === 'farm_water') {
                await i.reply({ 
                    content: `💧 **Hướng dẫn tưới nước:**\nDùng lệnh: \`hyui water <slot/all>\`\n\n💡 **Ví dụ:**\n\`hyui water 1\` - Tưới ô 1\n\`hyui water all\` - Tưới tất cả các ô có thể\n\n⚠️ Mỗi cây chỉ tưới được 1 lần, giảm 20% thời gian!`, 
                    ephemeral: true 
                });
            }
            if (i.customId === 'farm_harvest') {
                await i.reply({ 
                    content: `🌾 **Hướng dẫn thu hoạch:**\nDùng lệnh: \`hyui harvest <slot/all>\`\n\n💡 **Ví dụ:**\n\`hyui harvest 1\` - Thu hoạch ô 1\n\`hyui harvest all\` - Thu hoạch tất cả các ô sẵn sàng\n\n💰 Thu hoạch sẽ nhận tiền ngay!`, 
                    ephemeral: true 
                });
            }
            if (i.customId === 'farm_shop') {
                await i.reply({ content: `🛒 Dùng lệnh: \`hyui shopfarm\` để mở cửa hàng!`, ephemeral: true });
            }
            if (i.customId === 'farm_refresh') {
                await i.deferUpdate();
                collector.stop();
                await this.execute(message, args, client);
            }
        });
        
        collector.on('end', async () => {
            // Không disable nút để giữ giao diện
        });
    }
};

// Hàm tạo thanh tiến độ
function getProgressBar(percent) {
    const filled = Math.floor(percent / 10);
    const empty = 10 - filled;
    return '🟩'.repeat(filled) + '⬛'.repeat(empty);
}