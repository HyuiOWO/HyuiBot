const { EmbedBuilder } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');

module.exports = {
    name: 'coinflip',
    aliases: ['cf', 'tungxu', 'coin'],
    cooldown: 3,
    description: '🪙 Tung đồng xu với animation xoay',

    async execute(message, args, client) {
        const userId = message.author.id;
        let balance = await getBalance(userId);
        let bet = args[0]?.toLowerCase();
        const choice = args[1]?.toLowerCase();

        if (bet === 'all' || bet === 'allin' || bet === 'tat') {
            bet = Math.min(balance, 50000);
            if (bet < 10) return message.reply('❌ Bạn cần ít nhất 10 xu để chơi!');
        } else bet = parseInt(bet);

        if (!bet || bet < 10 || bet > 50000)
            return message.reply('❌ Vui lòng nhập tiền cược từ 10 đến 50000! (hoặc `all` để tất tay)');

        if (!choice || !['heads', 'tails', 'sap', 'ngua', 'h', 't'].includes(choice))
            return message.reply('❌ Vui lòng chọn `heads` (sấp) hoặc `tails` (ngửa)!');

        if (balance < bet)
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);

        await updateBalance(userId, -bet);
        await addGameStats(userId, 'bet', bet);

        const userChoice = ['heads', 'h', 'sap'].includes(choice) ? 'heads' : 'tails';

        const reply = await message.reply({ embeds: [new EmbedBuilder()
            .setTitle('🪙 COINFLIP - ĐANG TUNG...')
            .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${userChoice === 'heads' ? '🪙 SẤP' : '🪙 NGỬA'}**\n\n💫 Đang tung xu...\n\n[ 🪙 ]`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/2nYd4Q3xhv0AAAAAC/coin-flip.gif')
            .setFooter({ text: 'Hyui Casino • Đang xoay...', iconURL: client.user.displayAvatarURL() })] });

        const anims = [
            { frame: '[   🪙   ]', text: '🎯 Đang tung...' },
            { frame: '[  🪙🔄  ]', text: '💫 Xoay lần 1...' },
            { frame: '[ 🔄🪙 ]',  text: '💫 Xoay lần 2...' },
            { frame: '[  🪙🔄  ]', text: '💫 Xoay lần 3...' },
            { frame: '[   🪙   ]', text: '🎯 Sắp ra kết quả...' }
        ];

        for (let i = 0; i < anims.length; i++) {
            await sleep(600);
            await reply.edit({ embeds: [new EmbedBuilder()
                .setTitle('🪙 COINFLIP - ĐANG TUNG...')
                .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${userChoice === 'heads' ? '🪙 SẤP' : '🪙 NGỬA'}**\n\n${anims[i].text}\n\n${anims[i].frame}`)
                .setColor('#ffd700')
                .setFooter({ text: `Lần xoay ${i + 1}/5 • Hyui Casino`, iconURL: client.user.displayAvatarURL() })] });
        }

        await sleep(800);

        const result = Math.random() < 0.5 ? 'heads' : 'tails';
        const won = userChoice === result;
        let winAmount = 0;

        if (won) {
            winAmount = bet * 2;
            await updateBalance(userId, winAmount);
            await addGameStats(userId, 'win', winAmount);
        } else {
            await addGameStats(userId, 'loss', bet);
        }

        await questManager.updateProgress(userId, 'total_games', 1);
        await questManager.updateProgress(userId, 'total_bet', bet);
        if (won) await questManager.updateProgress(userId, 'total_win', winAmount);

        const newBalance = await getBalance(userId);
        const resultEmoji = result === 'heads' ? '🪙 SẤP' : '🪙 NGỬA';

        await reply.edit({ embeds: [new EmbedBuilder()
            .setTitle(won ? '🏆 THẮNG!' : '💔 THUA!')
            .setDescription(`**${result === 'heads' ? '[ 👤🪙 ]' : '[ 🪙👤 ]'}**\n\n## Kết quả: ${resultEmoji}`)
            .setColor(won ? '#00ff00' : '#ff0000')
            .addFields(
                { name: '🎯 Bạn chọn', value: userChoice === 'heads' ? '🪙 Sấp' : '🪙 Ngửa', inline: true },
                { name: '🎲 Kết quả', value: resultEmoji, inline: true },
                { name: won ? '💰 Thắng' : '💸 Thua', value: won ? `+${winAmount.toLocaleString()} xu` : `-${bet.toLocaleString()} xu`, inline: true },
                { name: '💳 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp()] });
    }
};

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
