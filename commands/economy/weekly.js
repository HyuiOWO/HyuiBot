const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

module.exports = {
    name: 'weekly',
    aliases: ['tuan', 'week'],
    cooldown: 5,
    description: ' Nhn thng hàng tun (7 ngày/ln)',
    examples: ['weekly'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const user = db.getUser(userId);
        
        const lastWeekly = user.last_weekly ? new Date(user.last_weekly) : null;
        const now = new Date();
        const cooldownTime = 7 * 24 * 60 * 60 * 1000;
        
        if (lastWeekly && (now - lastWeekly) < cooldownTime) {
            const remaining = cooldownTime - (now - lastWeekly);
            const days = Math.floor(remaining / (24 * 60 * 60 * 1000));
            const hours = Math.floor((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
            return message.reply(` Bn ã nhn thng tun ri! Quay li sau **${days} ngày ${hours} gi**.`);
        }
        
        const amount = Math.floor(Math.random() * 15001) + 5000;
        
        const newBalance = (user.balance || 1000) + amount;
        db.updateUser(userId, {
            balance: newBalance,
            last_weekly: now.toISOString()
        });
        
        const embed = new EmbedBuilder()
            .setTitle(' THNG HÀNG TUN')
            .setDescription(` Chúc mng! Bn nhn c **${amount.toLocaleString()}** xu!`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/SxJf8n0kV9gAAAAAC/weekly-reward.gif')
            .addFields(
                { name: ' S d mi', value: `${newBalance.toLocaleString()} xu`, inline: false }
            )
            .setFooter({ text: `${message.author.username} • Hn gp li tun sau!`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
    }
};