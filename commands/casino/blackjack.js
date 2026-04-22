const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');

const SUITS = ['♠️', '♥️', '♦️', '♣️'];
const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

class BlackjackGame {
    constructor(bet) {
        this.bet = bet;
        this.deck = [];
        this.playerCards = [];
        this.dealerCards = [];
        this.gameOver = false;
        this.initDeck();
    }
    
    initDeck() {
        for (let suit of SUITS) {
            for (let value of VALUES) {
                this.deck.push({ suit, value });
            }
        }
        this.shuffle();
    }
    
    shuffle() {
        for (let i = this.deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
        }
    }
    
    drawCard() {
        return this.deck.pop();
    }
    
    getCardValue(card) {
        if (['J', 'Q', 'K'].includes(card.value)) return 10;
        if (card.value === 'A') return 11;
        return parseInt(card.value);
    }
    
    calculateHand(cards) {
        let value = 0;
        let aces = 0;
        
        for (let card of cards) {
            if (card.value === 'A') {
                aces++;
                value += 11;
            } else {
                value += this.getCardValue(card);
            }
        }
        
        while (value > 21 && aces > 0) {
            value -= 10;
            aces--;
        }
        
        return value;
    }
    
    formatCards(cards, hideFirst = false) {
        if (hideFirst) {
            return `🎴 **??** | ${cards.slice(1).map(c => `${c.value}${c.suit}`).join(' | ')}`;
        }
        return cards.map(c => `${c.value}${c.suit}`).join(' | ');
    }
    
    start() {
        this.playerCards = [this.drawCard(), this.drawCard()];
        this.dealerCards = [this.drawCard(), this.drawCard()];
    }
    
    hit() {
        this.playerCards.push(this.drawCard());
        const value = this.calculateHand(this.playerCards);
        if (value > 21) {
            this.gameOver = true;
            return { bust: true, value };
        }
        return { bust: false, value };
    }
    
    stand() {
        let dealerValue = this.calculateHand(this.dealerCards);
        while (dealerValue < 17) {
            this.dealerCards.push(this.drawCard());
            dealerValue = this.calculateHand(this.dealerCards);
        }
        this.gameOver = true;
        
        const playerValue = this.calculateHand(this.playerCards);
        let result;
        
        if (dealerValue > 21) result = 'win';
        else if (playerValue > dealerValue) result = 'win';
        else if (playerValue < dealerValue) result = 'lose';
        else result = 'push';
        
        return { result, playerValue, dealerValue };
    }
}

