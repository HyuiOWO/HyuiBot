const { EmbedBuilder } = require('discord.js');
const { getTopFarm, getUserTopFarm } = require('../../utils/topFarmManager');

module.exports = {
    name: 'topfarm',
    aliases: ['topnongsan', 'topcay', 'topf'],
    cooldown: 5,
    description: '🏆 Xem bảng xếp hạng nông sản giá trị nhất',
    usage: '[me]',
    examples: ['topfarm', 'topfarm me'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const showMine = args[0]?.toLowerCase() === 'me';
        
        if (showMine) {
            const userTop = getUserTopFarm(userId, 10);
            
            if (userTop.length === 0) {
                return message.reply('❌ Bạn chưa có nông sản nào trong bảng xếp hạng! Hãy thu hoạch cây trồng đi nào!');
            }
            
            const embed = new EmbedBuilder()
                .setTitle(`🌾 TOP NÔNG SẢN CỦA ${message.author.username.toUpperCase()}`)
                .setColor('#ffd700')
                .setThumbnail(message.author.displayAvatarURL())
                .setFooter({ text: 'Hyui Farm • Thu hoạch nhiều để lên hạng!', iconURL: client.user.displayAvatarURL() })
                .setTimestamp();
            
            let rankText = '';
            userTop.forEach((entry, index) => {
                rankText += `${index + 1}. **${entry.value.toLocaleString()}** xu - ${entry.cropName}\n`;
                rankText += `   └ ⚖️ ${entry.kg}kg ${entry.mutations} ${entry.weatherText}\n`;
            });
            
            embed.setDescription(rankText);
            
            return message.reply({ embeds: [embed] });
        }
        
        // Xem top chung
        const topFarm = getTopFarm(15);
        
        if (topFarm.length === 0) {
            return message.reply('❌ Chưa có nông sản nào được thu hoạch! Hãy là người đầu tiên!');
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🏆 BẢNG XẾP HẠNG NÔNG SẢN GIÁ TRỊ NHẤT')
            .setDescription('Top 15 nông sản có giá trị cao nhất mọi thời đại')
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/YQ0cLZVkOcgAAAAAC/farming-harvest.gif')
            .setFooter({ text: 'Hyui Farm • Chỉ hiển thị 30 ngày gần nhất', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        let rankText = '';
        topFarm.forEach((entry, index) => {
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
            const date = new Date(entry.timestamp).toLocaleDateString('vi-VN');
            
            rankText += `${medal} **${entry.value.toLocaleString()}** xu - ${entry.cropName}\n`;
            rankText += `   └ 👤 ${entry.username} • ⚖️ ${entry.kg}kg ${entry.mutations} ${entry.weatherText} • ${date}\n`;
        });
        
        embed.setDescription(rankText);
        
        // Hiển thị top của người dùng hiện tại
        const userTop = getUserTopFarm(userId, 1);
        if (userTop.length > 0) {
            const best = userTop[0];
            embed.addFields({
                name: '🌱 Nông sản tốt nhất của bạn',
                value: `**${best.value.toLocaleString()}** xu - ${best.cropName} (${best.kg}kg ${best.mutations})`,
                inline: false
            });
        }
        
        await message.reply({ embeds: [embed] });
    }
};