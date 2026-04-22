const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');
const questManager = require('../../utils/questManager');
const { addDragonBall } = require('../../utils/dragonBallManager');

const CRIMES = [
    { name: '💳 Trộm thẻ tín dụng', successRate: 0.4, minReward: 500, maxReward: 2000, minFine: 300, maxFine: 800 },
    { name: '🏦 Cướp tiệm vàng', successRate: 0.3, minReward: 1000, maxReward: 5000, minFine: 500, maxFine: 1500 },
    { name: '🕵️ Hack tài khoản', successRate: 0.35, minReward: 800, maxReward: 3000, minFine: 400, maxFine: 1000 },
    { name: '🚗 Trộm xe', successRate: 0.45, minReward: 400, maxReward: 1500, minFine: 200, maxFine: 600 }
];

module.exports = {
    name: 'crime',
    aliases: ['phamtoi', 'trom'],
    cooldown: 5,
    description: '🦹 Thực hiện phi vụ bất hợp pháp (30 phút/lần)',
    examples: ['crime'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const user = db.getUser(userId);
        
        const lastCrime = user.last_crime ? new Date(user.last_crime) : null;
        const now = new Date();
        const cooldownTime = 30 * 60 * 1000;
        
        if (lastCrime && (now - lastCrime) < cooldownTime) {
            const remaining = cooldownTime - (now - lastCrime);
            const minutes = Math.floor(remaining / 60000);
            return message.reply(`⏳ Cảnh sát đang truy lùng! Ẩn náu thêm **${minutes} phút** nữa!`);
        }
        
        const crime = CRIMES[Math.floor(Math.random() * CRIMES.length)];
        const success = Math.random() < crime.successRate;
        
        let amount = 0;
        let messageText = '';
        let color = '';
        
        if (success) {
            amount = Math.floor(Math.random() * (crime.maxReward - crime.minReward + 1)) + crime.minReward;
            messageText = `✅ Thành công! Bạn ${crime.name} và kiếm được **${amount.toLocaleString()}** xu!`;
            color = '#00ff00';
        } else {
            amount = -(Math.floor(Math.random() * (crime.maxFine - crime.minFine + 1)) + crime.minFine);
            messageText = `❌ Thất bại! Bạn bị bắt khi đang ${crime.name} và bị phạt **${Math.abs(amount).toLocaleString()}** xu!`;
            color = '#ff0000';
        }
        
        const currentBalance = user.balance || 1000;
        let newBalance = currentBalance + amount;
        
        if (newBalance < 0) {
            amount = -currentBalance;
            newBalance = 0;
            messageText += '\n⚠️ Bạn đã mất hết tiền!';
        }
        
        db.updateUser(userId, {
            balance: newBalance,
            last_crime: now.toISOString()
        });
        
        if (success) {
            questManager.updateProgress(userId, 'crime_success', 1);
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🦹 PHẠM TỘI - HYUI CASINO')
            .setDescription(messageText)
            .setColor(color)
            .setThumbnail('https://media.tenor.com/Tz2Z9x8JXoIAAAAAC/robbery-crime.gif')
            .addFields(
                { name: '💰 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false },
                { name: '📊 Tỉ lệ thành công', value: `${Math.round(crime.successRate * 100)}%`, inline: true }
            )
            .setFooter({ text: `${message.author.username} • Quay lại sau 30 phút`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
        
        // 🐉 Ngọc Rồng 4 sao (30% khi thành công)
        if (success && Math.random() < 0.3) {
            const added = addDragonBall(userId, 4);
            if (added) {
                message.channel.send(`${message.author} 🐉 Trong phi vụ phạm tội, bạn tìm thấy **Ngọc Rồng 4 sao**!`);
            }
        }
    }
};