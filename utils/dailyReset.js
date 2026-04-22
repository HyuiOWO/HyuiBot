const { EmbedBuilder } = require('discord.js');
const { getTodayTopChatters, getTodayTotalMessages, getTodayTotalChatters, cleanOldLogs } = require('./chatLogger');
const cron = require('node-cron');
const config = require('../config.json');

const TOP_CHAT_CHANNEL_ID = config.topChatChannelId || '1397115894580248578';

let client = null;
let isRunning = false;

// Khởi tạo scheduler
function initDailyReset(discordClient) {
    client = discordClient;
    
    if (isRunning) return;
    isRunning = true;
    
    // 👉 Chạy lúc 23:00 mỗi ngày (giờ VN)
    cron.schedule('0 23 * * *', async () => {
        await sendTopChatters();
    }, {
        timezone: "Asia/Ho_Chi_Minh"
    });
    
    console.log('✅ Daily reset scheduler đã khởi động (23:00 VN)');
}

// Gửi bảng xếp hạng chat
async function sendTopChatters() {
    if (!client) return;
    
    const channel = client.channels.cache.get(TOP_CHAT_CHANNEL_ID);
    if (!channel) {
        console.log('❌ Không tìm thấy kênh gửi bảng xếp hạng!');
        return;
    }
    
    const topChatters = getTodayTopChatters(10);
    const totalMessages = getTodayTotalMessages();
    const totalChatters = getTodayTotalChatters();
    
    // Lấy ngày hiện tại
    const today = new Date();
    const vnTime = new Date(today.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
    const dateStr = `${vnTime.getDate()}/${vnTime.getMonth() + 1}/${vnTime.getFullYear()}`;
    
    const embed = new EmbedBuilder()
        .setTitle(`🏆 BẢNG XẾP HẠNG NGƯỜI NHIỀU CHUYỆN NHẤT NGÀY ${dateStr}`)
        .setDescription(`📊 Tổng tin nhắn: **${totalMessages.toLocaleString()}**\n👥 Tổng người chat: **${totalChatters}**\n━━━━━━━━━━━━━━━━━━━━`)
        .setColor('#ff69b4')
        .setThumbnail('https://media.tenor.com/Sv5BmE2LU4QAAAAAC/leaderboard-rank.gif')
        .setFooter({ text: `Hyui Casino • Tổng kết lúc 23:00`, iconURL: client.user.displayAvatarURL() })
        .setTimestamp();
    
    if (topChatters.length === 0) {
        embed.addFields({ name: '😴 Hôm nay chưa có ai chat!', value: 'Hãy chat nhiều hơn vào ngày mai nhé!', inline: false });
    } else {
        let rankText = '';
        let winner = null;
        
        topChatters.forEach((user, index) => {
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
            const percent = totalMessages > 0 ? ((user.count / totalMessages) * 100).toFixed(1) : '0.0';
            
            rankText += `${medal} **${user.username}**: ${user.count.toLocaleString()} tin (${percent}%)\n`;
            
            if (index === 0) winner = user;
        });
        
        embed.addFields({ name: '📋 Top 10', value: rankText, inline: false });
        
        // Highlight người đứng đầu
        if (winner) {
            const mostActiveChannel = Object.entries(winner.channels || {})
                .sort((a, b) => b[1].count - a[1].count)[0];
            
            embed.addFields({
                name: '👑 Người nhiều chuyện nhất',
                value: `**${winner.username}** với **${winner.count.toLocaleString()}** tin nhắn!\n💬 Chat nhiều nhất ở: ${mostActiveChannel ? `#${mostActiveChannel[1].name}` : 'Không rõ'}`,
                inline: false
            });
        }
    }
    
    // Thêm phần thưởng
    embed.addFields({
        name: '🎁 Phần thưởng',
        value: '• **Top 1**: +5,000 xu\n• **Top 2**: +3,000 xu\n• **Top 3**: +2,000 xu\n• **Top 4-10**: +1,000 xu',
        inline: false
    });
    
    await channel.send({ embeds: [embed] });
    
    // Trao thưởng cho top 10
    await giveRewards(topChatters);
    
    // 👉 Dọn dẹp log cũ (giữ lại 7 ngày)
    cleanOldLogs();
    
    console.log(`✅ Đã gửi bảng xếp hạng chat ngày ${dateStr} lúc 23:00`);
}

// Trao thưởng
async function giveRewards(topChatters) {
    const db = require('../database/db');
    
    const rewards = {
        0: 5000,  // Top 1
        1: 3000,  // Top 2
        2: 2000,  // Top 3
    };
    
    for (let i = 0; i < topChatters.length; i++) {
        const user = topChatters[i];
        let reward = 1000; // Top 4-10
        
        if (i < 3) {
            reward = rewards[i];
        }
        
        try {
            const userData = db.getUser(user.userId);
            db.updateUser(user.userId, { balance: (userData.balance || 1000) + reward });
            
            // Thông báo cho người dùng
            try {
                const discordUser = await client.users.fetch(user.userId);
                await discordUser.send(`🎉 Chúc mừng! Bạn đã đứng **Top ${i + 1}** bảng xếp hạng người nhiều chuyện nhất hôm nay và nhận được **${reward.toLocaleString()}** xu!`);
            } catch (e) {
                // Không gửi được DM
            }
        } catch (error) {
            console.log(`Lỗi trao thưởng cho ${user.userId}:`, error.message);
        }
    }
}

// Hàm gửi thủ công (dùng cho lệnh admin)
async function forceSendTopChatters() {
    await sendTopChatters();
}

module.exports = { initDailyReset, sendTopChatters, forceSendTopChatters };