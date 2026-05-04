const musicPlayer = require('../../utils/musicPlayer');

module.exports = {
    name: 'stop',
    aliases: ['st', 'dung', 'leave'],
    cooldown: 2,
    description: '⏹️ Dừng nhạc và rời kênh',
    
    async execute(message, args, client) {
        musicPlayer.stop(message);
    }
};