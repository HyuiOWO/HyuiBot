const musicPlayer = require('../../utils/musicPlayer');

module.exports = {
    name: 'queue',
    aliases: ['q', 'list', 'danhsach'],
    cooldown: 3,
    description: '📋 Xem danh sách bài hát đang chờ',
    
    async execute(message, args, client) {
        musicPlayer.queue(message);
    }
};