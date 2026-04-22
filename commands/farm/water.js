const { EmbedBuilder } = require('discord.js');
const { waterPlant, getFarm } = require('../../utils/farmManager');

module.exports = {
    name: 'water',
    aliases: ['tuoi', 'tuoinuoc'],
    cooldown: 3,
    description: '💧 Tưới nước cho cây trồng',
    usage: '<slot/all>',
    examples: ['water 0', 'water all'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const slot = args[0]?.toLowerCase();
        
        if (!slot) {
            return message.reply('❌ Vui lòng nhập slot cần tưới!\nVí dụ: `hyui water 0` hoặc `hyui water all`');
        }
        
        const farm = getFarm(userId);
        
        // Kiểm tra bình tưới
        if ((farm.inventory.watering_cans || 0) < 1) {
            return message.reply('❌ Bạn không có bình tưới! Hãy mua ở `hyui shopfarm buy watering_can`');
        }
        
        const result = waterPlant(userId, slot);
        
        if (!result.success) {
            return message.reply(`❌ ${result.message}`);
        }
        
        const embed = new EmbedBuilder()
            .setTitle('💧 TƯỚI NƯỚC THÀNH CÔNG')
            .setColor('#4a90d9')
            .setThumbnail(message.author.displayAvatarURL());
        
        if (result.all) {
            const successList = result.results.filter(r => r.success).map(r => `✅ Ô ${r.slot} đã được tưới`);
            const failList = result.results.filter(r => !r.success).map(r => `❌ Ô ${r.slot}: ${r.message}`).join('\n');
            
            let description = successList.join('\n');
            if (failList) description += `\n\n**Không thể tưới:**\n${failList}`;
            
            embed.setDescription(description);
        } else {
            embed.setDescription(`✅ Đã tưới nước cho ô **${result.slot}**!\n⏱️ Thời gian sinh trưởng giảm **20%**!`);
        }
        
        const remainingCans = farm.inventory.watering_cans - 1;
        embed.addFields({ name: '💧 Bình tưới còn lại', value: `${remainingCans} bình`, inline: true });
        embed.setFooter({ text: `Dùng hyui farm để xem trang trại`, iconURL: client.user.displayAvatarURL() });
        
        await message.reply({ embeds: [embed] });
    }
};