const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { EmbedBuilder } = require('discord.js');

// ============================================
// CẤU HÌNH
// ============================================
const CACHE_DIR = path.join(__dirname, '..', '..', 'cache');
if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });

const API_LIST = [
    'https://www.tikwm.com/api/',
    'https://api.tikmate.app/api/',
    'https://tikdown.io/api/'
];

// ============================================
// HÀM GỌI API VỚI RETRY
// ============================================
async function fetchWithRetry(url, retries = 3) {
    for (let i = 0; i < retries; i++) {
        try {
            const res = await axios.get(url, { 
                timeout: 15000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                }
            });
            if (res.data) return res.data;
        } catch (err) {
            if (i === retries - 1) throw err;
            await sleep(1000);
        }
    }
}

async function downloadWithRetry(url, dest, retries = 3) {
    for (let i = 0; i < retries; i++) {
        try {
            const writer = fs.createWriteStream(dest);
            const response = await axios.get(url, {
                responseType: 'stream',
                timeout: 30000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Referer': 'https://www.tiktok.com/'
                }
            });
            response.data.pipe(writer);
            await new Promise((resolve, reject) => {
                writer.on('finish', resolve);
                writer.on('error', reject);
            });
            return true;
        } catch (err) {
            if (i === retries - 1) throw err;
            await sleep(1000);
        }
    }
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================
// HÀM LẤY DỮ LIỆU TIKTOK (THỬ NHIỀU API)
// ============================================
async function getTikTokData(url) {
    // Thử API chính: tikwm.com
    try {
        const apiUrl = `https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`;
        const res = await fetchWithRetry(apiUrl);
        if (res.code === 0 && res.data) {
            return { success: true, data: res.data, api: 'tikwm' };
        }
    } catch (e) {}

    // Thử API dự phòng: tikmate.app
    try {
        const apiUrl = `https://api.tikmate.app/api/download?url=${encodeURIComponent(url)}`;
        const res = await fetchWithRetry(apiUrl);
        if (res && res.video) {
            return {
                success: true,
                data: {
                    play: res.video,
                    music: res.audio,
                    title: res.title || 'TikTok Video',
                    author: { nickname: res.author || 'Unknown', unique_id: '' },
                    duration: 0,
                    play_count: 0,
                    digg_count: 0,
                    comment_count: 0,
                    share_count: 0,
                    download_count: 0,
                    music_info: {
                        title: res.title || '',
                        author: res.author || '',
                        album: '',
                        duration: 0,
                        original: true
                    }
                },
                api: 'tikmate'
            };
        }
    } catch (e) {}

    return { success: false, error: 'Không thể tải video từ TikTok' };
}

// ============================================
// HÀM TẢI VÀ GỬI VIDEO
// ============================================
async function downloadAndSendVideo(message, url) {
    const msg = await message.reply('⏳ Đang tải video TikTok...');
    
    try {
        const result = await getTikTokData(url);
        
        if (!result.success) {
            return msg.edit(`❌ ${result.error}\n💡 Thử dùng lệnh: \`hyui tiktok video <link>\``);
        }

        const data = result.data;
        const videoUrl = data.play || data.hdplay || data.wmplay;
        const title = data.title || 'Không có tiêu đề';
        const author = data.author?.nickname || 'Unknown';
        const nickname = data.author?.unique_id || '';
        const duration = formatTime(data.duration || 0);
        const views = data.play_count ? localeStr(data.play_count) : 'N/A';
        const likes = data.digg_count ? localeStr(data.digg_count) : 'N/A';

        if (!videoUrl) {
            return msg.edit('❌ Không tìm thấy link video!');
        }

        const videoPath = path.join(CACHE_DIR, `tiktok_${message.id}.mp4`);
        await downloadWithRetry(videoUrl, videoPath);

        const embed = new EmbedBuilder()
            .setTitle(title.length > 200 ? title.substring(0, 197) + '...' : title)
            .setURL(url)
            .setAuthor({ name: nickname ? `${nickname} (@${author})` : `@${author}` })
            .setColor('#ff0050')
            .addFields(
                { name: '⏱️ Thời gian', value: duration, inline: true },
                { name: '👁️ Lượt xem', value: views, inline: true },
                { name: '❤️ Lượt thích', value: likes, inline: true }
            )
            .setFooter({ text: 'Hyui TikTok Downloader • Tự động phát hiện link' });

        await message.channel.send({ embeds: [embed], files: [videoPath] });
        
        // Xóa file cache
        try { fs.unlinkSync(videoPath); } catch (e) {}
        await msg.delete().catch(() => {});
        
    } catch (err) {
        console.error('Lỗi tải TikTok:', err.message);
        msg.edit('❌ Lỗi khi tải video TikTok. Vui lòng thử lại sau!');
    }
}

