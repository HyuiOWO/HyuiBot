const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const { getGameGif } = require('../../utils/embed');

module.exports = {
    name: 'crash',
    aliases: ['rocket'],
    cooldown: 5,
    description: '🚀 Game Crash - Rút tiền trước khi tên lửa nổ',
    usage: '<tiền cược>',
    examples: ['crash 100', 'crash 500'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const bet = parseInt(args[0]);
        
        if (!bet || bet < 10 || bet > 50000) {
            return message.reply('❌ Vui lòng nhập tiền cược từ 10 đến 50000!');
        }
        
        const balance = getBalance(userId);
        if (balance < bet) {
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);
        }
        
        updateBalance(userId, -bet);
        addGameStats(userId, 'bet', bet);
        
        // Crash point ngẫu nhiên (1.0x - 10.0x)
        const crashPoint = parseFloat((Math.random() * 4 + 1).toFixed(2));
        let currentMultiplier = 1.00;
        let hasCrashed = false;
        let hasCashedOut = false;
        
        const gifUrl = getGameGif('crash');
        
        const embed = new EmbedBuilder()
            .setTitle('🚀 CRASH - HYUI CASINO')
            .setDescription(`**Tên lửa đang bay...**\n\n📈 Hệ số hiện tại: **${currentMultiplier.toFixed(2)}x**\n💰 Tiền thắng: **${bet.toLocaleString()}** xu`)
            .setColor('#00ff00')
            .setThumbnail(gifUrl)
            .setFooter({ text: `${message.author.username} • Nhấn CASH OUT để rút tiền!`, iconURL: message.author.displayAvatarURL() });
        
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`crash_cashout_${userId}`)
                .setLabel('💰 CASH OUT')
                .setStyle(ButtonStyle.Success)
                .setEmoji('💵')
        );
        
        const reply = await message.reply({ embeds: [embed], components: [row] });
        
        // Animation loop
        const interval = setInterval(async () => {
            if (hasCrashed || hasCashedOut) {
                clearInterval(interval);
                return;
            }
            
            currentMultiplier += 0.15;
            
            if (currentMultiplier >= crashPoint) {
                hasCrashed = true;
                clearInterval(interval);
                
                addGameStats(userId, 'loss', bet);
                
                const crashEmbed = new EmbedBuilder()
                    .setTitle('💥 CRASH! TÊN LỬA ĐÃ NỔ!')
                    .setDescription(`**Bạn đã thua ${bet.toLocaleString()} xu!**\n\n💥 Nổ ở: **${crashPoint.toFixed(2)}x**`)
                    .setColor('#ff0000')
                    .setImage('https://media.tenor.com/Tz2Z9x8JXoIAAAAAC/explosion-crash.gif')
                    .addFields(
                        { name: '💰 Số dư', value: `${getBalance(userId).toLocaleString()} xu`, inline: false }
                    )
                    .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() });
                
                await reply.edit({ embeds: [crashEmbed], components: [] });
                return;
            }
            
            const winAmount = Math.floor(bet * currentMultiplier);
            
            const updatedEmbed = new EmbedBuilder()
                .setTitle('🚀 CRASH - HYUI CASINO')
                .setDescription(`**Tên lửa đang bay...**\n\n📈 Hệ số: **${currentMultiplier.toFixed(2)}x**\n💰 Tiền thắng: **${winAmount.toLocaleString()}** xu\n\n⚠️ Cẩn thận! Có thể nổ bất cứ lúc nào!`)
                .setColor(currentMultiplier > 2 ? '#ffd700' : '#00ff00')
                .setThumbnail(gifUrl)
                .setFooter({ text: `${message.author.username} • Nhấn CASH OUT để rút tiền!`, iconURL: message.author.displayAvatarURL() });
            
            await reply.edit({ embeds: [updatedEmbed], components: [row] });
        }, 1500);
        
        // Button collector
        const filter = i => i.customId === `crash_cashout_${userId}` && i.user.id === userId;
        const collector = reply.createMessageComponentCollector({ filter, time: 30000 });
        
        collector.on('collect', async i => {
            if (hasCrashed || hasCashedOut) return;
            
            hasCashedOut = true;
            clearInterval(interval);
            collector.stop();
            
            const winAmount = Math.floor(bet * currentMultiplier);
            updateBalance(userId, winAmount);
            addGameStats(userId, 'win', winAmount);
            
            const cashoutEmbed = new EmbedBuilder()
                .setTitle('💰 CASH OUT THÀNH CÔNG!')
                .setDescription(`**Bạn đã rút ở ${currentMultiplier.toFixed(2)}x và thắng ${winAmount.toLocaleString()} xu!**\n\n🎯 Điểm nổ: **${crashPoint.toFixed(2)}x**`)
                .setColor('#00ff00')
                .setThumbnail('https://media.tenor.com/SxJf8n0kV9gAAAAAC/money-cash.gif')
                .addFields(
                    { name: '💰 Số dư mới', value: `${getBalance(userId).toLocaleString()} xu`, inline: false }
                )
                .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() });
            
            await i.update({ embeds: [cashoutEmbed], components: [] });
        });
        
        collector.on('end', async () => {
            if (!hasCrashed && !hasCashedOut) {
                clearInterval(interval);
                
                // Hoàn tiền nếu timeout
                updateBalance(userId, bet);
                
                const timeoutEmbed = new EmbedBuilder()
                    .setTitle('⏰ HẾT THỜI GIAN')
                    .setDescription(`**Hoàn ${bet.toLocaleString()} xu**`)
                    .setColor('#ffd700');
                
                await reply.edit({ embeds: [timeoutEmbed], components: [] });
            }
        });
    }
};