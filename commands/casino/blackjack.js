const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');

const SUITS  = ['♠️', '♥️', '♦️', '♣️'];
const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

class BlackjackGame {
    constructor(bet) {
        this.bet = bet;
        this.deck = [];
        this.playerCards = [];
        this.dealerCards = [];
        this.gameOver = false;
        for (let s of SUITS) for (let v of VALUES) this.deck.push({ suit: s, value: v });
        for (let i = this.deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
        }
    }
    draw() { return this.deck.pop(); }
    cardValue(card) {
        if (['J','Q','K'].includes(card.value)) return 10;
        if (card.value === 'A') return 11;
        return parseInt(card.value);
    }
    hand(cards) {
        let v = 0, aces = 0;
        for (let c of cards) { if (c.value === 'A') { aces++; v += 11; } else v += this.cardValue(c); }
        while (v > 21 && aces > 0) { v -= 10; aces--; }
        return v;
    }
    fmt(cards, hideFirst = false) {
        if (hideFirst) return `🎴 **??** | ${cards.slice(1).map(c => `${c.value}${c.suit}`).join(' | ')}`;
        return cards.map(c => `${c.value}${c.suit}`).join(' | ');
    }
    start() {
        this.playerCards = [this.draw(), this.draw()];
        this.dealerCards = [this.draw(), this.draw()];
    }
    hit() {
        this.playerCards.push(this.draw());
        const v = this.hand(this.playerCards);
        if (v > 21) { this.gameOver = true; return { bust: true, value: v }; }
        return { bust: false, value: v };
    }
    stand() {
        let dv = this.hand(this.dealerCards);
        while (dv < 17) { this.dealerCards.push(this.draw()); dv = this.hand(this.dealerCards); }
        this.gameOver = true;
        const pv = this.hand(this.playerCards);
        let result = dv > 21 || pv > dv ? 'win' : pv < dv ? 'lose' : 'push';
        return { result, playerValue: pv, dealerValue: dv };
    }
}

