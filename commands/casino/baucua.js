const { EmbedBuilder } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');
const { addDragonBall } = require('../../utils/dragonBallManager');

const SYMBOLS = ['bau', 'cua', 'tom', 'ca', 'ga', 'nai'];
const EMOJIS = { 'bau': '🎃', 'cua': '🦀', 'tom': '🦐', 'ca': '🐟', 'ga': '🐔', 'nai': '🦌' };
const NAMES = { 'bau': 'Bầu', 'cua': 'Cua', 'tom': 'Tôm', 'ca': 'Cá', 'ga': 'Gà', 'nai': 'Nai' };

module.exports = {
    name: 'baucua',
    aliases: ['bc', 'baucuatomca'],
    cooldown: 3,
    description: '🎲 Bầu Cua với animation lắc đĩa',
    usage: '<tiền cược/all> <linh vật>',
    examples: ['baucua 100 bau', 'baucua all ca'],
    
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
        
        const validChoices = ['bau', 'cua', 'tom', 'ca', 'ga', 'nai', 'b', 'c', 't', 'g', 'n'];
        if (!choice || !validChoices.includes(choice)) {
            return message.reply('❌ Vui lòng chọn linh vật: `bau`, `cua`, `tom`, `ca`, `ga`, `nai`!');
        }
        
        if (balance < bet) {
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);
        }
        
        updateBalance(userId, -bet);
        addGameStats(userId, 'bet', bet);
        
        let userChoice = choice;
        if (choice.length === 1) {
            const map = { 'b': 'bau', 'c': 'cua', 't': 'tom', 'g': 'ga', 'n': 'nai' };
            userChoice = map[choice] || choice;
        }
        
        const loadingEmbed = new EmbedBuilder()
            .setTitle('🎲 BẦU CUA - ĐANG LẮC...')
            .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${EMOJIS[userChoice]} ${NAMES[userChoice]}**\n\n🥢 Đang lắc đĩa...\n\n[ 🎲🎲🎲 ]`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/2l4_h5W0L-kAAAAAC/dice-shaking.gif')
            .setFooter({ text: 'Hyui Casino • Đang lắc...', iconURL: client.user.displayAvatarURL() });
        
        const reply = await message.reply({ embeds: [loadingEmbed] });
        
        const shakeAnimations = [
            { frame: '[ 🎲🎲🎲 ]', text: '🥢 Xóc lần 1...' },
            { frame: '[ 🎯🎯🎯 ]', text: '🥢 Xóc lần 2...' },
            { frame: '[ 🎲🎲🎲 ]', text: '🥢 Xóc lần 3...' },
            { frame: '[ 🎯🎯🎯 ]', text: '🎯 Sắp mở...' }
        ];
        
        for (let i = 0; i < shakeAnimations.length; i++) {
            await sleep(700);
            const animEmbed = new EmbedBuilder()
                .setTitle('🎲 BẦU CUA - ĐANG LẮC...')
                .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${EMOJIS[userChoice]} ${NAMES[userChoice]}**\n\n${shakeAnimations[i].text}\n\n${shakeAnimations[i].frame}`)
                .setColor('#ffd700')
                .setThumbnail('https://media.tenor.com/2l4_h5W0L-kAAAAAC/dice-shaking.gif')
                .setFooter({ text: `Lần xóc ${i + 1}/4 • Hyui Casino`, iconURL: client.user.displayAvatarURL() });
            await reply.edit({ embeds: [animEmbed] });
        }
        
        await sleep(800);
        
        const results = [];
        for (let i = 0; i < 3; i++) {
            results.push(SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]);
        }
        
        const winCount = results.filter(r => r === userChoice).length;
        let winAmount = 0;
        
        if (winCount > 0) {
            winAmount = bet * (winCount + 1);
            updateBalance(userId, winAmount);
            addGameStats(userId, 'win', winAmount);
        } else {
            addGameStats(userId, 'loss', bet);
        }
        
        questManager.updateProgress(userId, 'baucua', 1);
        questManager.updateProgress(userId, 'total_games', 1);
        questManager.updateProgress(userId, 'total_bet', bet);
        if (winCount > 0) questManager.updateProgress(userId, 'total_win', winAmount);
        
        const resultEmojis = results.map(r => EMOJIS[r]).join(' ');
        const isTriple = results[0] === results[1] && results[1] === results[2];
        
        const finalEmbed = new EmbedBuilder()
            .setTitle(isTriple ? '🎉 BỘ BA! 🎉' : (winCount > 0 ? '🏆 THẮNG!' : '💔 THUA!'))
            .setDescription(`## ${resultEmojis}\n${results.map(r => NAMES[r]).join(' • ')}`)
            .setColor(winCount > 0 ? '#00ff00' : '#ff0000')
            .setThumbnail(winCount > 0 ? 'https://media.tenor.com/YQ0cLZVkOcgAAAAAC/win-casino.gif' : 'https://media.tenor.com/Tz2Z9x8JXoIAAAAAC/lose-fail.gif')
            .addFields(
                { name: '🎯 Bạn chọn', value: `${EMOJIS[userChoice]} ${NAMES[userChoice]}`, inline: true },
                { name: '📊 Trúng', value: `${winCount}/3 lần`, inline: true },
                { name: winCount > 0 ? '💰 Thắng' : '💸 Thua', value: winCount > 0 ? `+${winAmount.toLocaleString()} xu` : `-${bet.toLocaleString()} xu`, inline: true },
                { name: '💳 Số dư', value: `${getBalance(userId).toLocaleString()} xu`, inline: false }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        if (isTriple) {
            finalEmbed.setColor('#ffd700');
            finalEmbed.setDescription(`🎊 **CHÚC MỪNG! BỘ BA ${NAMES[results[0]]}!** 🎊\n## ${resultEmojis}`);
        }
        
        await reply.edit({ embeds: [finalEmbed] });
        
        // 🐉 Ngọc Rồng 3 sao (3%)
        if (Math.random() < 0.03) {
            const added = addDragonBall(userId, 3);
            if (added) {
                message.channel.send(`${message.author} 🐉 Khi chơi Bầu Cua, bạn phát hiện **Ngọc Rồng 3 sao**!`);
            }
        }
    }
};

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }