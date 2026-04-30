const { EmbedBuilder } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');
const { addDragonBall } = require('../../utils/dragonBallManager');

const SYMBOLS = ['bau', 'cua', 'tom', 'ca', 'ga', 'nai'];
const EMOJIS  = { bau: '🎃', cua: '🦀', tom: '🦐', ca: '🐟', ga: '🐔', nai: '🦌' };
const NAMES   = { bau: 'Bầu', cua: 'Cua', tom: 'Tôm', ca: 'Cá', ga: 'Gà', nai: 'Nai' };

module.exports = {
    name: 'baucua',
    aliases: ['bc', 'baucuatomca'],
    cooldown: 3,
    description: '🎲 Bầu Cua với animation lắc đĩa',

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

        const validChoices = ['bau', 'cua', 'tom', 'ca', 'ga', 'nai', 'b', 'c', 't', 'g', 'n'];
        if (!choice || !validChoices.includes(choice))
            return message.reply('❌ Vui lòng chọn linh vật: `bau`, `cua`, `tom`, `ca`, `ga`, `nai`!');

        if (balance < bet)
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);

        await updateBalance(userId, -bet);
        await addGameStats(userId, 'bet', bet);

        const map = { b: 'bau', c: 'cua', t: 'tom', g: 'ga', n: 'nai' };
        const userChoice = choice.length === 1 ? (map[choice] || choice) : choice;

        const reply = await message.reply({ embeds: [new EmbedBuilder()
            .setTitle('🎲 BẦU CUA - ĐANG LẮC...')
            .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${EMOJIS[userChoice]} ${NAMES[userChoice]}**\n\n🥢 Đang lắc đĩa...\n\n[ 🎲🎲🎲 ]`)
            .setColor('#ffd700')
            .setFooter({ text: 'Hyui Casino • Đang lắc...', iconURL: client.user.displayAvatarURL() })] });

        const anims = [
            { frame: '[ 🎲🎲🎲 ]', text: '🥢 Xóc lần 1...' },
            { frame: '[ 🎯🎯🎯 ]', text: '🥢 Xóc lần 2...' },
            { frame: '[ 🎲🎲🎲 ]', text: '🥢 Xóc lần 3...' },
            { frame: '[ 🎯🎯🎯 ]', text: '🎯 Sắp mở...' }
        ];

        for (let i = 0; i < anims.length; i++) {
            await sleep(700);
            await reply.edit({ embeds: [new EmbedBuilder()
                .setTitle('🎲 BẦU CUA - ĐANG LẮC...')
                .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${EMOJIS[userChoice]} ${NAMES[userChoice]}**\n\n${anims[i].text}\n\n${anims[i].frame}`)
                .setColor('#ffd700')
                .setFooter({ text: `Lần xóc ${i + 1}/4 • Hyui Casino`, iconURL: client.user.displayAvatarURL() })] });
        }

        await sleep(800);

        const results   = Array.from({ length: 3 }, () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]);
        const winCount  = results.filter(r => r === userChoice).length;
        let winAmount   = 0;

        if (winCount > 0) {
            winAmount = bet * (winCount + 1);
            await updateBalance(userId, winAmount);
            await addGameStats(userId, 'win', winAmount);
        } else {
            await addGameStats(userId, 'loss', bet);
        }

        await questManager.updateProgress(userId, 'total_games', 1);
        await questManager.updateProgress(userId, 'total_bet', bet);
        if (winCount > 0) await questManager.updateProgress(userId, 'total_win', winAmount);

        const resultEmojis = results.map(r => EMOJIS[r]).join(' ');
        const isTriple     = results[0] === results[1] && results[1] === results[2];
        const newBalance   = await getBalance(userId);

        await reply.edit({ embeds: [new EmbedBuilder()
            .setTitle(isTriple ? '🎉 BỘ BA! 🎉' : (winCount > 0 ? '🏆 THẮNG!' : '💔 THUA!'))
            .setDescription(isTriple
                ? `🎊 **CHÚC MỪNG! BỘ BA ${NAMES[results[0]]}!** 🎊\n## ${resultEmojis}`
                : `## ${resultEmojis}\n${results.map(r => NAMES[r]).join(' • ')}`)
            .setColor(isTriple ? '#ffd700' : winCount > 0 ? '#00ff00' : '#ff0000')
            .addFields(
                { name: '🎯 Bạn chọn', value: `${EMOJIS[userChoice]} ${NAMES[userChoice]}`, inline: true },
                { name: '📊 Trúng', value: `${winCount}/3 lần`, inline: true },
                { name: winCount > 0 ? '💰 Thắng' : '💸 Thua', value: winCount > 0 ? `+${winAmount.toLocaleString()} xu` : `-${bet.toLocaleString()} xu`, inline: true },
                { name: '💳 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp()] });

        if (Math.random() < 0.03) {
            const added = await addDragonBall(userId, 3);
            if (added) message.channel.send(`${message.author} 🐉 Khi chơi Bầu Cua, bạn phát hiện **Ngọc Rồng 3 sao**!`);
        }
    }
};

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
