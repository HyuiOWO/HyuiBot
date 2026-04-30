const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');
const questManager = require('../../utils/questManager');
const { addDragonBall } = require('../../utils/dragonBallManager');

module.exports = {
    name: 'rob',
    aliases: ['cuop'],
    cooldown: 10,
    description: '🦹 Cướp tiền người chơi khác (30% thành công, 1 giờ/lần)',

    async execute(message, args, client) {
        const userId = message.author.id;
        const target = message.mentions.users.first();

        if (!target) return message.reply('❌ Vui lòng mention người bạn muốn cướp!');
        if (target.id === userId) return message.reply('❌ Bạn không thể tự cướp chính mình!');
        if (target.bot) return message.reply('❌ Không thể cướp bot!');

        const user = await db.getUserAsync(userId);
        const targetUser = await db.getUserAsync(target.id);

        const now = new Date();
        const lastRob = user.last_rob ? new Date(user.last_rob) : null;

        if (lastRob && (now - lastRob) < 60 * 60 * 1000) {
            const minutes = Math.floor((60 * 60 * 1000 - (now - lastRob)) / 60000);
            return message.reply(`⏳ Bạn cần nghỉ ngơi **${minutes} phút** trước khi cướp tiếp!`);
        }

        if ((targetUser.balance || 0) < 100)
            return message.reply(`❌ ${target.username} không có đủ tiền để cướp!`);

        // Kiểm tra shield từ inventory
        const targetInv = await db.getInventory(target.id);
        if ((targetInv['shield'] || 0) > 0) {
            await db.updateInventory(target.id, 'shield', (targetInv['shield'] || 0) - 1);
            await db.updateUser(userId, { last_rob: now.toISOString() });

            await message.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🛡️ CƯỚP THẤT BẠI - BỊ CHẶN!')
                    .setDescription(`❌ **${target.username}** có **Khiên bảo vệ**!\nKhiên đã bị phá, bạn không lấy được gì.`)
                    .setColor('#ff9900')
                    .addFields({ name: '💰 Số dư của bạn', value: `${(user.balance || 0).toLocaleString()} xu`, inline: false })]
            });
            try { await target.send(`🛡️ **${message.author.username}** cố cướp bạn nhưng bị **Khiên bảo vệ** chặn! (Khiên đã bị phá)`); } catch (e) {}
            return;
        }

        const success = Math.random() < 0.3;
        await db.updateUser(userId, { last_rob: now.toISOString() });

        if (!success) {
            const fine = Math.min(500, user.balance || 0);
            const newBalance = (user.balance || 0) - fine;
            await db.updateUser(userId, { balance: newBalance });
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🦹 CƯỚP THẤT BẠI!')
                    .setDescription(`❌ Bạn bị ${target.username} đánh và mất **${fine.toLocaleString()}** xu!`)
                    .setColor('#ff0000')
                    .addFields({ name: '💰 Số dư còn lại', value: `${newBalance.toLocaleString()} xu`, inline: false })]
            });
        }

        const actualStolen = Math.min(Math.floor(Math.random() * (targetUser.balance * 0.3)) + 100, targetUser.balance);
        const newBalance = (user.balance || 0) + actualStolen;

        await db.updateUser(userId, { balance: newBalance });
        await db.updateUser(target.id, { balance: targetUser.balance - actualStolen });
        await questManager.updateProgress(userId, 'rob_success', 1);

        await message.reply({
            embeds: [new EmbedBuilder()
                .setTitle('🦹 CƯỚP THÀNH CÔNG!')
                .setDescription(`✅ Bạn đã cướp được **${actualStolen.toLocaleString()}** xu từ ${target.username}!`)
                .setColor('#00ff00')
                .addFields({ name: '💰 Số dư mới', value: `${newBalance.toLocaleString()} xu`, inline: false })]
        });

        try { await target.send(`⚠️ **${message.author.username}** vừa cướp **${actualStolen.toLocaleString()}** xu của bạn!`); } catch (e) {}

        if (Math.random() < 0.3) {
            const added = await addDragonBall(userId, 7);
            if (added) message.channel.send(`${message.author} 🐉 Khi cướp, bạn phát hiện **Ngọc Rồng 7 sao**!`);
        }
    }
};
