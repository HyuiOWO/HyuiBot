const { EmbedBuilder } = require('discord.js');

// Thư viện GIF animation cho từng game
const GAME_GIFS = {
    slots: [
        'https://media.tenor.com/7UeO0PxZGqAAAAAC/slot-machine.gif',
        'https://media.tenor.com/PKKCAakcUHkAAAAAC/slot-machine-jackpot.gif',
        'https://media.tenor.com/BxP0hN2qX4YAAAAAC/slots-casino.gif'
    ],
    blackjack: [
        'https://media.tenor.com/0yU-FvnZ7EIAAAAAC/blackjack-cards.gif',
        'https://media.tenor.com/Y3P0hRkLh5IAAAAAC/blackjack-21.gif',
        'https://media.tenor.com/kGxPwL8Yq1EAAAAAC/blackjack-win.gif'
    ],
    roulette: [
        'https://media.tenor.com/X2j0YQkPq4EAAAAAC/roulette-wheel.gif',
        'https://media.tenor.com/l0K4D7H_Y9oAAAAAC/roulette-casino.gif',
        'https://media.tenor.com/PXXxTqHpS2sAAAAAC/roulette-spin.gif'
    ],
    coinflip: [
        'https://media.tenor.com/2nYd4Q3xhv0AAAAAC/coin-flip.gif',
        'https://media.tenor.com/k4Px0vD9pzAAAAAC/coin-toss.gif',
        'https://media.tenor.com/YRl1nHjq9QkAAAAAC/coin-flip-heads.gif'
    ],
    dice: [
        'https://media.tenor.com/k4Px0vD9pzAAAAAC/dice-roll.gif',
        'https://media.tenor.com/WRQ8gS_1R0UAAAAAC/dice-rolling.gif',
        'https://media.tenor.com/7UeO0PxZGqAAAAAC/dice-game.gif'
    ],
    crash: [
        'https://media.tenor.com/Tz2Z9x8JXoIAAAAAC/crash-graph.gif',
        'https://media.tenor.com/SxJf8n0kV9gAAAAAC/crash-rocket.gif'
    ],
    mines: [
        'https://media.tenor.com/qXkC3lPqM5gAAAAAC/mines-game.gif',
        'https://media.tenor.com/YhUq3w3nX4IAAAAAC/minesweeper.gif'
    ],
    plinko: [
        'https://media.tenor.com/cX6x9QKz0Y4AAAAAC/plinko-ball.gif',
        'https://media.tenor.com/TGp0kUuKQ1gAAAAAC/plinko-drop.gif'
    ],
    baucua: [
        'https://media.tenor.com/2l4_h5W0L-kAAAAAC/dice-shaking.gif',
        'https://media.tenor.com/YQ0cLZVkOcgAAAAAC/bau-cua.gif'
    ],
    taixiu: [
        'https://media.tenor.com/PXXxTqHpS2sAAAAAC/dice-roll.gif',
        'https://media.tenor.com/Sv5BmE2LU4QAAAAAC/sic-bo.gif'
    ],
    xocdia: [
        'https://media.tenor.com/kL0Ncf5Gh2AAAAAC/shaking-dice.gif',
        'https://media.tenor.com/0yU-FvnZ7EIAAAAAC/xoc-dia.gif'
    ],
    baicao: [
        'https://media.tenor.com/Y3P0hRkLh5IAAAAAC/card-game.gif',
        'https://media.tenor.com/BxP0hN2qX4YAAAAAC/three-card.gif'
    ],
    default: 'https://media.tenor.com/2l4_h5W0L-kAAAAAC/casino-lights.gif'
};

// Lấy GIF ngẫu nhiên cho game
function getGameGif(gameName) {
    const gifs = GAME_GIFS[gameName] || GAME_GIFS.default;
    if (Array.isArray(gifs)) {
        return gifs[Math.floor(Math.random() * gifs.length)];
    }
    return gifs;
}

// Tạo embed với animation
function createGameEmbed(title, description, color, gameName, thumbnail = true) {
    const embed = new EmbedBuilder()
        .setTitle(title)
        .setDescription(description)
        .setColor(color);
    
    if (thumbnail) {
        embed.setThumbnail(getGameGif(gameName));
    } else {
        embed.setImage(getGameGif(gameName));
    }
    
    return embed;
}

module.exports = { GAME_GIFS, getGameGif, createGameEmbed };