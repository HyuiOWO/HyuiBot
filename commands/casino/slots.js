const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');
const { addDragonBall } = require('../../utils/dragonBallManager');

// Tên emoji trong server
const EMOJI_NAMES = {
    'x2': 'x2',
    'x2.5': 'x25',
    'x3': 'x3',
    'x4': 'x4',
    'x5': 'x5',
    'x10': 'x10',
    'spin': 'spin'
};

const PAYOUTS = {
    'x2': 2, 'x2.5': 2.5, 'x3': 3, 'x4': 4, 'x5': 5, 'x10': 10
};

const SYMBOLS = [
    { id: 'x2', weight: 35 },
    { id: 'x2.5', weight: 25 },
    { id: 'x3', weight: 18 },
    { id: 'x4', weight: 12 },
    { id: 'x5', weight: 7 },
    { id: 'x10', weight: 3 }
];

let emojiCache = {};

// 👉 HỆ THỐNG CHỐNG AUTO-CLICK
const clickTracker = new Map(); // userId -> { count, lastReset, isLocked, verifyCode }

// Tạo mã xác minh ngẫu nhiên 6 ký tự
function generateVerifyCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

// Kiểm tra và reset click count mỗi 30 giây
function checkAutoClick(userId) {
    const now = Date.now();
    let data = clickTracker.get(userId);
    
    if (!data || (now - data.lastReset) > 30000) {
        // Reset sau 30 giây không click
        data = { count: 0, lastReset: now, isLocked: false, verifyCode: null };
        clickTracker.set(userId, data);
    }
    
    return data;
}

async function loadEmojis(client) {
    if (Object.keys(emojiCache).length > 0) return;
    const guild = client.guilds.cache.get('1397115893741523075');
    if (!guild) return;
    try {
        await guild.emojis.fetch();
        for (const [key, name] of Object.entries(EMOJI_NAMES)) {
            const emoji = guild.emojis.cache.find(e => e.name === name);
            if (emoji) emojiCache[key] = emoji.toString();
        }
    } catch (error) {}
}

function getEmoji(emojiId) {
    return emojiCache[emojiId] || emojiId;
}

function createWeightedSymbols() {
    const weighted = [];
    SYMBOLS.forEach(s => {
        for (let i = 0; i < s.weight; i++) weighted.push(s.id);
    });
    return weighted;
}

const WEIGHTED_SYMBOLS = createWeightedSymbols();

function spinWeighted() {
    return WEIGHTED_SYMBOLS[Math.floor(Math.random() * WEIGHTED_SYMBOLS.length)];
}