// ============================================
// HÀM TẢI NHẠC
// ============================================
async function downloadAndSendMusic(message, url) {
    const msg = await message.reply('⏳ Đang tải nhạc TikTok...');
    
    try {
        const result = await getTikTokData(url);
        
        if (!result.success) {
            return msg.edit(`❌ ${result.error}`);
        }

        const data = result.data;
        const musicUrl = data.music;
        const musicInfo = data.music_info;
        
        if (!musicUrl) {
            return msg.edit('❌ Không tìm thấy link nhạc!');
        }

        const title = musicInfo?.title || 'Không có tiêu đề';
        const author = musicInfo?.author || 'Unknown';
        const duration = formatTime(musicInfo?.duration || 0);

        const musicPath = path.join(CACHE_DIR, `tiktok_music_${message.id}.mp3`);
        await downloadWithRetry(musicUrl, musicPath);

        const embed = new EmbedBuilder()
            .setTitle(`🎵 ${title}`)
            .setURL(url)
            .setColor('#ff0050')
            .addFields(
                { name: '👤 Tác giả', value: author, inline: true },
                { name: '⏱️ Thời gian', value: duration, inline: true }
            )
            .setFooter({ text: 'Hyui TikTok Music Downloader' });

        await message.channel.send({ embeds: [embed], files: [musicPath] });
        
        try { fs.unlinkSync(musicPath); } catch (e) {}
        await msg.delete().catch(() => {});
        
    } catch (err) {
        console.error('Lỗi tải nhạc TikTok:', err.message);
        msg.edit('❌ Lỗi khi tải nhạc TikTok. Vui lòng thử lại sau!');
    }
}

// ============================================
// HÀM XEM THÔNG TIN NGƯỜI DÙNG
// ============================================
async function showUserInfo(message, username) {
    try {
        const apiUrl = `https://www.tikwm.com/api/user/info?unique_id=${encodeURIComponent(username)}`;
        const res = await fetchWithRetry(apiUrl);
        
        if (res.erro === 1) return message.reply('❌ Tài khoản không tồn tại!');

        const user = res.data.user;
        const stats = res.data.stats;
        const avatarPath = path.join(CACHE_DIR, `tt_avatar_${message.id}.png`);
        await downloadWithRetry(user.avatarMedium, avatarPath);

        const embed = new EmbedBuilder()
            .setTitle(`📱 @${user.uniqueId}`)
            .setURL(`https://www.tiktok.com/@${user.uniqueId}`)
            .setThumbnail('attachment://avatar.png')
            .setColor('#ff0050')
            .addFields(
                { name: '👤 Tên', value: user.nickname || 'N/A', inline: true },
                { name: '🆔 ID', value: user.id || 'N/A', inline: true },
                { name: '👥 Theo dõi', value: localeStr(stats.followerCount), inline: true },
                { name: '❤️ Tổng tim', value: localeStr(stats.heartCount), inline: true },
                { name: '🎬 Video', value: localeStr(stats.videoCount), inline: true }
            )
            .setFooter({ text: 'Hyui TikTok Info' });

        await message.reply({ embeds: [embed], files: [{ attachment: avatarPath, name: 'avatar.png' }] });
        try { fs.unlinkSync(avatarPath); } catch (e) {}
        
    } catch (err) {
        console.error('Lỗi xem info TikTok:', err.message);
        message.reply('❌ Lỗi khi lấy thông tin TikTok.');
    }
}

