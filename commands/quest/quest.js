const { EmbedBuilder } = require('discord.js');
const { getFormattedQuests } = require('../../utils/questManager');

module.exports = {
    name: 'quest',
    aliases: ['nhiemvu', 'nv', 'missions'],
    cooldown: 3,
    description: '📋 Xem danh sách nhiệm vụ hàng ngày và hàng tuần',
    usage: '[daily/weekly]',
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const type = args[0]?.toLowerCase() || 'daily';
        
        if (!['daily', 'weekly'].includes(type)) {
            return message.reply('❌ Vui lòng chọn `daily` hoặc `weekly`!\nVí dụ: `hyui quest daily`');
        }
        
        const questData = getFormattedQuests(userId);
        const quests = type === 'daily' ? questData.daily : questData.weekly;
        const completed = type === 'daily' ? questData.dailyCompleted : questData.weeklyCompleted;
        const total = type === 'daily' ? questData.totalDaily : questData.totalWeekly;
        
        const embed = new EmbedBuilder()
            .setTitle(`📋 NHIỆM VỤ ${type === 'daily' ? 'HÀNG NGÀY' : 'HÀNG TUẦN'}`)
            .setDescription(`Hoàn thành **${completed}/${total}** nhiệm vụ\nDùng \`hyui claim <id>\` để nhận thưởng!\n━━━━━━━━━━━━━━━━━━━━`)
            .setColor('#ffd700')
            .setThumbnail(message.author.displayAvatarURL())
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        quests.forEach(quest => {
            let statusText;
            if (quest.claimed) statusText = '✅ Đã nhận';
            else if (quest.completed) statusText = '🎁 Có thể nhận!';
            else statusText = `⏳ ${quest.current}/${quest.target}`;
            
            embed.addFields({
                name: `${quest.status} ${quest.name} [${quest.id}]`,
                value: `📝 ${quest.description}\n📊 ${quest.progressBar} ${Math.floor(quest.percent)}%\n🎯 ${statusText}\n💰 Thưởng: **${quest.reward.toLocaleString()} ${quest.rewardType}**`,
                inline: false
            });
        });
        
        // Thêm hướng dẫn
        embed.addFields({
            name: '💡 Hướng dẫn',
            value: '• Mỗi ngày có 8 nhiệm vụ mới\n• Nhiệm vụ tuần reset vào thứ 2\n• Dùng `hyui claim <id>` để nhận thưởng',
            inline: false
        });
        
        await message.reply({ embeds: [embed] });
    }
};