module.exports = {
    name: 'blackjack',
    aliases: ['bj', '21', 'xidach'],
    cooldown: 5,
    description: '🃏 Chơi Blackjack (21 điểm) với dealer',

    async execute(message, args, client) {
        const userId = message.author.id;
        let balance = await getBalance(userId);
        let bet = args[0]?.toLowerCase();

        if (bet === 'all' || bet === 'allin' || bet === 'tat') {
            bet = Math.min(balance, 50000);
            if (bet < 10) return message.reply('❌ Bạn cần ít nhất 10 xu để chơi!');
        } else bet = parseInt(bet);

        if (!bet || bet < 10 || bet > 50000)
            return message.reply('❌ Vui lòng nhập tiền cược từ 10 đến 50000! (hoặc `all` để tất tay)');

        if (balance < bet)
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);

        await updateBalance(userId, -bet);
        await addGameStats(userId, 'bet', bet);

        const game = new BlackjackGame(bet);
        game.start();
        const pv = game.hand(game.playerCards);

        // Blackjack ngay
        if (pv === 21) {
            const winAmount = Math.floor(bet * 2.5);
            await updateBalance(userId, winAmount);
            await addGameStats(userId, 'win', winAmount);
            await questManager.updateProgress(userId, 'total_games', 1);
            await questManager.updateProgress(userId, 'total_bet', bet);
            await questManager.updateProgress(userId, 'total_win', winAmount);
            return message.reply({ embeds: [new EmbedBuilder()
                .setTitle('🃏 BLACKJACK!')
                .setDescription(`**BLACKJACK! Bạn thắng ${winAmount.toLocaleString()} xu!**`)
                .setColor('#00ff00')
                .addFields(
                    { name: '👤 Bài của bạn', value: `${game.fmt(game.playerCards)} (${pv} điểm)`, inline: false },
                    { name: '🤖 Bài Dealer', value: `${game.fmt(game.dealerCards)} (${game.hand(game.dealerCards)} điểm)`, inline: false },
                    { name: '💰 Thắng', value: `+${winAmount.toLocaleString()} xu`, inline: true }
                )] });
        }

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`bj_hit_${userId}_${bet}`).setLabel('🎯 HIT').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId(`bj_stand_${userId}_${bet}`).setLabel('✋ STAND').setStyle(ButtonStyle.Danger)
        );

        const reply = await message.reply({ embeds: [new EmbedBuilder()
            .setTitle('🃏 BLACKJACK - HYUI CASINO')
            .setDescription(`**Cược: ${bet.toLocaleString()} xu**`)
            .setColor('#ffd700')
            .addFields(
                { name: '👤 Bài của bạn', value: `${game.fmt(game.playerCards)} (${pv} điểm)`, inline: false },
                { name: '🤖 Bài Dealer', value: game.fmt(game.dealerCards, true), inline: false }
            )
            .setFooter({ text: `${message.author.username} • Chọn HIT hoặc STAND`, iconURL: message.author.displayAvatarURL() })],
            components: [row] });

        const collector = reply.createMessageComponentCollector({ filter: i => i.user.id === userId, time: 60000 });

        collector.on('collect', async i => {
            if (i.customId.startsWith(`bj_hit_${userId}`)) {
                const hit = game.hit();
                if (hit.bust) {
                    await addGameStats(userId, 'loss', bet);
                    await questManager.updateProgress(userId, 'total_games', 1);
                    await questManager.updateProgress(userId, 'total_bet', bet);
                    await i.update({ embeds: [new EmbedBuilder()
                        .setTitle('💥 BUST! Bạn đã quá 21 điểm!')
                        .setDescription(`**Bạn thua ${bet.toLocaleString()} xu**`)
                        .setColor('#ff0000')
                        .addFields(
                            { name: '👤 Bài của bạn', value: `${game.fmt(game.playerCards)} (${hit.value} điểm)`, inline: false },
                            { name: '💰 Số dư', value: `${(await getBalance(userId)).toLocaleString()} xu`, inline: false }
                        )], components: [] });
                    collector.stop();
                    return;
                }
                await i.update({ embeds: [new EmbedBuilder()
                    .setTitle('🃏 BLACKJACK - HYUI CASINO')
                    .setDescription(`**Cược: ${bet.toLocaleString()} xu**`)
                    .setColor('#ffd700')
                    .addFields(
                        { name: '👤 Bài của bạn', value: `${game.fmt(game.playerCards)} (${hit.value} điểm)`, inline: false },
                        { name: '🤖 Bài Dealer', value: game.fmt(game.dealerCards, true), inline: false }
                    )
                    .setFooter({ text: `${message.author.username} • Chọn HIT hoặc STAND`, iconURL: message.author.displayAvatarURL() })],
                    components: [row] });
            }

            if (i.customId.startsWith(`bj_stand_${userId}`)) {
                const stand = game.stand();
                let winAmount = 0, won = false, resultText = '', color = '';

                if (stand.result === 'win') {
                    winAmount = bet * 2;
                    await updateBalance(userId, winAmount);
                    await addGameStats(userId, 'win', winAmount);
                    resultText = `🏆 Bạn thắng ${winAmount.toLocaleString()} xu!`;
                    color = '#00ff00'; won = true;
                } else if (stand.result === 'lose') {
                    await addGameStats(userId, 'loss', bet);
                    resultText = `💔 Bạn thua ${bet.toLocaleString()} xu!`;
                    color = '#ff0000';
                } else {
                    winAmount = bet;
                    await updateBalance(userId, bet);
                    resultText = `🤝 Hòa! Bạn được hoàn ${bet.toLocaleString()} xu!`;
                    color = '#ffd700';
                }

                await questManager.updateProgress(userId, 'total_games', 1);
                await questManager.updateProgress(userId, 'total_bet', bet);
                if (won) await questManager.updateProgress(userId, 'total_win', winAmount);

                await i.update({ embeds: [new EmbedBuilder()
                    .setTitle('🃏 KẾT QUẢ BLACKJACK')
                    .setDescription(resultText)
                    .setColor(color)
                    .addFields(
                        { name: '👤 Bài của bạn', value: `${game.fmt(game.playerCards)} (${stand.playerValue} điểm)`, inline: false },
                        { name: '🤖 Bài Dealer', value: `${game.fmt(game.dealerCards)} (${stand.dealerValue} điểm)`, inline: false },
                        { name: '💰 Số dư', value: `${(await getBalance(userId)).toLocaleString()} xu`, inline: false }
                    )], components: [] });
                collector.stop();
            }
        });

        collector.on('end', async (_, reason) => {
            if (reason === 'time' && !game.gameOver) {
                await updateBalance(userId, bet);
                await reply.edit({ embeds: [new EmbedBuilder()
                    .setTitle('⏰ HẾT THỜI GIAN')
                    .setDescription(`**Hoàn ${bet.toLocaleString()} xu**`)
                    .setColor('#ffd700')], components: [] });
            }
        });
    }
};