// ============================================
// HÀM TÌM KIẾM
// ============================================
async function searchAndShowResults(message, keyword) {
    try {
        const apiUrl = `https://www.tikwm.com/api/feed/search?keywords=${encodeURI(keyword)}`;
        const res = await fetchWithRetry(apiUrl);
        const videos = res.data?.videos;
        
        if (!videos || videos.length === 0) return message.reply('❌ Không tìm thấy kết quả nào.');

        const lengthResult = Math.min(videos.length, 5);
        const embed = new EmbedBuilder()
            .setTitle(`🔍 Tìm kiếm: "${keyword}"`)
            .setColor('#ff0050')
            .setFooter({ text: 'Reply số thứ tự (1-5) để tải video | Hết hạn sau 60s' });

        for (let i = 0; i < lengthResult; i++) {
            const v = videos[i];
            embed.addFields({
                name: `${i + 1}. ${v.author?.nickname || 'Unknown'}`,
                value: `${v.title?.substring(0, 100) || 'Không tiêu đề'}\n⏱️ ${formatTime(v.duration)} | 👁️ ${localeStr(v.play_count)}`,
                inline: false
            });
        }

        const reply = await message.reply({ embeds: [embed] });

        const filter = m => m.author.id === message.author.id && !isNaN(m.content) && parseInt(m.content) >= 1 && parseInt(m.content) <= lengthResult;
        const collector = message.channel.createMessageCollector({ filter, time: 60000, max: 1 });

        collector.on('collect', async (m) => {
            const index = parseInt(m.content) - 1;
            const video = videos[index];
            if (video && video.play) {
                await downloadAndSendVideo(message, video.play);
                await reply.delete().catch(() => {});
                await m.delete().catch(() => {});
            }
        });

        collector.on('end', async (collected) => {
            if (collected.size === 0) {
                await reply.edit({ embeds: [embed.setFooter({ text: '⏰ Hết thời gian chọn' })], content: '⏰ Đã hết thời gian chọn video.' }).catch(() => {});
            }
        });

    } catch (err) {
        console.error('Lỗi search TikTok:', err.message);
        message.reply('❌ Lỗi khi tìm kiếm TikTok.');
    }
}

// ============================================
// UTILS
// ============================================
function formatTime(seconds) {
    if (!seconds || seconds === 0) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function localeStr(n) {
    if (!n) return 'N/A';
    return (+n).toLocaleString().replace(/,/g, '.');
}

// ============================================
// LỆNH CHÍNH
// ============================================
module.exports = {
    name: 'tiktok',
    aliases: ['tt'],
    cooldown: 5,
    description: '📱 Tải video, nhạc, xem thông tin TikTok',
    usage: '<video/music/info/search> <link/tên>',
    examples: [
        'tiktok video https://vt.tiktok.com/...',
        'tiktok music https://vt.tiktok.com/...',
        'tiktok info @username',
        'tiktok search bài hát'
    ],

    async execute(message, args) {
        const sub = args[0]?.toLowerCase();
        const input = args.slice(1).join(' ') || args[0];

        if (!sub || sub === 'help') {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('📱 HƯỚNG DẪN TIKTOK')
                    .setDescription([
                        '`hyui tiktok video <link>` - Tải video',
                        '`hyui tiktok music <link>` - Tải nhạc',
                        '`hyui tiktok info <@user>` - Xem thông tin',
                        '`hyui tiktok search <từ khóa>` - Tìm kiếm',
                        '',
                        '💡 **Tự động:** Gửi link TikTok là bot tự tải!'
                    ].join('\n'))
                    .setColor('#ff0050')
                ]
            });
        }

        switch (sub) {
            case 'video':
            case 'v':
                if (!input || !input.includes('tiktok')) return message.reply('❌ Vui lòng nhập link TikTok!');
                await downloadAndSendVideo(message, input);
                break;

            case 'music':
            case 'm':
                if (!input || !input.includes('tiktok')) return message.reply('❌ Vui lòng nhập link TikTok!');
                await downloadAndSendMusic(message, input);
                break;

            case 'info':
            case 'i':
                const username = input.startsWith('@') ? input.substring(1) : input;
                if (!username) return message.reply('❌ Vui lòng nhập tên người dùng!');
                await showUserInfo(message, username);
                break;

            case 'search':
            case 's':
                const keyword = args.slice(1).join(' ');
                if (!keyword) return message.reply('❌ Vui lòng nhập từ khóa!');
                await searchAndShowResults(message, keyword);
                break;

            default:
                if (input && input.includes('tiktok')) {
                    await downloadAndSendVideo(message, input);
                } else {
                    return message.reply('❌ Dùng `hyui tiktok help` để xem hướng dẫn!');
                }
        }
    }
};

// ============================================
// AUTO DETECT LINK TIKTOK
// ============================================
module.exports.autoDetect = async function(message) {
    if (message.author.bot) return;
    
    const content = message.content;
    const tiktokRegex = /https?:\/\/(?:vt\.tiktok\.com|www\.tiktok\.com|tiktok\.com|vm\.tiktok\.com)\/[^\s]+/gi;
    const links = content.match(tiktokRegex);
    
    if (!links || links.length === 0) return;

    const url = links[0];
    await downloadAndSendVideo(message, url);
};