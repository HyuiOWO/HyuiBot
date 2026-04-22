const { EmbedBuilder } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');

module.exports = {
    name: 'coinflip',
    aliases: ['cf', 'tungxu', 'coin'],
    cooldown: 3,
    description: '🪙 Tung đồng xu với animation xoay',
    usage: '<tiền cược/all> <heads/tails>',
    examples: ['coinflip 100 heads', 'coinflip 200 tails', 'coinflip all heads'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const balance = getBalance(userId);
        let bet = args[0]?.toLowerCase();
        const choice = args[1]?.toLowerCase();
        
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
        
        if (!choice || !['heads', 'tails', 'sap', 'ngua', 'h', 't'].includes(choice)) {
            return message.reply('❌ Vui lòng chọn `heads` (sấp) hoặc `tails` (ngửa)!\nVí dụ: `hyui coinflip 100 heads` hoặc `hyui coinflip all tails`');
        }
        
        if (balance < bet) {
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);
        }
        
        updateBalance(userId, -bet);
        addGameStats(userId, 'bet', bet);
        
        let userChoice = choice;
        if (['heads', 'h', 'sap'].includes(choice)) userChoice = 'heads';
        if (['tails', 't', 'ngua'].includes(choice)) userChoice = 'tails';
        
        const loadingEmbed = new EmbedBuilder()
            .setTitle('🪙 COINFLIP - ĐANG TUNG...')
            .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${userChoice === 'heads' ? '🪙 SẤP' : '🪙 NGỬA'}**\n\n💫 Đang tung xu...\n\n🎲 [   🪙   ]`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/2nYd4Q3xhv0AAAAAC/coin-flip.gif')
            .setFooter({ text: 'Hyui Casino • Đang xoay...', iconURL: client.user.displayAvatarURL() });
        
        const reply = await message.reply({ embeds: [loadingEmbed] });
        
        const flipAnimations = [
            { frame: '[   🪙   ]', text: '🎯 Đang tung...' },
            { frame: '[  🪙🔄  ]', text: '💫 Xoay lần 1...' },
            { frame: '[ 🔄🪙 ]', text: '💫 Xoay lần 2...' },
            { frame: '[  🪙🔄  ]', text: '💫 Xoay lần 3...' },
            { frame: '[   🪙   ]', text: '🎯 Sắp ra kết quả...' }
        ];
        
        for (let i = 0; i < flipAnimations.length; i++) {
            await sleep(600);
            
            const animEmbed = new EmbedBuilder()
                .setTitle('🪙 COINFLIP - ĐANG TUNG...')
                .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào ${userChoice === 'heads' ? '🪙 SẤP' : '🪙 NGỬA'}**\n\n${flipAnimations[i].text}\n\n${flipAnimations[i].frame}`)
                .setColor('#ffd700')
                .setThumbnail('https://media.tenor.com/2nYd4Q3xhv0AAAAAC/coin-flip.gif')
                .setFooter({ text: `Lần xoay ${i + 1}/5 • Hyui Casino`, iconURL: client.user.displayAvatarURL() });
            
            await reply.edit({ embeds: [animEmbed] });
        }
        
        await sleep(800);
        
        const result = Math.random() < 0.5 ? 'heads' : 'tails';
        const won = userChoice === result;
        
        let winAmount = 0;
        if (won) {
            winAmount = bet * 2;
            updateBalance(userId, winAmount);
            addGameStats(userId, 'win', winAmount);
        } else {
            addGameStats(userId, 'loss', bet);
        }
        
        questManager.updateProgress(userId, 'coinflip', 1);
        questManager.updateProgress(userId, 'total_games', 1);
        questManager.updateProgress(userId, 'total_bet', bet);
        if (won) {
            questManager.updateProgress(userId, 'total_win', winAmount);
        }
        
        const resultEmoji = result === 'heads' ? '🪙 SẤP' : '🪙 NGỬA';
        const finalFrame = result === 'heads' ? '[ 👤🪙 ]' : '[ 🪙👤 ]';
        
        const finalEmbed = new EmbedBuilder()
            .setTitle(won ? '🏆 THẮNG!' : '💔 THUA!')
            .setDescription(`**${finalFrame}**\n\n## Kết quả: ${resultEmoji}`)
            .setColor(won ? '#00ff00' : '#ff0000')
            .setThumbnail(won ? 'https://media.tenor.com/YRl1nHjq9QkAAAAAC/coin-flip-heads.gif' : 'https://media.tenor.com/k4Px0vD9pzAAAAAC/coin-tails.gif')
            .addFields(
                { name: '🎯 Bạn chọn', value: userChoice === 'heads' ? '🪙 Sấp' : '🪙 Ngửa', inline: true },
                { name: '🎲 Kết quả', value: resultEmoji, inline: true },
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