module.exports = {
    name: 'slots',
    aliases: ['slot', 'quay'],
    cooldown: 5,
    description: '🎰 Quay máy đánh bạc',
    usage: '<tiền cược/all>',
    examples: ['slots 100', 'slots 500', 'slots all'],

    async execute(message, args, client) {
        await loadEmojis(client);

        const userId = message.author.id;
        const balance = await getBalance(userId);
        let bet = args[0]?.toLowerCase();

        if (bet === 'all' || bet === 'allin' || bet === 'tat') {
            bet = Math.min(balance, 50000);
            if (bet < 10) return message.reply('❌ Bạn cần ít nhất 10 xu để chơi!');
        } else bet = parseInt(bet);

        if (!bet || bet < 10 || bet > 50000)
            return message.reply('❌ Vui lòng nhập tiền cược từ 10 đến 50000! (hoặc `all` để tất tay)');

        if (balance < bet)
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);

        await updateBalance(userId, -bet);
        await addGameStats(userId, 'bet', bet);

        const spinEmoji = getEmoji('spin') || '🎰';

        const loadingEmbed = new EmbedBuilder()
            .setTitle('🎰 SLOTS - ĐANG QUAY...')
            .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu**\n\n🔄 Đang quay...\n\n**${spinEmoji} │ ${spinEmoji} │ ${spinEmoji}**\n**${spinEmoji} │ ${spinEmoji} │ ${spinEmoji}**\n**${spinEmoji} │ ${spinEmoji} │ ${spinEmoji}**`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/7UeO0PxZGqAAAAAC/slot-machine.gif')
            .setFooter({ text: 'Hyui Casino • Đang quay...', iconURL: client.user.displayAvatarURL() });

        const reply = await message.reply({ embeds: [loadingEmbed] });

        const finalRow1 = [spinWeighted(), spinWeighted(), spinWeighted()];
        const finalRow2 = [spinWeighted(), spinWeighted(), spinWeighted()];
        const finalRow3 = [spinWeighted(), spinWeighted(), spinWeighted()];

        const displayRow1 = finalRow1.map(s => getEmoji(s));
        const displayRow2 = finalRow2.map(s => getEmoji(s));
        const displayRow3 = finalRow3.map(s => getEmoji(s));

        const animations = [
            { row1: [spinEmoji, spinEmoji, spinEmoji], row2: [spinEmoji, spinEmoji, spinEmoji], row3: [spinEmoji, spinEmoji, spinEmoji], text: '🎯 Hàng 1 đang quay...' },
            { row1: displayRow1, row2: [spinEmoji, spinEmoji, spinEmoji], row3: [spinEmoji, spinEmoji, spinEmoji], text: '✅ Hàng 1 xong! Đang quay hàng 2...' },
            { row1: displayRow1, row2: displayRow2, row3: [spinEmoji, spinEmoji, spinEmoji], text: '✅ Hàng 2 xong! Đang quay hàng 3...' }
        ];

        for (let i = 0; i < animations.length; i++) {
            await sleep(1000);
            const animEmbed = new EmbedBuilder()
                .setTitle('🎰 SLOTS - ĐANG QUAY...')
                .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu**\n\n${animations[i].text}\n\n**${animations[i].row1.join(' │ ')}**\n**${animations[i].row2.join(' │ ')}**\n**${animations[i].row3.join(' │ ')}**`)
                .setColor('#ffd700')
                .setThumbnail('https://media.tenor.com/7UeO0PxZGqAAAAAC/slot-machine.gif')
                .setFooter({ text: `Đang quay hàng ${i + 1}/3 • Hyui Casino`, iconURL: client.user.displayAvatarURL() });
            await reply.edit({ embeds: [animEmbed] }).catch(() => {});
        }

        const fullResultEmbed = new EmbedBuilder()
            .setTitle('🎰 SLOTS - KẾT QUẢ...')
            .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu**\n\n✅ Đã quay xong 3 hàng!\n\n**${displayRow1.join(' │ ')}**\n**${displayRow2.join(' │ ')}**\n**${displayRow3.join(' │ ')}**`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/7UeO0PxZGqAAAAAC/slot-machine.gif')
            .setFooter({ text: `Đang tính kết quả... • Hyui Casino`, iconURL: client.user.displayAvatarURL() });

        await reply.edit({ embeds: [fullResultEmbed] }).catch(() => {});
        await sleep(1000);

        let winAmount = 0;
        let winningLines = [];
        const lines = [
            { line: finalRow1, name: 'Hàng 1' }, { line: finalRow2, name: 'Hàng 2' }, { line: finalRow3, name: 'Hàng 3' },
            { line: [finalRow1[0], finalRow2[0], finalRow3[0]], name: 'Cột 1' },
            { line: [finalRow1[1], finalRow2[1], finalRow3[1]], name: 'Cột 2' },
            { line: [finalRow1[2], finalRow2[2], finalRow3[2]], name: 'Cột 3' },
            { line: [finalRow1[0], finalRow2[1], finalRow3[2]], name: 'Chéo xuống' },
            { line: [finalRow1[2], finalRow2[1], finalRow3[0]], name: 'Chéo lên' }
        ];

        lines.forEach(({ line, name }) => {
            if (line.every(s => s === line[0])) {
                const symbolId = line[0];
                const multiplier = PAYOUTS[symbolId];
                const lineWin = Math.floor(bet * multiplier);
                winAmount += lineWin;
                winningLines.push({ name, symbolId, multiplier, win: lineWin });
            }
        });

        if (winAmount > 0) {
            await updateBalance(userId, winAmount);
            await addGameStats(userId, 'win', winAmount);
        } else {
            await addGameStats(userId, 'loss', bet);
        }

        await questManager.updateProgress(userId, 'slots', 1);
        await questManager.updateProgress(userId, 'total_games', 1);
        await questManager.updateProgress(userId, 'total_bet', bet);
        if (winAmount > 0) await questManager.updateProgress(userId, 'total_win', winAmount);

        const newBalance = await getBalance(userId);
        const hasX10 = finalRow1.includes('x10') || finalRow2.includes('x10') || finalRow3.includes('x10');
        const isTripleX10 = winningLines.some(l => l.symbolId === 'x10');

        const finalEmbed = new EmbedBuilder()
            .setTitle(isTripleX10 ? '🎉 x10 JACKPOT! 🎉' : (winAmount > 0 ? '🏆 THẮNG!' : '💔 THUA!'))
            .setDescription(`**${displayRow1.join(' │ ')}**\n**${displayRow2.join(' │ ')}**\n**${displayRow3.join(' │ ')}**`)
            .setColor(winAmount > 0 ? '#00ff00' : '#ff0000')
            .setThumbnail(winAmount > 0 ? 'https://media.tenor.com/PKKCAakcUHkAAAAAC/jackpot-win.gif' : 'https://media.tenor.com/7UeO0PxZGqAAAAAC/slot-lose.gif')
            .addFields(
                { name: '💰 Cược', value: `${bet.toLocaleString()} xu`, inline: true },
                { name: winAmount > 0 ? '🏆 Thắng' : '💔 Thua', value: winAmount > 0 ? `+${winAmount.toLocaleString()} xu` : `-${bet.toLocaleString()} xu`, inline: true },
                { name: '💳 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: true }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();

        if (winningLines.length > 0) {
            const winDetails = winningLines.map(l => {
                const emoji = getEmoji(l.symbolId);
                return `🎯 ${l.name}: ${emoji}${emoji}${emoji} (x${l.multiplier}) → +${l.win.toLocaleString()} xu`;
            });
            finalEmbed.addFields({ name: '📊 Chi tiết thắng', value: winDetails.join('\n'), inline: false });
        }

        if (isTripleX10) {
            finalEmbed.setColor('#ffd700');
            finalEmbed.setImage('https://media.tenor.com/PKKCAakcUHkAAAAAC/slot-machine-jackpot.gif');
        } else if (hasX10 && winAmount === 0) {
            finalEmbed.addFields({ name: '💡 Gợi ý', value: 'Bạn suýt trúng x10! Thử lại nhé!', inline: false });
        }

        finalEmbed.addFields({ 
            name: '📈 Tỉ lệ biểu tượng', 
            value: `${getEmoji('x2')} 35% │ ${getEmoji('x2.5')} 25% │ ${getEmoji('x3')} 18% │ ${getEmoji('x4')} 12% │ ${getEmoji('x5')} 7% │ ${getEmoji('x10')} 3%`, 
            inline: false 
        });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`slots_${message.author.id}_${bet}`)
                .setLabel('🔄 QUAY LẠI')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🎰')
        );

        await reply.edit({ embeds: [finalEmbed], components: [row] }).catch(() => {});

        // 🐉 Ngọc Rồng 2 sao (2%)
        if (Math.random() < 0.02) {
            const added = await addDragonBall(userId, 2);
            if (added) message.channel.send(`${message.author} 🐉 Trong lúc quay slots, bạn tìm thấy **Ngọc Rồng 2 sao**!`);
        }

        // 👉 BUTTON COLLECTOR VỚI CHỐNG AUTO-CLICK
        const filter = i => i.customId === `slots_${message.author.id}_${bet}` && i.user.id === message.author.id;
        const collector = reply.createMessageComponentCollector({ filter, time: 30000 });

        collector.on('collect', async i => {
            try {
                // 👉 KIỂM TRA AUTO-CLICK
                const clickData = checkAutoClick(userId);
                
                if (clickData.isLocked) {
                    // Đang bị khóa - yêu cầu xác minh
                    await i.reply({ 
                        content: `🤖 **XÁC MINH CON NGƯỜI!**\nBạn đã click quá nhanh!\nVui lòng nhập: \`hyui xacminh ${clickData.verifyCode}\` để tiếp tục chơi.`, 
                        ephemeral: true 
                    });
                    return;
                }
                
                clickData.count++;
                
                // 👉 Nếu click quá 5 lần trong 30 giây -> khóa
                if (clickData.count >= 5) {
                    clickData.isLocked = true;
                    clickData.verifyCode = generateVerifyCode();
                    
                    await i.reply({ 
                        content: `🚨 **CẢNH BÁO AUTO-CLICK!**\nBạn đã click quá nhanh **${clickData.count} lần**!\n\n🤖 Vui lòng xác minh bạn là con người:\nNhập: \`hyui xacminh ${clickData.verifyCode}\`\n\n⏰ Nếu không xác minh trong 30 giây, bạn sẽ bị khóa tiếp!`, 
                        ephemeral: true 
                    });
                    
                    // Tự động mở khóa sau 30 giây
                    setTimeout(() => {
                        clickData.isLocked = false;
                        clickData.count = 0;
                        clickData.verifyCode = null;
                    }, 30000);
                    
                    return;
                }
                
                await i.deferUpdate();
                collector.stop();
                await this.execute(message, args, client);
            } catch (error) {}
        });

        collector.on('end', async () => {
            try {
                const disabledRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId(`slots_disabled`)
                        .setLabel('⏰ HẾT HẠN')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(true)
                );
                await reply.edit({ components: [disabledRow] }).catch(() => {});
            } catch (error) {}
        });
    }
};

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}