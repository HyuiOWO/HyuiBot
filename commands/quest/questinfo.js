const { EmbedBuilder } = require('discord.js');
const { QUESTS } = require('../../utils/questManager');

module.exports = {
    name: 'questinfo',
    aliases: ['qinfo', 'nvinfo'],
    cooldown: 3,
    description: '📖 Xem chi tiết một nhiệm vụ',
    usage: '<id_nhiem_vu>',
    
    async execute(message, args, client) {
        const questId = args[0];
        
        if (!questId) {
            return message.reply('❌ Vui lòng nhập ID nhiệm vụ!\nVí dụ: `hyui questinfo slots_5`');
        }
        
        // Tìm nhiệm vụ
        let quest = QUESTS.daily.find(q => q.id === questId);
        let type = 'Hàng ngày';
        
        if (!quest) {
            quest = QUESTS.weekly.find(q => q.id === questId);
            type = 'Hàng tuần';
        }
        
        if (!quest) {
            return message.reply('❌ Không tìm thấy nhiệm vụ với ID này!');
        }
        
        const embed = new EmbedBuilder()
            .setTitle(`📖 CHI TIẾT NHIỆM VỤ`)
            .setDescription(`**${quest.name}** (${type})`)
            .setColor('#ffd700')
            .addFields(
                { name: '📝 Mô tả', value: quest.description, inline: false },
                { name: '🎯 Mục tiêu', value: `${quest.target}`, inline: true },
                { name: '🏆 Phần thưởng', value: `${quest.reward.toLocaleString()} ${quest.rewardType}`, inline: true },
                { name: '🆔 ID', value: `\`${quest.id}\``, inline: true }
            )
            .setFooter({ text: 'Hyui Casino • Dùng hyui claim <id> để nhận thưởng', iconURL: client.user.displayAvatarURL() });
        
        await message.reply({ embeds: [embed] });
    }
};