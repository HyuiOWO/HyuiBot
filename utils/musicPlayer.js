const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, VoiceConnectionStatus, entersState } = require('@discordjs/voice');
const ytdl = require('@distube/ytdl-core');
const scdl = require('@distube/soundcloud');
const spotify = require('@distube/spotify');

class MusicPlayer {
    constructor() {
        this.queue = new Map();
        this.players = new Map();
        this.connections = new Map();
        this.autoLeaveTimers = new Map();
    }

    async play(message, query) {
        const voiceChannel = message.member.voice.channel;
        if (!voiceChannel) {
            return message.reply('❌ Bạn phải vào voice channel trước!');
        }

        // Kiểm tra quyền
        const permissions = voiceChannel.permissionsFor(message.client.user);
        if (!permissions.has('Connect') || !permissions.has('Speak')) {
            return message.reply('❌ Bot cần quyền Connect và Speak!');
        }

        let song = null;

        // Xác định loại link
        if (query.includes('soundcloud.com')) {
            song = await this.getSoundCloudTrack(query, message.author);
        } else if (query.includes('open.spotify.com')) {
            song = await this.getSpotifyTrack(query, message.author);
        } else {
            // Mặc định tìm trên YouTube
            song = await this.getYouTubeTrack(query, message.author);
        }

        if (!song) {
            return message.reply('❌ Không tìm thấy bài hát!');
        }

        // Lấy server queue
        const serverQueue = this.queue.get(message.guild.id);
        if (!serverQueue) {
            const queueConstruct = {
                textChannel: message.channel,
                voiceChannel: voiceChannel,
                connection: null,
                player: null,
                songs: [],
                volume: 1,
                playing: true,
                loop: false,
                owner: message.author.id
            };

            this.queue.set(message.guild.id, queueConstruct);
            queueConstruct.songs.push(song);

            try {
                // Join voice channel
                const connection = joinVoiceChannel({
                    channelId: voiceChannel.id,
                    guildId: message.guild.id,
                    adapterCreator: message.guild.voiceAdapterCreator,
                    selfDeaf: false
                });

                queueConstruct.connection = connection;
                this.connections.set(message.guild.id, connection);

                // Tạo player
                const player = createAudioPlayer();
                queueConstruct.player = player;
                this.players.set(message.guild.id, player);

                // Phát nhạc
                this.playSong(message.guild.id, queueConstruct.songs[0]);

                // Xử lý sự kiện
                player.on(AudioPlayerStatus.Idle, () => {
                    queueConstruct.songs.shift();
                    if (queueConstruct.songs.length > 0) {
                        this.playSong(message.guild.id, queueConstruct.songs[0]);
                    } else {
                        this.stopPlayer(message.guild.id);
                        this.startAutoLeave(message);
                    }
                });

                player.on('error', error => {
                    console.error('Lỗi player:', error);
                    queueConstruct.songs.shift();
                    if (queueConstruct.songs.length > 0) {
                        this.playSong(message.guild.id, queueConstruct.songs[0]);
                    } else {
                        this.stopPlayer(message.guild.id);
                    }
                });

                connection.on(VoiceConnectionStatus.Disconnected, () => {
                    this.stopPlayer(message.guild.id);
                });

            } catch (error) {
                console.error('Lỗi kết nối voice:', error);
                this.queue.delete(message.guild.id);
                return message.reply('❌ Lỗi kết nối voice channel!');
            }

            await message.reply(`🎵 **Đã thêm vào queue:** ${song.title}`);

        } else {
            serverQueue.songs.push(song);
            await message.reply(`🎵 **Đã thêm vào queue:** ${song.title}`);
        }

        // Xóa auto-leave timer
        this.clearAutoLeave(message.guild.id);
    }

    async playSong(guildId, song) {
        const serverQueue = this.queue.get(guildId);
        if (!serverQueue) return;

        try {
            let stream = null;

            if (song.source === 'soundcloud') {
                stream = await scdl(song.url);
            } else if (song.source === 'spotify') {
                // Spotify không stream trực tiếp, tìm trên YouTube
                const ytSong = await this.getYouTubeTrack(`${song.title} ${song.artist}`, { id: 'bot' });
                if (ytSong) {
                    stream = ytdl(ytSong.url, { filter: 'audioonly', quality: 'highestaudio' });
                }
            } else {
                stream = ytdl(song.url, { filter: 'audioonly', quality: 'highestaudio' });
            }

            if (!stream) {
                serverQueue.songs.shift();
                if (serverQueue.songs.length > 0) {
                    this.playSong(guildId, serverQueue.songs[0]);
                }
                return;
            }

            const resource = createAudioResource(stream);
            serverQueue.player.play(resource);
            serverQueue.connection.subscribe(serverQueue.player);

            // Gửi thông báo đang phát
            if (serverQueue.textChannel) {
                const embed = new (require('discord.js').EmbedBuilder)()
                    .setTitle('🎵 ĐANG PHÁT')
                    .setDescription(`**[${song.title}](${song.url})**\n👤 Yêu cầu bởi: ${song.requestedBy}\n⏱️ ${song.duration || '???'}`)
                    .setColor('#ffd700')
                    .setThumbnail(song.thumbnail || null);
                serverQueue.textChannel.send({ embeds: [embed] }).catch(() => {});
            }

        } catch (error) {
            console.error('Lỗi phát nhạc:', error);
            serverQueue.songs.shift();
            if (serverQueue.songs.length > 0) {
                this.playSong(guildId, serverQueue.songs[0]);
            }
        }
    }

