const { EmbedBuilder } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');
const { addDragonBall } = require('../../utils/dragonBallManager');

module.exports = {
    name: 'taixiu',
    aliases: ['tx', 'sicbo'],
    cooldown: 3,
    description: '🎲 Tài Xỉu - Tổng 3 xúc xắc: Tài (11-17) hoặc Xỉu (4-10)',
    usage: '<tiền cược/all> <tai/xiu>',
    examples: ['taixiu 100 tai', 'taixiu all xiu'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const balance = getBalance(userId);
        let bet = args[0]?.toLowerCase();
        const choice = args[1]?.toLowerCase();
        
        if (bet === 'all' || bet === 'allin' || bet === 'tat') {
            bet = balance;
            if (bet < 10) return message.reply('❌ Bạn cần ít nhất 10 xu để chơi!');
            if (bet > 50000) bet = 50000;
        } else {
            bet = parseInt(bet);
        }
        
        if (!bet || bet < 10 || bet > 50000) {
            return message.reply('❌ Vui lòng nhập tiền cược từ 10 đến 50000! (hoặc `all` để tất tay)');
        }
        
        if (!choice || !['tai', 'xiu', 't', 'x'].includes(choice)) {
            return message.reply('❌ Vui lòng chọn `tai` hoặc `xiu`!');
        }
        
        if (balance < bet) {
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);
        }
        
        updateBalance(userId, -bet);
        addGameStats(userId, 'bet', bet);
        
        let userChoice = choice[0] === 't' ? 'tai' : 'xiu';
        const diceEmojis = ['', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'];
        
        const loadingEmbed = new EmbedBuilder()
            .setTitle('🎲 TÀI XỈU - ĐANG LẮC...')
            .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${userChoice === 'tai' ? '📈 TÀI' : '📉 XỈU'}**\n\n🎲 Đang lắc xúc xắc...`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/PXXxTqHpS2sAAAAAC/dice-rolling.gif')
            .setFooter({ text: 'Hyui Casino • Đang lắc...', iconURL: client.user.displayAvatarURL() });
        
        const reply = await message.reply({ embeds: [loadingEmbed] });
        
        const animations = [
            { dice: ['🎲', '🎲', '🎲'], text: '🎯 Lắc lần 1...' },
            { dice: ['⚀', '⚁', '⚂'], text: '🎯 Lắc lần 2...' },
            { dice: ['⚃', '⚄', '⚀'], text: '🎯 Lắc lần 3...' },
            { dice: ['⚁', '⚂', '⚃'], text: '🎯 Sắp ra kết quả...' }
        ];
        
        for (let i = 0; i < animations.length; i++) {
            await sleep(800);
            const animEmbed = new EmbedBuilder()
                .setTitle('🎲 TÀI XỈU - ĐANG LẮC...')
                .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${userChoice === 'tai' ? '📈 TÀI' : '📉 XỈU'}**\n\n${animations[i].text}\n**${animations[i].dice.join('  ')}**`)
                .setColor('#ffd700')
                .setThumbnail('https://media.tenor.com/PXXxTqHpS2sAAAAAC/dice-rolling.gif')
                .setFooter({ text: `Lần lắc ${i + 1}/4 • Hyui Casino`, iconURL: client.user.displayAvatarURL() });
            await reply.edit({ embeds: [animEmbed] });
        }
        
        await sleep(800);
        
        const dice1 = Math.floor(Math.random() * 6) + 1;
        const dice2 = Math.floor(Math.random() * 6) + 1;
        const dice3 = Math.floor(Math.random() * 6) + 1;
        const total = dice1 + dice2 + dice3;
        
        const isTai = total >= 11 && total <= 17;
        const won = (userChoice === 'tai' && isTai) || (userChoice === 'xiu' && !isTai);
        
        let winAmount = 0;
        if (won) {
            winAmount = bet * 2;
            updateBalance(userId, winAmount);
            addGameStats(userId, 'win', winAmount);
        } else {
            addGameStats(userId, 'loss', bet);
        }
        
        questManager.updateProgress(userId, 'taixiu', 1);
        questManager.updateProgress(userId, 'total_games', 1);
        questManager.updateProgress(userId, 'total_bet', bet);
        if (won) questManager.updateProgress(userId, 'total_win', winAmount);
        
        const resultText = isTai ? 'TÀI' : 'XỈU';
        const isTriple = dice1 === dice2 && dice2 === dice3;
        
        const finalEmbed = new EmbedBuilder()
            .setTitle(isTriple ? '🎉 BỘ BA! 🎉' : (won ? '🏆 THẮNG!' : '💔 THUA!'))
            .setDescription(`**${diceEmojis[dice1]}  ${diceEmojis[dice2]}  ${diceEmojis[dice3]}**\n## Tổng: ${total} (${resultText})`)
            .setColor(won ? '#00ff00' : '#ff0000')
            .setThumbnail(won ? 'https://media.tenor.com/SxJf8n0kV9gAAAAAC/win-money.gif' : 'https://media.tenor.com/Tz2Z9x8JXoIAAAAAC/lose-fail.gif')
            .addFields(
                { name: '🎯 Bạn chọn', value: userChoice === 'tai' ? '📈 TÀI' : '📉 XỈU', inline: true },
                { name: '🎲 Kết quả', value: resultText, inline: true },
                { name: won ? '💰 Thắng' : '💸 Thua', value: won ? `+${winAmount.toLocaleString()} xu` : `-${bet.toLocaleString()} xu`, inline: true },
                { name: '💳 Số dư', value: `${getBalance(userId).toLocaleString()} xu`, inline: false }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        if (isTriple) {
            finalEmbed.setColor('#ffd700');
            finalEmbed.setDescription(`🎊 **CHÚC MỪNG! BỘ BA ${dice1}!** 🎊\n**${diceEmojis[dice1]}  ${diceEmojis[dice2]}  ${diceEmojis[dice3]}**\n## Tổng: ${total} (${resultText})`);
        }
        
        await reply.edit({ embeds: [finalEmbed] });
        
        // 🐉 Ngọc Rồng 5 sao (3%)
        if (Math.random() < 0.03) {
            const added = addDragonBall(userId, 5);
            if (added) {
                message.channel.send(`${message.author} 🐉 Khi chơi Tài Xỉu, bạn nhặt được **Ngọc Rồng 5 sao**!`);
            }
        }
    }
};

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }