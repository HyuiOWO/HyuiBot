const { EmbedBuilder } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');

module.exports = {
    name: 'dice',
    aliases: ['xucxac', 'xucsac', 'doan'],
    cooldown: 3,
    description: '🎲 Đoán số xúc xắc với animation lăn',
    usage: '<tiền cược/all> <số 1-6>',
    examples: ['dice 100 3', 'dice 200 6', 'dice all 3'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const balance = getBalance(userId);
        let bet = args[0]?.toLowerCase();
        const guess = parseInt(args[1]);
        
        // 👉 KIỂM TRA ALLIN
        if (bet === 'all' || bet === 'allin' || bet === 'tat') {
            bet = balance;
            if (bet < 10) {
                return message.reply('❌ Bạn cần ít nhất 10 xu để chơi!');
            }
            if (bet > 50000) bet = 50000;
        } else {
            bet = parseInt(bet);
        }
        
        if (!bet || bet < 10 || bet > 50000) {
            return message.reply('❌ Vui lòng nhập tiền cược từ 10 đến 50000! (hoặc `all` để tất tay)');
        }
        
        if (!guess || guess < 1 || guess > 6) {
            return message.reply('❌ Vui lòng đoán số từ 1 đến 6!\nVí dụ: `hyui dice 100 3` hoặc `hyui dice all 6`');
        }
        
        if (balance < bet) {
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);
        }
        
        updateBalance(userId, -bet);
        addGameStats(userId, 'bet', bet);
        
        const diceEmojis = ['', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'];
        
        const loadingEmbed = new EmbedBuilder()
            .setTitle('🎲 DICE - ĐANG LĂN...')
            .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu đoán số ${diceEmojis[guess]}**\n\n🎯 Đang lăn xúc xắc...\n\n[ 🎲 ]`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/k4Px0vD9pzAAAAAC/dice-roll.gif')
            .setFooter({ text: 'Hyui Casino • Đang lăn...', iconURL: client.user.displayAvatarURL() });
        
        const reply = await message.reply({ embeds: [loadingEmbed] });
        
        const rollAnimations = [
            { frame: '⚀', text: '🎯 Lăn lần 1...' },
            { frame: '⚂', text: '💫 Lăn lần 2...' },
            { frame: '⚄', text: '💫 Lăn lần 3...' },
            { frame: '⚁', text: '💫 Lăn lần 4...' },
            { frame: '⚃', text: '🎯 Sắp dừng...' }
        ];
        
        for (let i = 0; i < rollAnimations.length; i++) {
            await sleep(500);
            
            const animEmbed = new EmbedBuilder()
                .setTitle('🎲 DICE - ĐANG LĂN...')
                .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu đoán số ${diceEmojis[guess]}**\n\n${rollAnimations[i].text}\n\n## ${rollAnimations[i].frame}`)
                .setColor('#ffd700')
                .setThumbnail('https://media.tenor.com/k4Px0vD9pzAAAAAC/dice-roll.gif')
                .setFooter({ text: `Lần lăn ${i + 1}/5 • Hyui Casino`, iconURL: client.user.displayAvatarURL() });
            
            await reply.edit({ embeds: [animEmbed] });
        }
        
        await sleep(600);
        
        const result = Math.floor(Math.random() * 6) + 1;
        const won = guess === result;
        
        let winAmount = 0;
        if (won) {
            winAmount = bet * 6;
            updateBalance(userId, winAmount);
            addGameStats(userId, 'win', winAmount);
        } else {
            addGameStats(userId, 'loss', bet);
        }
        
        questManager.updateProgress(userId, 'dice', 1);
        questManager.updateProgress(userId, 'total_games', 1);
        questManager.updateProgress(userId, 'total_bet', bet);
        if (won) {
            questManager.updateProgress(userId, 'total_win', winAmount);
        }
        
        const finalEmbed = new EmbedBuilder()
            .setTitle(won ? '🏆 ĐOÁN ĐÚNG!' : '💔 ĐOÁN SAI!')
            .setDescription(`## ${diceEmojis[result]}`)
            .setColor(won ? '#00ff00' : '#ff0000')
            .setThumbnail(won ? 'https://media.tenor.com/WRQ8gS_1R0UAAAAAC/dice-win.gif' : 'https://media.tenor.com/7UeO0PxZGqAAAAAC/dice-lose.gif')
            .addFields(
                { name: '🎯 Bạn đoán', value: diceEmojis[guess], inline: true },
                { name: '🎲 Kết quả', value: diceEmojis[result], inline: true },
                { name: won ? '💰 Thắng' : '💸 Thua', value: won ? `+${winAmount.toLocaleString()} xu` : `-${bet.toLocaleString()} xu`, inline: true },
                { name: '💳 Số dư', value: `${getBalance(userId).toLocaleString()} xu`, inline: false }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        await reply.edit({ embeds: [finalEmbed] });
    }
};

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}