module.exports = {
    name: 'blackjack',
    aliases: ['bj', '21', 'xidach'],
    cooldown: 5,
    description: '🃏 Chơi Blackjack (21 điểm) với dealer',
    usage: '<tiền cược/all>',
    examples: ['blackjack 100', 'blackjack 500', 'blackjack all'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const balance = getBalance(userId);
        let bet = args[0]?.toLowerCase();
        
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
        
        if (balance < bet) {
            return message.reply(`❌ Bạn không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);
        }
        
        updateBalance(userId, -bet);
        addGameStats(userId, 'bet', bet);
        
        const game = new BlackjackGame(bet);
        game.start();
        
        const playerValue = game.calculateHand(game.playerCards);
        
        if (playerValue === 21) {
            const winAmount = Math.floor(bet * 2.5);
            updateBalance(userId, winAmount);
            addGameStats(userId, 'win', winAmount);
            
            questManager.updateProgress(userId, 'blackjack_win', 1);
            questManager.updateProgress(userId, 'total_games', 1);
            questManager.updateProgress(userId, 'total_bet', bet);
            questManager.updateProgress(userId, 'total_win', winAmount);
            
            const embed = new EmbedBuilder()
                .setTitle('🃏 BLACKJACK!')
                .setDescription(`**BLACKJACK! Bạn thắng ${winAmount.toLocaleString()} xu!**`)
                .setColor('#00ff00')
                .addFields(
                    { name: '👤 Bài của bạn', value: game.formatCards(game.playerCards) + ` (${playerValue} điểm)`, inline: false },
                    { name: '🤖 Bài Dealer', value: game.formatCards(game.dealerCards) + ` (${game.calculateHand(game.dealerCards)} điểm)`, inline: false }
                );
            
            return message.reply({ embeds: [embed] });
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🃏 BLACKJACK - HYUI CASINO')
            .setDescription(`**Cược: ${bet.toLocaleString()} xu**`)
            .setColor('#ffd700')
            .addFields(
                { name: '👤 Bài của bạn', value: game.formatCards(game.playerCards) + ` (${playerValue} điểm)`, inline: false },
                { name: '🤖 Bài Dealer', value: game.formatCards(game.dealerCards, true), inline: false }
            )
            .setFooter({ text: `${message.author.username} • Chọn HIT hoặc STAND`, iconURL: message.author.displayAvatarURL() });
        
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`bj_hit_${message.author.id}_${bet}`).setLabel('🎯 HIT').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId(`bj_stand_${message.author.id}_${bet}`).setLabel('✋ STAND').setStyle(ButtonStyle.Danger)
        );
        
        const reply = await message.reply({ embeds: [embed], components: [row] });
        
        const filter = i => i.user.id === message.author.id;
        const collector = reply.createMessageComponentCollector({ filter, time: 60000 });
        
        collector.on('collect', async i => {
            if (i.customId.startsWith(`bj_hit_${message.author.id}`)) {
                const hitResult = game.hit();
                const playerValue = hitResult.value;
                
                if (hitResult.bust) {
                    addGameStats(userId, 'loss', bet);
                    
                    questManager.updateProgress(userId, 'total_games', 1);
                    questManager.updateProgress(userId, 'total_bet', bet);
                    
                    const loseEmbed = new EmbedBuilder()
                        .setTitle('💥 BUST! Bạn đã quá 21 điểm!')
                        .setDescription(`**Bạn thua ${bet.toLocaleString()} xu**`)
                        .setColor('#ff0000')
                        .addFields(
                            { name: '👤 Bài của bạn', value: game.formatCards(game.playerCards) + ` (${playerValue} điểm)`, inline: false },
                            { name: '💰 Số dư', value: `${getBalance(userId).toLocaleString()} xu`, inline: false }
                        );
                    
                    await i.update({ embeds: [loseEmbed], components: [] });
                    collector.stop();
                    return;
                }
                
                const hitEmbed = new EmbedBuilder()
                    .setTitle('🃏 BLACKJACK - HYUI CASINO')
                    .setDescription(`**Cược: ${bet.toLocaleString()} xu**`)
                    .setColor('#ffd700')
                    .addFields(
                        { name: '👤 Bài của bạn', value: game.formatCards(game.playerCards) + ` (${playerValue} điểm)`, inline: false },
                        { name: '🤖 Bài Dealer', value: game.formatCards(game.dealerCards, true), inline: false }
                    )
                    .setFooter({ text: `${message.author.username} • Chọn HIT hoặc STAND`, iconURL: message.author.displayAvatarURL() });
                
                await i.update({ embeds: [hitEmbed], components: [row] });
            }
            
            if (i.customId.startsWith(`bj_stand_${message.author.id}`)) {
                const standResult = game.stand();
                const playerValue = standResult.playerValue;
                const dealerValue = standResult.dealerValue;
                
                let winAmount = 0;
                let resultText = '';
                let color = '';
                let won = false;
                
                if (standResult.result === 'win') {
                    winAmount = bet * 2;
                    updateBalance(userId, winAmount);
                    addGameStats(userId, 'win', winAmount);
                    resultText = `🏆 Bạn thắng ${winAmount.toLocaleString()} xu!`;
                    color = '#00ff00';
                    won = true;
                } else if (standResult.result === 'lose') {
                    addGameStats(userId, 'loss', bet);
                    resultText = `💔 Bạn thua ${bet.toLocaleString()} xu!`;
                    color = '#ff0000';
                } else {
                    winAmount = bet;
                    updateBalance(userId, bet);
                    resultText = `🤝 Hòa! Bạn được hoàn ${bet.toLocaleString()} xu!`;
                    color = '#ffd700';
                }
                
                questManager.updateProgress(userId, 'total_games', 1);
                questManager.updateProgress(userId, 'total_bet', bet);
                if (won) {
                    questManager.updateProgress(userId, 'blackjack_win', 1);
                    questManager.updateProgress(userId, 'total_win', winAmount);
                }
                
                const finalEmbed = new EmbedBuilder()
                    .setTitle('🃏 KẾT QUẢ BLACKJACK')
                    .setDescription(resultText)
                    .setColor(color)
                    .addFields(
                        { name: '👤 Bài của bạn', value: game.formatCards(game.playerCards) + ` (${playerValue} điểm)`, inline: false },
                        { name: '🤖 Bài Dealer', value: game.formatCards(game.dealerCards) + ` (${dealerValue} điểm)`, inline: false },
                        { name: '💰 Số dư', value: `${getBalance(userId).toLocaleString()} xu`, inline: false }
                    )
                    .setThumbnail('https://media.tenor.com/0yU-FvnZ7EIAAAAAC/blackjack-cards.gif');
                
                await i.update({ embeds: [finalEmbed], components: [] });
                collector.stop();
            }
        });
        
        collector.on('end', async (collected, reason) => {
            if (reason === 'time' && !game.gameOver) {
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