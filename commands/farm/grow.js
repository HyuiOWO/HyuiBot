const { EmbedBuilder } = require('discord.js');
const { plantSeed, SEEDS, getFarm } = require('../../utils/farmManager');

module.exports = {
    name: 'grow',
    aliases: ['trong', 'plant'],
    cooldown: 3,
    description: '🌱 Trồng cây vào ô đất',
    usage: '<tên seed> <slot/all>',
    examples: ['grow carrot 0', 'grow potato all', 'grow tomato 2'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const seedId = args[0]?.toLowerCase();
        const slot = args[1]?.toLowerCase();
        
        if (!seedId || !slot) {
            const seedList = Object.keys(SEEDS).map(s => `\`${s}\``).join(', ');
            return message.reply(`❌ Vui lòng nhập tên hạt giống và slot!\n🌱 Hạt giống: ${seedList}\nVí dụ: \`hyui grow carrot 0\` hoặc \`hyui grow potato all\``);
        }
        
        if (!SEEDS[seedId]) {
            return message.reply(`❌ Hạt giống \`${seedId}\` không tồn tại!\nCác loại: ${Object.keys(SEEDS).join(', ')}`);
        }
        
        const result = plantSeed(userId, slot, seedId);
        
        if (!result.success) {
            return message.reply(`❌ ${result.message}`);
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🌱 TRỒNG CÂY THÀNH CÔNG')
            .setColor('#2d5a27')
            .setThumbnail(message.author.displayAvatarURL());
        
        if (result.all) {
            const successList = result.results.filter(r => r.success).map(r => `✅ Ô ${r.slot}: ${r.seed}`).join('\n');
            const failList = result.results.filter(r => !r.success).map(r => `❌ Ô ${r.slot}: ${r.message}`).join('\n');
            
            let description = successList;
            if (failList) description += `\n\n**Thất bại:**\n${failList}`;
            
            embed.setDescription(description);
        } else {
            embed.setDescription(`✅ Đã trồng **${result.seed}** vào ô **${result.slot}**!`);
            
            const seed = SEEDS[seedId];
            embed.addFields(
                { name: '⏳ Thời gian', value: `${seed.growTime / 60000} phút`, inline: true },
                { name: '💧 Tưới nước', value: `Dùng \`hyui water ${slot}\` để giảm 20% thời gian`, inline: false }
            );
        }
        
        embed.setFooter({ text: `Dùng hyui farm để xem trang trại`, iconURL: client.user.displayAvatarURL() });
        
        await message.reply({ embeds: [embed] });
    }
};