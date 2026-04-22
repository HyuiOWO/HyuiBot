const { EmbedBuilder } = require('discord.js');
const { getTodayTopChatters, getTodayTotalMessages, getTodayTotalChatters } = require('../../utils/chatLogger');

module.exports = {
    name: 'topchat',
    aliases: ['topchatter', 'nhieuchuyennhat'],
    cooldown: 10,
    description: '🏆 Xem bảng xếp hạng người nhiều chuyện nhất hôm nay',
    
    async execute(message, args, client) {
        const topChatters = getTodayTopChatters(15);
        const totalMessages = getTodayTotalMessages();
        const totalChatters = getTodayTotalChatters();
        
        const embed = new EmbedBuilder()
            .setTitle('🏆 TOP NGƯỜI NHIỀU CHUYỆN NHẤT HÔM NAY')
            .setDescription(`📊 Tổng tin nhắn: **${totalMessages.toLocaleString()}**\n👥 Tổng người chat: **${totalChatters}**\n━━━━━━━━━━━━━━━━━━━━`)
            .setColor('#ff69b4')
            .setThumbnail('https://media.tenor.com/Sv5BmE2LU4QAAAAAC/leaderboard-rank.gif')
            .setFooter({ text: `Hyui Casino • Reset lúc 00:00`, iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        if (topChatters.length === 0) {
            embed.addFields({ name: '😴 Hôm nay chưa có ai chat!', value: 'Hãy là người đầu tiên chat hôm nay!', inline: false });
        } else {
            let rankText = '';
            
            topChatters.forEach((user, index) => {
                const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
                const percent = totalMessages > 0 ? ((user.count / totalMessages) * 100).toFixed(1) : '0.0';
                
                rankText += `${medal} **${user.username}**: ${user.count.toLocaleString()} tin (${percent}%)\n`;
            });
            
            embed.addFields({ name: '📋 Top 15', value: rankText, inline: false });
            
            // Hiển thị thông tin của người dùng hiện tại
            const currentUser = topChatters.find(u => u.userId === message.author.id);
            if (currentUser) {
                const rank = topChatters.findIndex(u => u.userId === message.author.id) + 1;
                embed.addFields({
                    name: '📊 Của bạn',
                    value: `Hạng **#${rank}** với **${currentUser.count.toLocaleString()}** tin nhắn`,
                    inline: false
                });
            }
        }
        
        // Thêm phần thưởng
        embed.addFields({
            name: '🎁 Phần thưởng hàng ngày',
            value: '• **Top 1**: +5,000 xu\n• **Top 2**: +3,000 xu\n• **Top 3**: +2,000 xu\n• **Top 4-10**: +1,000 xu',
            inline: false
        });
        
        await message.reply({ embeds: [embed] });
    }
};