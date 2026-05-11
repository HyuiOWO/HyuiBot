const { EmbedBuilder } = require('discord.js');
const { User } = require('../../database/mongodb');
const { addDragonBall } = require('../../utils/dragonBallManager');

const JOBS = [
    { name: '🧑‍💻 Lập trình viên', min: 200, max: 800 },
    { name: '🧑‍🍳 Đầu bếp', min: 150, max: 600 },
    { name: '🚚 Giao hàng', min: 100, max: 500 },
    { name: '📱 Bán hàng online', min: 180, max: 700 },
    { name: '🎨 Thiết kế đồ họa', min: 250, max: 800 },
    { name: 'bạn làm culi cho admin', min: 1000, max: 2000 }
];

module.exports = {
    name: 'work',
    aliases: ['lamviec', 'job'],
    cooldown: 5,
    description: '💼 Làm việc để kiếm tiền (1 giờ/lần)',
    examples: ['work'],

    async execute(message, args, client) {
        const userId = message.author.id;
        
        // 👉 Dùng MongoDB - tìm hoặc tạo user
        let user = await User.findOne({ userId });
        if (!user) {
            user = await User.create({ userId });
        }

        const lastWork = user.lastWork ? new Date(user.lastWork) : null;
        const now = new Date();
        const cooldownTime = 60 * 60 * 1000; // 1 giờ

        if (lastWork && (now - lastWork) < cooldownTime) {
            const remaining = cooldownTime - (now - lastWork);
            const minutes = Math.floor(remaining / 60000);
            return message.reply(`⏳ Bạn đã làm việc rồi! Nghỉ ngơi **${minutes} phút** nữa nhé!`);
        }

        const job = JOBS[Math.floor(Math.random() * JOBS.length)];
        const amount = Math.floor(Math.random() * (job.max - job.min + 1)) + job.min;

        // 👉 Cập nhật MongoDB
        const newBalance = (user.balance || 1000) + amount;
        await User.findOneAndUpdate(
            { userId },
            { 
                $set: { 
                    balance: newBalance, 
                    lastWork: now.toISOString() 
                } 
            },
            { upsert: true }
        );

        const embed = new EmbedBuilder()
            .setTitle('💼 LÀM VIỆC - HYUI CASINO')
            .setDescription(`Bạn làm **${job.name}** và kiếm được **${amount.toLocaleString()}** xu!`)
            .setColor('#00ff00')
            .setThumbnail('https://media.tenor.com/kL0Ncf5Gh2AAAAAC/working-work.gif')
            .addFields({ name: '💰 Số dư mới', value: `${newBalance.toLocaleString()} xu`, inline: false })
            .setFooter({ text: `${message.author.username} • Quay lại sau 1 giờ`, iconURL: message.author.displayAvatarURL() });

        await message.reply({ embeds: [embed] });

        // 🐉 Ngọc Rồng 6 sao (30%) - 👉 THÊM await
        if (Math.random() < 0.3) {
            const added = await addDragonBall(userId, 6);
            if (added) {
                message.channel.send(`${message.author} 🐉 Trong lúc làm việc, bạn tìm thấy **Ngọc Rồng 6 sao**!`);
            }
        }
    }
};