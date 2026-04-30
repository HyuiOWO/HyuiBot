const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');
const questManager = require('../../utils/questManager');
const { addDragonBall } = require('../../utils/dragonBallManager');

const CRIMES = [
    { name: '💳 Trộm thẻ tín dụng', successRate: 0.4,  minReward: 500,  maxReward: 2000, minFine: 300, maxFine: 800  },
    { name: '🏦 Cướp tiệm vàng',    successRate: 0.3,  minReward: 1000, maxReward: 5000, minFine: 500, maxFine: 1500 },
    { name: '🕵️ Hack tài khoản',   successRate: 0.35, minReward: 800,  maxReward: 3000, minFine: 400, maxFine: 1000 },
    { name: '🚗 Trộm xe',           successRate: 0.45, minReward: 400,  maxReward: 1500, minFine: 200, maxFine: 600  }
];

module.exports = {
    name: 'crime',
    aliases: ['phamtoi', 'trom'],
    cooldown: 5,
    description: '🦹 Thực hiện phi vụ bất hợp pháp (30 phút/lần)',

    async execute(message, args, client) {
        const userId = message.author.id;
        const user = await db.getUserAsync(userId);
        const now = new Date();
        const lastCrime = user.last_crime ? new Date(user.last_crime) : null;

        if (lastCrime && (now - lastCrime) < 30 * 60 * 1000) {
            const minutes = Math.floor((30 * 60 * 1000 - (now - lastCrime)) / 60000);
            return message.reply(`⏳ Cảnh sát đang truy lùng! Ẩn náu thêm **${minutes} phút** nữa!`);
        }

        const crime = CRIMES[Math.floor(Math.random() * CRIMES.length)];
        const success = Math.random() < crime.successRate;
        let amount = success
            ? Math.floor(Math.random() * (crime.maxReward - crime.minReward + 1)) + crime.minReward
            : -(Math.floor(Math.random() * (crime.maxFine - crime.minFine + 1)) + crime.minFine);

        let msg = success
            ? `✅ Thành công! Bạn ${crime.name} và kiếm được **${amount.toLocaleString()}** xu!`
            : `❌ Thất bại! Bạn bị bắt khi đang ${crime.name} và bị phạt **${Math.abs(amount).toLocaleString()}** xu!`;

        const currentBalance = user.balance || 1000;
        let newBalance = Math.max(0, currentBalance + amount);
        if (currentBalance + amount < 0) msg += '\n⚠️ Bạn đã mất hết tiền!';

        await db.updateUser(userId, { balance: newBalance, last_crime: now.toISOString() });
        if (success) await questManager.updateProgress(userId, 'crime_success', 1);

        await message.reply({
            embeds: [new EmbedBuilder()
                .setTitle('🦹 PHẠM TỘI - HYUI CASINO')
                .setDescription(msg)
                .setColor(success ? '#00ff00' : '#ff0000')
                .setThumbnail('https://media.tenor.com/Tz2Z9x8JXoIAAAAAC/robbery-crime.gif')
                .addFields(
                    { name: '💰 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false },
                    { name: '📊 Tỉ lệ thành công', value: `${Math.round(crime.successRate * 100)}%`, inline: true }
                )
                .setFooter({ text: `${message.author.username} • Quay lại sau 30 phút`, iconURL: message.author.displayAvatarURL() })
                .setTimestamp()]
        });

        if (success && Math.random() < 0.3) {
            const added = await addDragonBall(userId, 4);
            if (added) message.channel.send(`${message.author} 🐉 Trong phi vụ phạm tội, bạn tìm thấy **Ngọc Rồng 4 sao**!`);
        }
    }
};
