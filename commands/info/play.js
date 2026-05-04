const musicPlayer = require('../../utils/musicPlayer');

module.exports = {
    name: 'play',
    aliases: ['p', 'phat', 'music'],
    cooldown: 3,
    description: '🎵 Phát nhạc từ YouTube, SoundCloud, Spotify',
    usage: '<link/tên bài hát>',
    examples: ['play Em Gì Ơi', 'play https://soundcloud.com/...', 'p https://open.spotify.com/...'],

    async execute(message, args, client) {
        const query = args.join(' ');
        if (!query) {
            return message.reply('❌ Vui lòng nhập tên bài hát hoặc link!\nVí dụ: `hyui play Em Gì Ơi`');
        }

        await musicPlayer.play(message, query);
    }
};