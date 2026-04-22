const { EmbedBuilder } = require('discord.js');
const { getTopLevels } = require('../../utils/levelManager');

module.exports = {
    name: 'toprank',
    aliases: ['toplevel', 'toplv', 'bxhlv'],
    cooldown: 10,
    description: '🏆 Xem bảng xếp hạng level cao nhất',
    examples: ['toprank'],
    
    async execute(message, args, client) {
        const topLevels = getTopLevels(10);
        
        if (topLevels.length === 0) {
            return message.reply('❌ Chưa có dữ liệu level! Hãy chat để lên level nhé!');
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🏆 TOP 10 LEVEL CAO NHẤT')
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/Sv5BmE2LU4QAAAAAC/leaderboard-rank.gif')
            .setFooter({ text: 'Hyui Casino • Chat nhiều để lên hạng!', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        let description = '';
        for (let i = 0; i < topLevels.length; i++) {
            const user = await client.users.fetch(topLevels[i].userId).catch(() => null);
            const name = user ? user.username : `Unknown`;
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
            
            description += `${medal} **${name}** - Level ${topLevels[i].level} (${topLevels[i].totalXp.toLocaleString()} XP)\n`;
        }
        
        embed.setDescription(description);
        
        await message.reply({ embeds: [embed] });
    }
};