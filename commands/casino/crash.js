const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');

module.exports = {
    name: 'crash',
    aliases: ['rocket'],
    cooldown: 5,
    description: '🚀 Crash - Multiplier tăng dần, Cash Out trước khi crash!',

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

        const crashPoint = parseFloat((Math.random() * 4 + 1).toFixed(2));
        let currentMultiplier = 0.5;
        let cashedOut = false;
        let cashOutMultiplier = 0;
        let crashed = false;

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`crash_cashout_${userId}`)
                .setLabel('💰 CASH OUT')
                .setStyle(ButtonStyle.Success)
        );

        const reply = await message.reply({ embeds: [new EmbedBuilder()
            .setTitle('🚀 CRASH - HYUI CASINO')
            .setDescription(`**Cược: ${bet.toLocaleString()} xu**\n\n🚀 Đang phóng...\n\n## 1.00x\n\n*Nhấn CASH OUT để rút tiền!*`)
            .setColor('#ffd700')
            .setFooter({ text: `${message.author.username} • Crash Point bí ẩn...`, iconURL: message.author.displayAvatarURL() })],
            components: [row] });

        const collector = reply.createMessageComponentCollector({
            filter: i => i.user.id === userId && i.customId === `crash_cashout_${userId}`,
            time: 30000
        });

        collector.on('collect', async i => {
            if (!cashedOut && !crashed) {
                cashedOut = true;
                cashOutMultiplier = currentMultiplier;
                collector.stop('cashout');
                await i.deferUpdate();
            }
        });

        // Game loop
        const interval = setInterval(async () => {
            if (cashedOut || crashed) {
                clearInterval(interval);
                return;
            }

            currentMultiplier = parseFloat((currentMultiplier + 0.1).toFixed(2));

            if (currentMultiplier >= crashPoint) {
                crashed = true;
                clearInterval(interval);
                collector.stop('crashed');

                await addGameStats(userId, 'loss', bet);
                await questManager.updateProgress(userId, 'total_games', 1);
                await questManager.updateProgress(userId, 'total_bet', bet);

                const newBalance = await getBalance(userId);
                await reply.edit({ embeds: [new EmbedBuilder()
                    .setTitle('💥 CRASHED!')
                    .setDescription(`**CRASH tại ${crashPoint}x!**\n\n💥 Bạn thua **${bet.toLocaleString()}** xu!`)
                    .setColor('#ff0000')
                    .addFields(
                        { name: '💥 Crash tại', value: `**${crashPoint}x**`, inline: true },
                        { name: '💸 Thua', value: `${bet.toLocaleString()} xu`, inline: true },
                        { name: '💳 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false }
                    )
                    .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
                    .setTimestamp()], components: [] });
                return;
            }

            const potential = Math.floor(bet * currentMultiplier);
            const emoji = currentMultiplier >= 3 ? '🔥' : currentMultiplier >= 2 ? '⚡' : '🚀';

            await reply.edit({ embeds: [new EmbedBuilder()
                .setTitle('🚀 CRASH - ĐANG PHÓNG...')
                .setDescription(`**Cược: ${bet.toLocaleString()} xu**\n\n${emoji} Đang tăng...\n\n## ${currentMultiplier.toFixed(2)}x\n\nNếu Cash Out ngay: **+${potential.toLocaleString()} xu**`)
                .setColor(currentMultiplier >= 3 ? '#ff4400' : currentMultiplier >= 2 ? '#ff8800' : '#ffd700')
                .setFooter({ text: `${message.author.username} • Nhấn CASH OUT để rút!`, iconURL: message.author.displayAvatarURL() })],
                components: [row] }).catch(() => {});
        }, 1500);

        collector.on('end', async (_, reason) => {
            clearInterval(interval);

            if (reason === 'cashout' && cashedOut) {
                const winAmount = Math.floor(bet * cashOutMultiplier);
                await updateBalance(userId, winAmount);
                await addGameStats(userId, 'win', winAmount);
                await questManager.updateProgress(userId, 'total_games', 1);
                await questManager.updateProgress(userId, 'total_bet', bet);
                await questManager.updateProgress(userId, 'total_win', winAmount);

                const newBalance = await getBalance(userId);
                await reply.edit({ embeds: [new EmbedBuilder()
                    .setTitle('💰 CASH OUT THÀNH CÔNG!')
                    .setDescription(`**Cash out tại ${cashOutMultiplier.toFixed(2)}x!**\n\n✅ Bạn thắng **${winAmount.toLocaleString()}** xu!`)
                    .setColor('#00ff00')
                    .addFields(
                        { name: '💰 Cash Out tại', value: `**${cashOutMultiplier.toFixed(2)}x**`, inline: true },
                        { name: '💥 Crash thật tại', value: `**${crashPoint}x**`, inline: true },
                        { name: '🏆 Thắng', value: `+${winAmount.toLocaleString()} xu`, inline: true },
                        { name: '💳 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false }
                    )
                    .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
                    .setTimestamp()], components: [] });
            } else if (reason === 'time' && !cashedOut && !crashed) {
                await updateBalance(userId, bet);
                await reply.edit({ embeds: [new EmbedBuilder()
                    .setTitle('⏰ HẾT THỜI GIAN')
                    .setDescription(`**Hoàn ${bet.toLocaleString()} xu**`)
                    .setColor('#ffd700')], components: [] });
            }
        });
    }
};
