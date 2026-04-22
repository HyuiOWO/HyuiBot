// commands/economy/rob.js - có tích hợp shield
const { EmbedBuilder } = require('discord.js');
const db = require('../../database/db');
const questManager = require('../../utils/questManager');
const { addDragonBall } = require('../../utils/dragonBallManager');
const { hasShield, useShield } = require('../../utils/itemEffects');

module.exports = {
    name: 'rob',
    aliases: ['cuop'],
    cooldown: 10,
    description: '🦹 Cướp tiền người chơi khác (30% thành công, 1 giờ/lần)',
    usage: '<@user>',
    examples: ['rob @nguoichoi'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const target = message.mentions.users.first();
        
        if (!target) return message.reply('❌ Vui lòng mention người bạn muốn cướp!');
        if (target.id === userId) return message.reply('❌ Bạn không thể tự cướp chính mình!');
        if (target.bot) return message.reply('❌ Không thể cướp bot!');
        
        const user = db.getUser(userId);
        const targetUser = db.getUser(target.id);
        
        const lastRob = user.last_rob ? new Date(user.last_rob) : null;
        const now = new Date();
        const cooldownTime = 60 * 60 * 1000;
        
        if (lastRob && (now - lastRob) < cooldownTime) {
            const remaining = cooldownTime - (now - lastRob);
            const minutes = Math.floor(remaining / 60000);
            return message.reply(`⏳ Bạn cần nghỉ ngơi **${minutes} phút** trước khi cướp tiếp!`);
        }
        
        if ((targetUser.balance || 0) < 100) {
            return message.reply(`❌ ${target.username} không có đủ tiền để cướp!`);
        }
        
        // ✅ Sửa #18: Kiểm tra shield của nạn nhân
        if (hasShield(target.id)) {
            useShield(target.id);
            db.updateUser(userId, { last_rob: now.toISOString() });
            
            const embed = new EmbedBuilder()
                .setTitle('🛡️ CƯỚP THẤT BẠI - BỊ CHẶN!')
                .setDescription(`❌ **${target.username}** có **Khiên bảo vệ**!\nKhiên đã bị phá, nhưng bạn không lấy được gì.`)
                .setColor('#ff9900')
                .setThumbnail('https://media.tenor.com/X2j0YQkPq4EAAAAAC/fail-robbery.gif')
                .addFields({ name: '💰 Số dư của bạn', value: `${(user.balance || 0).toLocaleString()} xu`, inline: false });
            
            await message.reply({ embeds: [embed] });
            
            try {
                await target.send(`🛡️ **${message.author.username}** cố cướp bạn nhưng đã bị **Khiên bảo vệ** chặn lại! (Khiên đã bị phá)`);
            } catch (e) {}
            
            return;
        }
        
        const success = Math.random() < 0.3;
        db.updateUser(userId, { last_rob: now.toISOString() });
        
        if (!success) {
            const fine = Math.min(500, user.balance || 0);
            const newBalance = (user.balance || 0) - fine;
            db.updateUser(userId, { balance: newBalance });
            
            const embed = new EmbedBuilder()
                .setTitle('🦹 CƯỚP THẤT BẠI!')
                .setDescription(`❌ Bạn bị ${target.username} đánh và mất **${fine.toLocaleString()}** xu!`)
                .setColor('#ff0000')
                .setThumbnail('https://media.tenor.com/X2j0YQkPq4EAAAAAC/fail-robbery.gif')
                .addFields({ name: '💰 Số dư còn lại', value: `${newBalance.toLocaleString()} xu`, inline: false });
            
            return message.reply({ embeds: [embed] });
        }
        
        const stolen = Math.floor(Math.random() * (targetUser.balance * 0.3)) + 100;
        const actualStolen = Math.min(stolen, targetUser.balance);
        
        // ✅ Sửa #11: tính newBalance trước
        const newBalance = (user.balance || 0) + actualStolen;
        
        db.updateUser(userId, { balance: newBalance });
        db.updateUser(target.id, { balance: targetUser.balance - actualStolen });
        
        questManager.updateProgress(userId, 'rob_success', 1);
        
        const embed = new EmbedBuilder()
            .setTitle('🦹 CƯỚP THÀNH CÔNG!')
            .setDescription(`✅ Bạn đã cướp được **${actualStolen.toLocaleString()}** xu từ ${target.username}!`)
            .setColor('#00ff00')
            .setThumbnail('https://media.tenor.com/qXkC3lPqM5gAAAAAC/robbery-money.gif')
            .addFields({ name: '💰 Số dư mới', value: `${newBalance.toLocaleString()} xu`, inline: false });
        
        await message.reply({ embeds: [embed] });
        
        try {
            await target.send(`⚠️ **${message.author.username}** vừa cướp **${actualStolen.toLocaleString()}** xu của bạn!`);
        } catch (e) {}
        
        // 🐉 Ngọc Rồng 7 sao (30% khi thành công)
        if (Math.random() < 0.3) {
            const added = addDragonBall(userId, 7);
            if (added) {
                message.channel.send(`${message.author} 🐉 Khi cướp, bạn phát hiện **Ngọc Rồng 7 sao**!`);
            }
        }
    }
};
