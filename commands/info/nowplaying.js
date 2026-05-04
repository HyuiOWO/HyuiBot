const musicPlayer = require('../../utils/musicPlayer');

module.exports = {
    name: 'nowplaying',
    aliases: ['np', 'now', 'dangphat'],
    cooldown: 3,
    description: '🎵 Xem bài hát đang phát',
    
    async execute(message, args, client) {
        musicPlayer.nowplaying(message);
    }
};