const { EmbedBuilder } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');
const { addDragonBall } = require('../../utils/dragonBallManager');

const SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '🍉', '⭐', '💎', '7️⃣'];
const PAYOUTS = {
    '7️⃣': 10, '💎': 8, '⭐': 6, '🍉': 4,
    '🍇': 3,  '🍊': 2, '🍋': 2, '🍒': 2
};

function spin() {
    return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
}

function calcWin(grid, bet) {
    const lines = [
        [grid[0][0], grid[0][1], grid[0][2]],
        [grid[1][0], grid[1][1], grid[1][2]],
        [grid[2][0], grid[2][1], grid[2][2]],
        [grid[0][0], grid[1][1], grid[2][2]],
        [grid[2][0], grid[1][1], grid[0][2]],
        [grid[0][0], grid[0][1], grid[0][2]],
        [grid[1][0], grid[1][1], grid[1][2]],
        [grid[2][0], grid[2][1], grid[2][2]],
    ];

    let totalMultiplier = 0;
    const winLines = [];

    for (const line of lines) {
        if (line[0] === line[1] && line[1] === line[2]) {
            const mult = PAYOUTS[line[0]] || 2;
            totalMultiplier += mult;
            winLines.push({ symbol: line[0], mult });
        }
    }

    return { totalMultiplier, winLines };
}

module.exports = {
    name: 'slots',
    aliases: ['slot', 'quay'],
    cooldown: 3,
    description: '🎰 Chơi Slot Machine 3x3 với 8 payline',

    async execute(message, args, client) {
        const userId = message.author.id;
        let balance = await getBalance(userId);
        let bet = args[0]?.toLowerCase();

        if (bet === 'all' || bet === 'allin' || bet === 'tat') {
            bet = Math.min(balance, 50000);
            if (bet < 10) return message.reply('❌ Bạn cần ít nhất 10 xu để chơi!');
        } else bet = parseInt(bet);

        if (!bet || bet < 10 || bet > 50000)
            return message.reply('❌ Vui lòng nhập tiền cược từ 10 đến 50000!');

        if (balance < bet)
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);

        await updateBalance(userId, -bet);
        await addGameStats(userId, 'bet', bet);

        // Animation
        const reply = await message.reply({ embeds: [new EmbedBuilder()
            .setTitle('🎰 SLOT MACHINE - ĐANG QUAY...')
            .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu**\n\n🎰 Đang quay...\n\n| 🎲 | 🎲 | 🎲 |\n| 🎲 | 🎲 | 🎲 |\n| 🎲 | 🎲 | 🎲 |`)
            .setColor('#ffd700')
            .setFooter({ text: 'Hyui Casino • Đang quay...', iconURL: client.user.displayAvatarURL() })] });

        const spinAnims = [
            '| 🍒 | 🎲 | 🎲 |\n| 🎲 | 🍋 | 🎲 |\n| 🎲 | 🎲 | 🍊 |',
            '| 🍇 | 🍒 | 🎲 |\n| 🍋 | 🎲 | 💎 |\n| 🎲 | 🍉 | 🎲 |',
            '| ⭐ | 🍇 | 🍒 |\n| 💎 | 🍋 | 🎲 |\n| 🍉 | 🎲 | 7️⃣ |',
        ];

        for (const anim of spinAnims) {
            await sleep(700);
            await reply.edit({ embeds: [new EmbedBuilder()
                .setTitle('🎰 SLOT MACHINE - ĐANG QUAY...')
                .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu**\n\n🎰 Đang quay...\n\n${anim}`)
                .setColor('#ffd700')
                .setFooter({ text: 'Hyui Casino • Đang quay...', iconURL: client.user.displayAvatarURL() })] });
        }

        await sleep(800);

        // Kết quả thật
        const grid = [
            [spin(), spin(), spin()],
            [spin(), spin(), spin()],
            [spin(), spin(), spin()],
        ];

        const { totalMultiplier, winLines } = calcWin(grid, bet);
        const gridDisplay = grid.map(row => `| ${row.join(' | ')} |`).join('\n');

        let winAmount = 0;
        if (totalMultiplier > 0) {
            winAmount = Math.floor(bet * totalMultiplier);
            await updateBalance(userId, winAmount);
            await addGameStats(userId, 'win', winAmount);
        } else {
            await addGameStats(userId, 'loss', bet);
        }

        await questManager.updateProgress(userId, 'total_games', 1);
        await questManager.updateProgress(userId, 'total_bet', bet);
        if (winAmount > 0) await questManager.updateProgress(userId, 'total_win', winAmount);

        const newBalance = await getBalance(userId);
        const isJackpot = winLines.some(l => l.symbol === '7️⃣' || l.symbol === '💎');

        let desc = gridDisplay + '\n\n';
        if (winLines.length > 0) {
            desc += winLines.map(l => `✅ **${l.symbol} x3** → x${l.mult}`).join('\n');
        } else {
            desc += '❌ Không có payline nào trúng!';
        }

        await reply.edit({ embeds: [new EmbedBuilder()
            .setTitle(isJackpot ? '🎊 JACKPOT!!!' : winAmount > 0 ? '🏆 THẮNG!' : '💔 THUA!')
            .setDescription(desc)
            .setColor(isJackpot ? '#ffd700' : winAmount > 0 ? '#00ff00' : '#ff0000')
            .addFields(
                { name: winAmount > 0 ? '💰 Thắng' : '💸 Thua', value: winAmount > 0 ? `+${winAmount.toLocaleString()} xu (x${totalMultiplier})` : `-${bet.toLocaleString()} xu`, inline: true },
                { name: '💳 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: true }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp()] });

        if (Math.random() < 0.02) {
            const added = await addDragonBall(userId, 2);
            if (added) message.channel.send(`${message.author} 🐉 Khi chơi Slots, bạn phát hiện **Ngọc Rồng 2 sao**!`);
        }
    }
};

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
