const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

module.exports = {
    name: 'top',
    aliases: ['rank', 'bxh', 'leaderboard'],
    cooldown: 10,
    description: '🏆 Xem bảng xếp hạng người giàu nhất',
    
    async execute(message, args, client) {
        const allUsers = db.getAllUsers();
        
        const sorted = Object.entries(allUsers)
            .map(([id, data]) => ({ id, balance: data.balance || 0 }))
            .sort((a, b) => b.balance - a.balance)
            .slice(0, 10);
        
        const embed = new EmbedBuilder()
            .setTitle('🏆 TOP 10 ĐẠI GIA - HYUI CASINO')
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/Sv5BmE2LU4QAAAAAC/leaderboard-rank.gif')
            .setFooter({ text: 'Hyui Casino', iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        if (sorted.length === 0) {
            embed.setDescription('❌ Chưa có dữ liệu! Hãy chơi game để lên hạng.');
        } else {
            let description = '';
            for (let i = 0; i < sorted.length; i++) {
                const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
                const user = await client.users.fetch(sorted[i].id).catch(() => null);
                const name = user ? user.username : `Unknown`;
                description += `${medal} **${name}**: ${sorted[i].balance.toLocaleString()} xu\n`;
            }
            embed.setDescription(description);
        }
        
        await message.reply({ embeds: [embed] });
    }
};