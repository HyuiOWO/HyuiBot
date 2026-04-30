const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');

module.exports = {
    name: 'crash',
    aliases: ['rocket'],
    cooldown: 5,
    description: '🚀 Crash - Multiplier tăng dần, Cash Out trước khi crash!',
    usage: '<tiền cược/all>',
    examples: ['crash 100', 'crash all'],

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

        // Crash point ngẫu nhiên từ 1.0x đến 5.0x
        const crashPoint = parseFloat((Math.random() * 4 + 1).toFixed(2));
        let currentMultiplier = 1.0;
        let cashedOut = false;
        let cashOutMultiplier = 0;
        let crashed = false;
        let gameEnded = false;

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`crash_cashout_${userId}`)
                .setLabel('💰 CASH OUT')
                .setStyle(ButtonStyle.Success)
                .setEmoji('💵')
        );

        const reply = await message.reply({ 
            embeds: [new EmbedBuilder()
                .setTitle('🚀 CRASH - HYUI CASINO')
                .setDescription(`**Cược: ${bet.toLocaleString()} xu**\n\n🚀 Đang phóng...\n\n## ${currentMultiplier.toFixed(2)}x\n\n💰 Tiền thắng nếu Cash Out: **${bet.toLocaleString()}** xu\n\n*Nhấn CASH OUT để rút tiền!*`)
                .setColor('#ffd700')
                .setFooter({ text: `${message.author.username} • Crash Point bí ẩn...`, iconURL: message.author.displayAvatarURL() })],
            components: [row] 
        });

        // 👉 TĂNG THỜI GIAN LÊN 60 GIÂY (thay vì 30)
        const collector = reply.createMessageComponentCollector({
            filter: i => i.user.id === userId && i.customId === `crash_cashout_${userId}`,
            time: 60000 // 60 giây
        });

        collector.on('collect', async i => {
            if (!cashedOut && !crashed && !gameEnded) {
                cashedOut = true;
                cashOutMultiplier = currentMultiplier;
                gameEnded = true;
                collector.stop('cashout');
                await i.deferUpdate();
            }
        });

        // Game loop
        const interval = setInterval(async () => {
            if (cashedOut || crashed || gameEnded) {
                clearInterval(interval);
                return;
            }

            currentMultiplier = parseFloat((currentMultiplier + 0.15).toFixed(2));

            // 👉 KIỂM TRA CRASH
            if (currentMultiplier >= crashPoint) {
                crashed = true;
                gameEnded = true;
                clearInterval(interval);
                collector.stop('crashed');

                await addGameStats(userId, 'loss', bet);
                await questManager.updateProgress(userId, 'total_games', 1);
                await questManager.updateProgress(userId, 'total_bet', bet);

                const newBalance = await getBalance(userId);
                await reply.edit({ 
                    embeds: [new EmbedBuilder()
                        .setTitle('💥 CRASHED!')
                        .setDescription(`**CRASH tại ${crashPoint}x!**\n\n💥 Bạn thua **${bet.toLocaleString()}** xu!`)
                        .setColor('#ff0000')
                        .setThumbnail('https://media.tenor.com/Tz2Z9x8JXoIAAAAAC/explosion-crash.gif')
                        .addFields(
                            { name: '💥 Crash tại', value: `**${crashPoint}x**`, inline: true },
                            { name: '💸 Thua', value: `${bet.toLocaleString()} xu`, inline: true },
                            { name: '💳 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false }
                        )
                        .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
                        .setTimestamp()], 
                    components: [] 
                });
                return;
            }

            const potential = Math.floor(bet * currentMultiplier);
            const emoji = currentMultiplier >= 3 ? '🔥' : currentMultiplier >= 2 ? '⚡' : '🚀';

            await reply.edit({ 
                embeds: [new EmbedBuilder()
                    .setTitle('🚀 CRASH - ĐANG PHÓNG...')
                    .setDescription(`**Cược: ${bet.toLocaleString()} xu**\n\n${emoji} Đang tăng...\n\n## ${currentMultiplier.toFixed(2)}x\n\n💰 Nếu Cash Out ngay: **+${potential.toLocaleString()}** xu`)
                    .setColor(currentMultiplier >= 3 ? '#ff4400' : currentMultiplier >= 2 ? '#ff8800' : '#ffd700')
                    .setFooter({ text: `${message.author.username} • Nhấn CASH OUT để rút!`, iconURL: message.author.displayAvatarURL() })],
                components: [row] 
            }).catch(() => {});
        }, 1500);

        collector.on('end', async (_, reason) => {
            clearInterval(interval);

            // 👉 NẾU CASH OUT THÀNH CÔNG
            if (reason === 'cashout' && cashedOut) {
                const winAmount = Math.floor(bet * cashOutMultiplier);
                await updateBalance(userId, winAmount);
                await addGameStats(userId, 'win', winAmount);
                await questManager.updateProgress(userId, 'total_games', 1);
                await questManager.updateProgress(userId, 'total_bet', bet);
                await questManager.updateProgress(userId, 'total_win', winAmount);

                const newBalance = await getBalance(userId);
                await reply.edit({ 
                    embeds: [new EmbedBuilder()
                        .setTitle('💰 CASH OUT THÀNH CÔNG!')
                        .setDescription(`**Cash out tại ${cashOutMultiplier.toFixed(2)}x!**\n\n✅ Bạn thắng **${winAmount.toLocaleString()}** xu!`)
                        .setColor('#00ff00')
                        .setThumbnail('https://media.tenor.com/SxJf8n0kV9gAAAAAC/money-cash.gif')
                        .addFields(
                            { name: '💰 Cash Out tại', value: `**${cashOutMultiplier.toFixed(2)}x**`, inline: true },
                            { name: '💥 Crash thật tại', value: `**${crashPoint}x**`, inline: true },
                            { name: '🏆 Thắng', value: `+${winAmount.toLocaleString()} xu`, inline: true },
                            { name: '💳 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false }
                        )
                        .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
                        .setTimestamp()], 
                    components: [] 
                });
                return;
            }

            // 👉 NẾU HẾT THỜI GIAN MÀ KHÔNG CRASH VÀ KHÔNG CASH OUT -> TỰ ĐỘNG CASH OUT
            if (reason === 'time' && !cashedOut && !crashed && !gameEnded) {
                gameEnded = true;
                const autoCashMultiplier = currentMultiplier;
                const winAmount = Math.floor(bet * autoCashMultiplier);
                await updateBalance(userId, winAmount);
                await addGameStats(userId, 'win', winAmount);
                await questManager.updateProgress(userId, 'total_games', 1);
                await questManager.updateProgress(userId, 'total_bet', bet);
                await questManager.updateProgress(userId, 'total_win', winAmount);

                const newBalance = await getBalance(userId);
                await reply.edit({ 
                    embeds: [new EmbedBuilder()
                        .setTitle('⏰ TỰ ĐỘNG CASH OUT!')
                        .setDescription(`**Hết thời gian - Tự động cash out tại ${autoCashMultiplier.toFixed(2)}x!**\n\n✅ Bạn thắng **${winAmount.toLocaleString()}** xu!`)
                        .setColor('#00ff00')
                        .addFields(
                            { name: '💰 Tự động Cash Out tại', value: `**${autoCashMultiplier.toFixed(2)}x**`, inline: true },
                            { name: '💥 Crash thật tại', value: `**${crashPoint}x**`, inline: true },
                            { name: '🏆 Thắng', value: `+${winAmount.toLocaleString()} xu`, inline: true },
                            { name: '💳 Số dư', value: `${newBalance.toLocaleString()} xu`, inline: false }
                        )
                        .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
                        .setTimestamp()], 
                    components: [] 
                });
            }
        });
    }
};