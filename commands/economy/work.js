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
    cooldown: 600,
    description: '💼 Làm việc để kiếm tiền (1 giờ/lần)',
    examples: ['work'],

    async execute(message, args, client) {
        const userId = message.author.id;
        const now = Date.now();
        const cooldownTime = 60 * 60 * 1000; // 1 giờ
        
        // 👉 Lấy user từ MongoDB
        let user = await User.findOne({ userId });
        if (!user) {
            user = await User.create({ userId });
        }

        // 👉 DEBUG: Log để kiểm tra
        console.log(`[WORK] User: ${userId}, lastWork: ${user.lastWork}, now: ${now}, diff: ${now - (user.lastWork || 0)}`);

        // 👉 KIỂM TRA COOLDOWN (sửa logic)
        if (user.lastWork && user.lastWork > 0 && (now - user.lastWork) < cooldownTime) {
            const remaining = cooldownTime - (now - user.lastWork);
            const minutes = Math.floor(remaining / 60000);
            const seconds = Math.floor((remaining % 60000) / 1000);
            return message.reply(`⏳ Bạn đã làm việc rồi! Nghỉ ngơi **${minutes}m ${seconds}s** nữa nhé!`);
        }

        const job = JOBS[Math.floor(Math.random() * JOBS.length)];
        const amount = Math.floor(Math.random() * (job.max - job.min + 1)) + job.min;
        const newBalance = (user.balance || 0) + amount;

        // 👉 LƯU lastWork = now (timestamp number)
        const updateResult = await User.findOneAndUpdate(
            { userId },
            { 
                $set: { 
                    balance: newBalance,
                    lastWork: now
                } 
            },
            { upsert: true, new: true } // 👈 Thêm `new: true` để trả về document đã update
        );
        
        console.log(`[WORK] Đã lưu lastWork: ${updateResult.lastWork}`); // DEBUG

        const embed = new EmbedBuilder()
            .setTitle('💼 LÀM VIỆC - HYUI CASINO')
            .setDescription(`Bạn làm **${job.name}** và kiếm được **${amount.toLocaleString()}** xu!`)
            .setColor('#00ff00')
            .setThumbnail('https://media.tenor.com/kL0Ncf5Gh2AAAAAC/working-work.gif')
            .addFields({ name: '💰 Số dư mới', value: `${newBalance.toLocaleString()} xu`, inline: false })
            .setFooter({ text: `${message.author.username} • Quay lại sau 1 giờ`, iconURL: message.author.displayAvatarURL() });

        await message.reply({ embeds: [embed] });

        // 🐉 Ngọc Rồng 6 sao (30%)
        if (Math.random() < 0.3) {
            const added = await addDragonBall(userId, 6);
            if (added) {
                message.channel.send(`${message.author} 🐉 Trong lúc làm việc, bạn tìm thấy **Ngọc Rồng 6 sao**!`);
            }
        }
    }
};