const { EmbedBuilder } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');

const DICE_EMOJIS = ['', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'];

module.exports = {
    name: 'dice',
    aliases: ['xucxac', 'doan'],
    cooldown: 3,
    description: '🎲 Đoán số xúc xắc (1-6) - thắng x6',

    async execute(message, args, client) {
        const userId = message.author.id;
        let balance = await getBalance(userId);
        let bet = args[0]?.toLowerCase();
        const choice = parseInt(args[1]);

        if (bet === 'all' || bet === 'allin' || bet === 'tat') {
            bet = Math.min(balance, 50000);
            if (bet < 10) return message.reply('❌ Bạn cần ít nhất 10 xu để chơi!');
        } else bet = parseInt(bet);

        if (!bet || bet < 10 || bet > 50000)
            return message.reply('❌ Vui lòng nhập tiền cược từ 10 đến 50000!');

        if (!choice || choice < 1 || choice > 6)
            return message.reply('❌ Vui lòng chọn số từ 1 đến 6!\nVí dụ: `hyui dice 100 3`');

        if (balance < bet)
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);

        await updateBalance(userId, -bet);
        await addGameStats(userId, 'bet', bet);

        const reply = await message.reply({ embeds: [new EmbedBuilder()
            .setTitle('🎲 XÚC XẮC - ĐANG LĂN...')
            .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào số ${DICE_EMOJIS[choice]}**\n\n🎲 Đang lăn xúc xắc...\n\n[ 🎲 ]`)
            .setColor('#ffd700')
            .setFooter({ text: 'Hyui Casino • Đang lăn...', iconURL: client.user.displayAvatarURL() })] });

        const anims = [
            { frame: '[ ⚀ ]', text: '🎯 Lăn lần 1...' },
            { frame: '[ ⚃ ]', text: '🎯 Lăn lần 2...' },
            { frame: '[ ⚁ ]', text: '🎯 Lăn lần 3...' },
            { frame: '[ ⚄ ]', text: '🎯 Lăn lần 4...' },
            { frame: '[ ⚂ ]', text: '🎯 Sắp dừng...' }
        ];

        for (let i = 0; i < anims.length; i++) {
            await sleep(600);
            await reply.edit({ embeds: [new EmbedBuilder()
                .setTitle('🎲 XÚC XẮC - ĐANG LĂN...')
                .setDescription(`**${message.author.username} đặt ${bet.toLocaleString()} xu vào số ${DICE_EMOJIS[choice]}**\n\n${anims[i].text}\n\n${anims[i].frame}`)
                .setColor('#ffd700')
                .setFooter({ text: `Lần lăn ${i + 1}/5 • Hyui Casino`, iconURL: client.user.displayAvatarURL() })] });
        }

        await sleep(800);

        const result = Math.floor(Math.random() * 6) + 1;
        const won = result === choice;
        let winAmount = 0;

        if (won) {
            winAmount = bet * 6;
            await updateBalance(userId, winAmount);
            await addGameStats(userId, 'win', winAmount);
        } else {
            await addGameStats(userId, 'loss', bet);
        }

        await questManager.updateProgress(userId, 'total_games', 1);
        await questManager.updateProgress(userId, 'total_bet', bet);
        if (won) await questManager.updateProgress(userId, 'total_win', winAmount);

        const newBalance = await getBalance(userId);

        await reply.edit({ embeds: [new EmbedBuilder()
            .setTitle(won ? '🎉 ĐOÁN ĐÚNG! X6!' : '💔 ĐOÁN SAI!')
            .setDescription(`## ${DICE_EMOJIS[result]}\n**Kết quả: ${result}**`)
            .setColor(won ? '#00ff00' : '#ff0000')
            .setThumbnail(won
                ? 'https://media.tenor.com/YRl1nHjq9QkAAAAAC/success.gif'
                : 'https://media.tenor.com/X2j0YQkPq4EAAAAAC/fail.gif')
            .addFields(
                { name: '🎯 Bạn chọn', value: `${DICE_EMOJIS[choice]} (${choice})`, inline: true },
                { name: '🎲 Kết quả', value: `${DICE_EMOJIS[result]} (${result})`, inline: true },
                { name: won ? '💰 Thắng' : '💸 Thua', value: won ? `+${winAmount.toLocaleString()} xu (x6)` : `-${bet.toLocaleString()} xu`, inline: true },
                { name: '💳 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false }
            )
            .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp()] });
    }
};

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
