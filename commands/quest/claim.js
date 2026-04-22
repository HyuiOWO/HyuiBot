const { EmbedBuilder } = require('discord.js');
const { claimQuest, QUESTS } = require('../../utils/questManager');
const { updateBalance } = require('../../utils/economy');

module.exports = {
    name: 'claim',
    aliases: ['nhanthuong', 'nhan'],
    cooldown: 3,
    description: '🎁 Nhận thưởng nhiệm vụ đã hoàn thành',
    usage: '<id_nhiem_vu> [daily/weekly]',
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const questId = args[0];
        let type = args[1]?.toLowerCase() || 'daily';
        
        if (!questId) {
            return message.reply('❌ Vui lòng nhập ID nhiệm vụ!\nVí dụ: `hyui claim slots_5`');
        }
        
        if (!['daily', 'weekly'].includes(type)) {
            type = 'daily';
        }
        
        const result = claimQuest(userId, questId, type);
        
        if (!result.success) {
            return message.reply(`❌ ${result.message}`);
        }
        
        // Cộng thưởng
        if (result.rewardType === 'xu') {
            updateBalance(userId, result.reward);
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🎁 NHẬN THƯỞNG THÀNH CÔNG!')
            .setDescription(`✅ ${result.message}`)
            .setColor('#00ff00')
            .setThumbnail('https://media.tenor.com/SxJf8n0kV9gAAAAAC/success-check.gif')
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
    }
};