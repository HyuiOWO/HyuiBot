const { EmbedBuilder } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');
const { addDragonBall } = require('../../utils/dragonBallManager');

module.exports = {
    name: 'taixiu',
    aliases: ['tx', 'sicbo'],
    cooldown: 3,
    description: '🎲 Tài Xỉu - Tổng 3 xúc xắc: Tài (11-17) hoặc Xỉu (4-10)',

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

        if (!choice || !['tai', 'xiu', 't', 'x'].includes(choice))
            return message.reply('❌ Vui lòng chọn `tai` hoặc `xiu`!');

        if (balance < bet)
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);

        await updateBalance(userId, -bet);
        await addGameStats(userId, 'bet', bet);

        const userChoice = choice[0] === 't' ? 'tai' : 'xiu';
        const diceEmojis = ['', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'];

        const reply = await message.reply({ embeds: [new EmbedBuilder()
            .setTitle('🎲 TÀI XỈU - ĐANG LẮC...')
            .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${userChoice === 'tai' ? '📈 TÀI' : '📉 XỈU'}**\n\n🎲 Đang lắc xúc xắc...`)
            .setColor('#ffd700')
            .setFooter({ text: 'Hyui Casino • Đang lắc...', iconURL: client.user.displayAvatarURL() })] });

        const anims = [
            { dice: ['🎲', '🎲', '🎲'], text: '🎯 Lắc lần 1...' },
            { dice: ['⚀', '⚁', '⚂'],  text: '🎯 Lắc lần 2...' },
            { dice: ['⚃', '⚄', '⚀'],  text: '🎯 Lắc lần 3...' },
            { dice: ['⚁', '⚂', '⚃'],  text: '🎯 Sắp ra kết quả...' }
        ];

        for (let i = 0; i < anims.length; i++) {
            await sleep(800);
            await reply.edit({ embeds: [new EmbedBuilder()
                .setTitle('🎲 TÀI XỈU - ĐANG LẮC...')
                .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${userChoice === 'tai' ? '📈 TÀI' : '📉 XỈU'}**\n\n${anims[i].text}\n**${anims[i].dice.join('  ')}**`)
                .setColor('#ffd700')
                .setFooter({ text: `Lần lắc ${i + 1}/4 • Hyui Casino`, iconURL: client.user.displayAvatarURL() })] });
        }

        await sleep(800);

        const d1 = Math.floor(Math.random() * 6) + 1;
        const d2 = Math.floor(Math.random() * 6) + 1;
        const d3 = Math.floor(Math.random() * 6) + 1;
        const total    = d1 + d2 + d3;
        const isTai    = total >= 11;
        const won      = (userChoice === 'tai' && isTai) || (userChoice === 'xiu' && !isTai);
        const isTriple = d1 === d2 && d2 === d3;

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

        const resultText = isTai ? 'TÀI' : 'XỈU';
        const newBalance = await getBalance(userId);

        await reply.edit({ embeds: [new EmbedBuilder()
            .setTitle(isTriple ? '🎉 BỘ BA! 🎉' : (won ? '🏆 THẮNG!' : '💔 THUA!'))
            .setDescription(isTriple
                ? `🎊 **CHÚC MỪNG! BỘ BA ${d1}!** 🎊\n**${diceEmojis[d1]}  ${diceEmojis[d2]}  ${diceEmojis[d3]}**\n## Tổng: ${total} (${resultText})`
                : `**${diceEmojis[d1]}  ${diceEmojis[d2]}  ${diceEmojis[d3]}**\n## Tổng: ${total} (${resultText})`)
            .setColor(isTriple ? '#ffd700' : won ? '#00ff00' : '#ff0000')
            .addFields(
                { name: '🎯 Bạn chọn', value: userChoice === 'tai' ? '📈 TÀI' : '📉 XỈU', inline: true },
                { name: '🎲 Kết quả', value: resultText, inline: true },
                { name: won ? '💰 Thắng' : '💸 Thua', value: won ? `+${winAmount.toLocaleString()} xu` : `-${bet.toLocaleString()} xu`, inline: true },
                { name: '💳 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp()] });

        if (Math.random() < 0.03) {
            const added = await addDragonBall(userId, 5);
            if (added) message.channel.send(`${message.author} 🐉 Khi chơi Tài Xỉu, bạn nhặt được **Ngọc Rồng 5 sao**!`);
        }
    }
};

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
