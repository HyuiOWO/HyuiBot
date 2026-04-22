const { EmbedBuilder } = require('discord.js');
const { getUserLevel, getXpNeeded, getProgressBar } = require('../../utils/levelManager');

module.exports = {
    name: 'rank',
    aliases: ['level', 'lv', 'xp'],
    cooldown: 3,
    description: '📊 Xem level và XP của bạn hoặc người khác',
    usage: '[@user]',
    examples: ['rank', 'rank @nguoichoi'],
    
    async execute(message, args, client) {
        const target = message.mentions.users.first() || message.author;
        const userId = target.id;
        
        const userLevel = getUserLevel(userId);
        const xpNeeded = getXpNeeded(userLevel.level);
        const progressBar = getProgressBar(userLevel.xp, xpNeeded);
        const percent = Math.min((userLevel.xp / xpNeeded) * 100, 100).toFixed(1);
        
        const embed = new EmbedBuilder()
            .setTitle(`📊 RANK CỦA ${target.username.toUpperCase()}`)
            .setColor('#ffd700')
            .setThumbnail(target.displayAvatarURL({ dynamic: true }))
            .addFields(
                { name: '🏆 Level', value: `**${userLevel.level}**`, inline: true },
                { name: '✨ XP Hiện tại', value: `**${userLevel.xp}/${xpNeeded}**`, inline: true },
                { name: '📈 Tổng XP', value: `**${userLevel.totalXp.toLocaleString()}**`, inline: true },
                { name: '📊 Tiến độ', value: `${progressBar} **${percent}%**`, inline: false }
            )
            .setFooter({ text: `${target.username} • Hyui Casino`, iconURL: client.user.displayAvatarURL() })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
    }
};