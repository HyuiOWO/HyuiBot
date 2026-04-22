const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');
const questManager = require('../../utils/questManager');

module.exports = {
    name: 'daily',
    aliases: ['diemdanh', 'ngay'],
    cooldown: 3,
    description: ' Nhn thng hàng ngày (Reset lúc 0h VN)',
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const user = db.getUser(userId);
        
        const now = new Date();
        const vnTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
        
        const today = `${vnTime.getFullYear()}-${String(vnTime.getMonth() + 1).padStart(2, '0')}-${String(vnTime.getDate()).padStart(2, '0')}`;
        
        const lastDailyDate = user.last_daily_date;
        
        // ã nhn hôm nay ri
        if (lastDailyDate === today) {
            const tomorrow = new Date(vnTime);
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(0, 0, 0, 0);
            
            const timeUntilMidnight = tomorrow - vnTime;
            const hours = Math.floor(timeUntilMidnight / (1000 * 60 * 60));
            const minutes = Math.floor((timeUntilMidnight % (1000 * 60 * 60)) / (1000 * 60));
            
            const embed = new EmbedBuilder()
                .setTitle(' Ã NHN DAILY HÔM NAY!')
                .setDescription(`Bn ã nhn daily hôm nay ri!\nHãy quay li sau **${hours}h ${minutes}m** (0h sáng mai)`)
                .setColor('#ff9900')
                .setThumbnail('https://media.tenor.com/TGp0kUuKQ1gAAAAAC/daily-reward.gif')
                .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() });
            
            return message.reply({ embeds: [embed] });
        }
        
        // Tính streak
        const yesterday = new Date(vnTime);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
        
        let streak = user.daily_streak || 0;
        
        if (lastDailyDate === yesterdayStr) {
            streak++;
        } else {
            streak = 1;
        }
        
        // Tính thng
        const base = 500;
        const streakBonus = (streak - 1) * 100;
        const randomBonus = Math.floor(Math.random() * 500);
        const amount = Math.min(base + streakBonus, 2000) + randomBonus;
        
        let totalAmount = amount;
        
        const newBalance = (user.balance || 1000) + totalAmount;
        db.updateUser(userId, {
            balance: newBalance,
            last_daily_date: today,
            daily_streak: streak
        });
        
        // Track nhim v
        questManager.updateProgress(userId, 'daily_streak', 1);
        
        const embed = new EmbedBuilder()
            .setTitle(' IM DANH HÀNG NGÀY')
            .setDescription(`**${message.author.username}** ã im danh thành công!`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/TGp0kUuKQ1gAAAAAC/daily-reward.gif')
            .addFields(
                { name: ' Nhn c', value: `**+${totalAmount.toLocaleString()}** xu`, inline: true },
                { name: ' Streak', value: `**${streak}** ngày`, inline: true },
                { name: ' S d', value: `**${newBalance.toLocaleString()}** xu`, inline: true },
                { name: ' Reset lúc', value: '**0h00 sáng mai (Gi Vit Nam)**', inline: false }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        // Bonus streak c bit
        if (streak === 7) {
            const bonus7Day = 1000;
            totalAmount += bonus7Day;
            db.updateUser(userId, { balance: newBalance + bonus7Day });
            embed.addFields({ name: ' THÀNH TU', value: '**7 NGÀY LIÊN TIP! Nhn thêm 1,000 xu!**', inline: false });
            embed.data.fields[0].value = `**+${totalAmount.toLocaleString()}** xu`;
            embed.data.fields[2].value = `**${(newBalance + bonus7Day).toLocaleString()}** xu`;
        } else if (streak === 30) {
            const bonus30Day = 5000;
            totalAmount += bonus30Day;
            db.updateUser(userId, { balance: newBalance + bonus30Day });
            embed.addFields({ name: ' HUYN THOI', value: '**30 NGÀY LIÊN TIP! Nhn thêm 5,000 xu!**', inline: false });
            embed.data.fields[0].value = `**+${totalAmount.toLocaleString()}** xu`;
            embed.data.fields[2].value = `**${(newBalance + bonus30Day).toLocaleString()}** xu`;
        }
        
        await message.reply({ embeds: [embed] });
        
        if (client.logger) {
            client.logger.logEconomy(message, 'daily', totalAmount, db.getUser(userId).balance);
        }
    }
};