    async getYouTubeTrack(query, user) {
        try {
            const info = await ytdl.getInfo(query);
            const format = info.formats.find(f => f.hasAudio && !f.hasVideo) || info.formats[0];
            return {
                title: info.videoDetails.title,
                url: info.videoDetails.video_url,
                duration: this.formatDuration(info.videoDetails.lengthSeconds),
                thumbnail: info.videoDetails.thumbnails[0]?.url,
                requestedBy: user.username,
                source: 'youtube'
            };
        } catch {
            return null;
        }
    }

    async getSoundCloudTrack(query, user) {
        try {
            const info = await scdl.getInfo(query);
            return {
                title: info.title,
                url: info.permalink_url,
                duration: this.formatDuration(info.duration / 1000),
                thumbnail: info.artwork_url,
                requestedBy: user.username,
                source: 'soundcloud'
            };
        } catch {
            return null;
        }
    }

    async getSpotifyTrack(query, user) {
        try {
            const track = await spotify.getTrack(query);
            return {
                title: track.name,
                url: track.external_urls.spotify,
                duration: this.formatDuration(track.duration_ms / 1000),
                thumbnail: track.album.images[0]?.url,
                artist: track.artists[0]?.name,
                requestedBy: user.username,
                source: 'spotify'
            };
        } catch {
            return null;
        }
    }

    skip(message) {
        const serverQueue = this.queue.get(message.guild.id);
        if (!serverQueue) return message.reply('❌ Không có bài hát nào đang phát!');

        // Chỉ owner mới được skip
        if (serverQueue.owner !== message.author.id) {
            return message.reply('❌ Chỉ người mở nhạc mới có thể skip!');
        }

        if (serverQueue.songs.length <= 1) {
            this.stop(message);
            return message.reply('⏭️ Đã skip! Không còn bài trong queue.');
        }

        serverQueue.player.stop();
        message.reply('⏭️ **Đã skip!**');
    }

    stop(message) {
        const serverQueue = this.queue.get(message.guild.id);
        if (!serverQueue) return message.reply('❌ Không có bài hát nào đang phát!');

        // Chỉ owner mới được stop
        if (serverQueue.owner !== message.author.id) {
            return message.reply('❌ Chỉ người mở nhạc mới có thể tắt!');
        }

        this.stopPlayer(message.guild.id);
        message.reply('⏹️ **Đã dừng nhạc và rời kênh!**');
    }

    stopPlayer(guildId) {
        const serverQueue = this.queue.get(guildId);
        if (serverQueue) {
            try {
                if (serverQueue.player) serverQueue.player.stop();
                if (serverQueue.connection) serverQueue.connection.destroy();
            } catch {}
            this.queue.delete(guildId);
            this.players.delete(guildId);
            this.connections.delete(guildId);
        }
    }

    queue(message) {
        const serverQueue = this.queue.get(message.guild.id);
        if (!serverQueue || serverQueue.songs.length === 0) {
            return message.reply('📋 Queue trống!');
        }

        const embed = new (require('discord.js').EmbedBuilder)()
            .setTitle('📋 DANH SÁCH PHÁT')
            .setColor('#ffd700');

        let queueText = '';
        serverQueue.songs.slice(0, 10).forEach((song, i) => {
            queueText += `${i + 1}. **${song.title}** (${song.duration})\n`;
        });

        if (serverQueue.songs.length > 10) {
            queueText += `\n...và ${serverQueue.songs.length - 10} bài khác`;
        }

        embed.setDescription(queueText);
        message.reply({ embeds: [embed] });
    }

    nowplaying(message) {
        const serverQueue = this.queue.get(message.guild.id);
        if (!serverQueue || serverQueue.songs.length === 0) {
            return message.reply('❌ Không có bài hát nào đang phát!');
        }

        const song = serverQueue.songs[0];
        const embed = new (require('discord.js').EmbedBuilder)()
            .setTitle('🎵 ĐANG PHÁT')
            .setDescription(`**[${song.title}](${song.url})**\n👤 Yêu cầu: ${song.requestedBy}\n⏱️ ${song.duration}`)
            .setColor('#ffd700')
            .setThumbnail(song.thumbnail || null);

        message.reply({ embeds: [embed] });
    }

    startAutoLeave(message) {
        const guildId = message.guild.id;
        const timer = setTimeout(() => {
            const serverQueue = this.queue.get(guildId);
            const voiceChannel = message.guild.members.me?.voice?.channel;
            
            // Kiểm tra nếu chỉ có bot trong voice
            if (voiceChannel && voiceChannel.members.size === 1) {
                this.stopPlayer(guildId);
                message.channel.send('👋 **Bot tự động rời vì không có ai trong kênh 10 phút!**');
            }
        }, 10 * 60 * 1000); // 10 phút

        this.autoLeaveTimers.set(guildId, timer);
    }

    clearAutoLeave(guildId) {
        const timer = this.autoLeaveTimers.get(guildId);
        if (timer) {
            clearTimeout(timer);
            this.autoLeaveTimers.delete(guildId);
        }
    }

    formatDuration(seconds) {
        if (!seconds || isNaN(seconds)) return '???';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
}

module.exports = new MusicPlayer();