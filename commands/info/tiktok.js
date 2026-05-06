const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

// ============================================
// CẤU HÌNH CHUNG
// ============================================
const CACHE_DIR = path.join(__dirname, '..', 'cache');
if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });

const roof = n => +n != +Math.floor(n) ? +Math.floor(n) + 1 : +n;
const localeStr = n => ((+n).toLocaleString()).replace(/,/g, '.');

// ============================================
// HÀM TIỆN ÍCH
// ============================================
async function downloadFile(url, dest) {
    const writer = fs.createWriteStream(dest);
    const response = await axios.get(url, { responseType: 'stream' });
    response.data.pipe(writer);
    await new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
    });
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// ============================================
// HÀM GỌI API TIKTOK
// ============================================
async function getTikTokData(url) {
    const res = await axios.get(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`);
    return res.data;
}

async function getUserInfo(uniqueId) {
    const res = await axios.get(`https://www.tikwm.com/api/user/info?unique_id=${uniqueId}`);
    return res.data;
}

async function searchVideos(keyword) {
    const res = await axios.get(`https://www.tikwm.com/api/feed/search?keywords=${encodeURI(keyword)}`);
    return res.data;
}

async function getTrending() {
    const res = await axios.get(`https://www.tikwm.com/api/feed/list?region=VN`);
    return res.data;
}

async function getUserPosts(uniqueId) {
    const res = await axios.get(`https://www.tikwm.com/api/user/posts?unique_id=${uniqueId}`);
    return res.data;
}

// ============================================
// HÀM TẢI VÀ GỬI VIDEO
// ============================================
async function downloadAndSendVideo(message, url) {
    const msg = await message.reply('⏳ Đang tải video TikTok...');
    try {
        const res = await getTikTokData(url);
        if (res.code !== 0) return msg.edit('❌ Không thể tải video TikTok.');

        const data = res.data;
        const videoUrl = data.play || data.hdplay;
        const title = data.title || 'Không có tiêu đề';
        const author = data.author?.nickname || 'Unknown';
        const nickname = data.author?.unique_id || '';
        const duration = formatTime(data.duration);
        const views = localeStr(data.play_count);
        const likes = localeStr(data.digg_count);
        const comments = localeStr(data.comment_count);
        const shares = localeStr(data.share_count);
        const downloads = localeStr(data.download_count);

        const videoPath = path.join(CACHE_DIR, `tiktok_${message.id}.mp4`);
        await downloadFile(videoUrl, videoPath);

        const embed = new EmbedBuilder()
            .setTitle(title.length > 256 ? title.substring(0, 253) + '...' : title)
            .setURL(url)
            .setAuthor({ name: `${nickname} (@${author})` })
            .setColor('#ff0050')
            .addFields(
                { name: '⏱️ Thời gian', value: duration, inline: true },
                { name: '👁️ Lượt xem', value: views, inline: true },
                { name: '❤️ Lượt thích', value: likes, inline: true },
                { name: '💬 Bình luận', value: comments, inline: true },
                { name: '🔄 Chia sẻ', value: shares, inline: true },
                { name: '⬇️ Tải xuống', value: downloads, inline: true }
            )
            .setFooter({ text: 'Hyui TikTok Downloader' });

        await message.channel.send({ embeds: [embed], files: [videoPath] });
        fs.unlinkSync(videoPath);
        await msg.delete().catch(() => {});
    } catch (err) {
        console.error('Lỗi tải TikTok:', err);
        msg.edit('❌ Lỗi khi tải video TikTok.');
    }
}

// ============================================
// HÀM TẢI NHẠC
// ============================================
async function downloadAndSendMusic(message, url) {
    const msg = await message.reply('⏳ Đang tải nhạc TikTok...');
    try {
        const res = await getTikTokData(url);
        if (res.code !== 0) return msg.edit('❌ Không thể tải nhạc TikTok.');

        const data = res.data;
        const musicUrl = data.music;
        const musicInfo = data.music_info;
        const title = musicInfo.title || 'Không có tiêu đề';
        const author = musicInfo.author || 'Unknown';
        const album = musicInfo.album || 'Không có album';
        const duration = formatTime(musicInfo.duration);
        const isOriginal = musicInfo.original ? 'Có' : 'Không';

        const musicPath = path.join(CACHE_DIR, `tiktok_music_${message.id}.mp3`);
        await downloadFile(musicUrl, musicPath);

        const embed = new EmbedBuilder()
            .setTitle(`🎵 ${title}`)
            .setURL(url)
            .setColor('#ff0050')
            .addFields(
                { name: '👤 Tác giả', value: author, inline: true },
                { name: '💽 Album', value: album, inline: true },
                { name: '⏱️ Thời gian', value: duration, inline: true },
                { name: '🎶 Nhạc gốc', value: isOriginal, inline: true }
            )
            .setFooter({ text: 'Hyui TikTok Music Downloader' });

        await message.channel.send({ embeds: [embed], files: [musicPath] });
        fs.unlinkSync(musicPath);
        await msg.delete().catch(() => {});
    } catch (err) {
        console.error('Lỗi tải nhạc TikTok:', err);
        msg.edit('❌ Lỗi khi tải nhạc TikTok.');
    }
}

// ============================================
// HÀM XEM THÔNG TIN NGƯỜI DÙNG
// ============================================
async function showUserInfo(message, username) {
    try {
        const res = await getUserInfo(username);
        if (res.erro === 1) return message.reply('❌ Tài khoản không tồn tại!');

        const user = res.data.user;
        const stats = res.data.stats;
        const avatarPath = path.join(CACHE_DIR, `tiktok_avatar_${message.id}.png`);
        await downloadFile(user.avatarMedium, avatarPath);

        const embed = new EmbedBuilder()
            .setTitle(`📱 Thông tin TikTok: @${user.uniqueId}`)
            .setURL(`https://www.tiktok.com/@${user.uniqueId}`)
            .setThumbnail('attachment://avatar.png')
            .setColor('#ff0050')
            .addFields(
                { name: '👤 Tên', value: user.nickname, inline: true },
                { name: '🆔 ID', value: user.id, inline: true },
                { name: '🌍 Quốc gia', value: user.region || 'Không rõ', inline: true },
                { name: '📝 Mô tả', value: user.signature || 'Không có', inline: false },
                { name: '👥 Người theo dõi', value: localeStr(stats.followerCount), inline: true },
                { name: '🔔 Đang theo dõi', value: localeStr(stats.followingCount), inline: true },
                { name: '❤️ Tổng tim', value: localeStr(stats.heartCount), inline: true },
                { name: '🎬 Tổng video', value: localeStr(stats.videoCount), inline: true }
            )
            .setFooter({ text: 'Hyui TikTok Info' });

        await message.reply({ embeds: [embed], files: [{ attachment: avatarPath, name: 'avatar.png' }] });
        fs.unlinkSync(avatarPath);
    } catch (err) {
        console.error('Lỗi xem info TikTok:', err);
        message.reply('❌ Lỗi khi lấy thông tin TikTok.');
    }
}

// ============================================
// HÀM TÌM KIẾM VIDEO
// ============================================
async function searchAndShowResults(message, keyword) {
    try {
        const res = await searchVideos(keyword);
        const videos = res.data?.videos;
        if (!videos || videos.length === 0) return message.reply('❌ Không tìm thấy kết quả nào.');

        const lengthResult = Math.min(videos.length, 5);
        const embed = new EmbedBuilder()
            .setTitle(`🔍 Tìm kiếm TikTok: "${keyword}"`)
            .setColor('#ff0050')
            .setFooter({ text: 'Reply số thứ tự để tải video' });

        for (let i = 0; i < lengthResult; i++) {
            const v = videos[i];
            embed.addFields({
                name: `${i + 1}. ${v.author?.nickname || 'Unknown'}`,
                value: `${v.title || 'Không có tiêu đề'}\n⏱️ ${formatTime(v.duration)} | 👁️ ${localeStr(v.play_count)}`,
                inline: false
            });
        }

        const reply = await message.reply({ embeds: [embed] });

        // Lưu dữ liệu để xử lý reply
        if (!global.tiktokSearchCache) global.tiktokSearchCache = new Map();
        global.tiktokSearchCache.set(reply.id, {
            videos: videos.slice(0, lengthResult),
            author: message.author.id,
            messageId: reply.id
        });

        // Tạo collector để lắng nghe reply
        const filter = m => m.author.id === message.author.id && !isNaN(m.content) && parseInt(m.content) > 0 && parseInt(m.content) <= lengthResult;
        const collector = message.channel.createMessageCollector({ filter, time: 60000, max: 1 });

        collector.on('collect', async (m) => {
            const index = parseInt(m.content) - 1;
            const video = videos[index];
            if (video && video.play) {
                await downloadAndSendVideo(message, video.play);
                // Xóa cache và reply gốc
                global.tiktokSearchCache.delete(reply.id);
                await reply.delete().catch(() => {});
                await m.delete().catch(() => {});
            }
        });

        collector.on('end', async (collected) => {
            if (collected.size === 0) {
                await reply.edit({ embeds: [embed.setFooter({ text: 'Hết thời gian chọn' })], content: '⏰ Đã hết thời gian chọn video.' }).catch(() => {});
                global.tiktokSearchCache.delete(reply.id);
            }
        });

    } catch (err) {
        console.error('Lỗi search TikTok:', err);
        message.reply('❌ Lỗi khi tìm kiếm TikTok.');
    }
}

// ============================================
// HÀM XEM TRENDING
// ============================================
async function showTrending(message, page = 1) {
    try {
        const res = await getTrending();
        const data = res.data;
        if (!data || data.length === 0) return message.reply('❌ Không thể lấy trending TikTok.');

        const perPage = 6;
        const totalPages = roof(data.length / perPage);
        const start = (page - 1) * perPage;
        const end = start + perPage;
        const pageData = data.slice(start, end);

        const embed = new EmbedBuilder()
            .setTitle(`🔥 TikTok Trending - Trang ${page}/${totalPages}`)
            .setColor('#ff0050')
            .setFooter({ text: 'Dùng nút để chuyển trang | Reply STT để tải' });

        for (let i = 0; i < pageData.length; i++) {
            const item = pageData[i];
            embed.addFields({
                name: `${start + i + 1}. ${item.title?.split('#')[0]?.trim() || 'Không tiêu đề'}`,
                value: `⏱️ ${formatTime(item.duration)} | 👤 ${item.author?.nickname || 'Unknown'}`,
                inline: false
            });
        }

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`tt_prev_${message.id}_${page}`).setLabel('◀').setStyle(ButtonStyle.Secondary).setDisabled(page <= 1),
            new ButtonBuilder().setCustomId(`tt_next_${message.id}_${page}`).setLabel('▶').setStyle(ButtonStyle.Secondary).setDisabled(page >= totalPages)
        );

        const reply = await message.reply({ embeds: [embed], components: [row] });

        // Lưu cache trending
        if (!global.tiktokTrendingCache) global.tiktokTrendingCache = new Map();
        global.tiktokTrendingCache.set(reply.id, { data, page, author: message.author.id });

        // Collector cho button
        const btnCollector = reply.createMessageComponentCollector({ time: 120000 });

        btnCollector.on('collect', async (i) => {
            if (i.user.id !== message.author.id) return i.reply({ content: '❌ Bạn không thể sử dụng nút này!', ephemeral: true });

            let newPage = page;
            if (i.customId.startsWith('tt_next_')) newPage++;
            else if (i.customId.startsWith('tt_prev_')) newPage--;

            await i.deferUpdate();
            btnCollector.stop();
            await reply.delete().catch(() => {});
            global.tiktokTrendingCache.delete(reply.id);
            await showTrending(message, newPage);
        });

        // Collector cho reply STT
        const msgCollector = message.channel.createMessageCollector({
            filter: m => m.author.id === message.author.id && !isNaN(m.content) && parseInt(m.content) >= start + 1 && parseInt(m.content) <= Math.min(end, data.length),
            time: 120000
        });

        msgCollector.on('collect', async (m) => {
            const index = parseInt(m.content) - 1;
            const video = data[index];
            if (video && video.play) {
                await downloadAndSendVideo(message, video.play);
                await m.delete().catch(() => {});
                msgCollector.stop();
                btnCollector.stop();
                await reply.delete().catch(() => {});
                global.tiktokTrendingCache.delete(reply.id);
            }
        });

    } catch (err) {
        console.error('Lỗi trending TikTok:', err);
        message.reply('❌ Lỗi khi lấy trending TikTok.');
    }
}

// ============================================
// HÀM XEM DANH SÁCH BÀI ĐĂNG CỦA USER
// ============================================
async function showUserPosts(message, username, type = 'video') {
    try {
        const res = await getUserPosts(username);
        const videos = res.data?.videos;
        if (!videos || videos.length === 0) return message.reply('❌ Không tìm thấy bài đăng nào.');

        const perPage = 6;
        const totalPages = roof(videos.length / perPage);
        const page = 1;
        const start = (page - 1) * perPage;
        const end = start + perPage;
        const pageData = videos.slice(start, end);

        const embed = new EmbedBuilder()
            .setTitle(`📱 Bài đăng của @${username} - Trang ${page}/${totalPages}`)
            .setColor('#ff0050')
            .setFooter({ text: 'Reply STT để tải video/nhạc | Dùng nút để chuyển trang' });

        for (let i = 0; i < pageData.length; i++) {
            const item = pageData[i];
            if (type === 'video') {
                embed.addFields({
                    name: `${i + 1}. ${item.title || 'Không tiêu đề'}`,
                    value: `⏱️ ${formatTime(item.duration)} | ❤️ ${localeStr(item.digg_count)}`,
                    inline: false
                });
            } else {
                const music = item.music_info;
                if (music) {
                    embed.addFields({
                        name: `${i + 1}. ${music.title || 'Không tiêu đề'}`,
                        value: `⏱️ ${formatTime(music.duration)} | 👤 ${music.author || 'Unknown'}`,
                        inline: false
                    });
                }
            }
        }

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`ttp_prev_${message.id}_${page}_${type}`).setLabel('◀').setStyle(ButtonStyle.Secondary).setDisabled(page <= 1),
            new ButtonBuilder().setCustomId(`ttp_next_${message.id}_${page}_${type}`).setLabel('▶').setStyle(ButtonStyle.Secondary).setDisabled(page >= totalPages),
            new ButtonBuilder().setCustomId(`ttp_switch_${message.id}_${page}`).setLabel(type === 'video' ? '🎵 Nhạc' : '🎬 Video').setStyle(ButtonStyle.Primary)
        );

        const reply = await message.reply({ embeds: [embed], components: [row] });

        // Lưu cache
        if (!global.tiktokPostCache) global.tiktokPostCache = new Map();
        global.tiktokPostCache.set(reply.id, { videos, page, type, author: message.author.id, username });

        // Collector button
        const btnCollector = reply.createMessageComponentCollector({ time: 120000 });

        btnCollector.on('collect', async (i) => {
            if (i.user.id !== message.author.id) return i.reply({ content: '❌ Bạn không thể sử dụng nút này!', ephemeral: true });

            let newPage = page;
            let newType = type;

            if (i.customId.startsWith('ttp_next_')) newPage++;
            else if (i.customId.startsWith('ttp_prev_')) newPage--;
            else if (i.customId.startsWith('ttp_switch_')) newType = type === 'video' ? 'music' : 'video';

            await i.deferUpdate();
            btnCollector.stop();
            await reply.delete().catch(() => {});
            global.tiktokPostCache.delete(reply.id);
            await showUserPosts(message, username, newType, newPage);
        });

    } catch (err) {
        console.error('Lỗi xem posts TikTok:', err);
        message.reply('❌ Lỗi khi lấy danh sách bài đăng TikTok.');
    }
}

// ============================================
// LỆNH CHÍNH
// ============================================
module.exports = {
    name: 'tiktok',
    aliases: ['tt'],
    cooldown: 5,
    description: '📱 Tải video, nhạc, xem thông tin TikTok',
    usage: '<video/music/info/search/trending/post> <link/tên>',
    examples: [
        'tiktok video https://vt.tiktok.com/...',
        'tiktok music https://vt.tiktok.com/...',
        'tiktok info @username',
        'tiktok search bài hát',
        'tiktok trending',
        'tiktok post @username'
    ],

    async execute(message, args, client) {
        const sub = args[0]?.toLowerCase();
        const input = args.slice(1).join(' ') || args[0];

        if (!sub || sub === 'help') {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('📱 HƯỚNG DẪN SỬ DỤNG TIKTOK')
                    .setDescription([
                        '`hyui tiktok video <link>` - Tải video',
                        '`hyui tiktok music <link>` - Tải nhạc',
                        '`hyui tiktok info <@user>` - Xem thông tin',
                        '`hyui tiktok search <từ khóa>` - Tìm kiếm',
                        '`hyui tiktok trending` - Xem trending',
                        '`hyui tiktok post <@user>` - Xem bài đăng'
                    ].join('\n'))
                    .setColor('#ff0050')
                ]
            });
        }

        switch (sub) {
            case 'video':
            case 'v':
            case '-v':
                if (!input || !input.includes('tiktok')) return message.reply('❌ Vui lòng nhập link TikTok hợp lệ!');
                await downloadAndSendVideo(message, input);
                break;

            case 'music':
            case 'm':
            case '-m':
                if (!input || !input.includes('tiktok')) return message.reply('❌ Vui lòng nhập link TikTok hợp lệ!');
                await downloadAndSendMusic(message, input);
                break;

            case 'info':
            case 'i':
            case '-i':
                const username = input.startsWith('@') ? input.substring(1) : input;
                if (!username) return message.reply('❌ Vui lòng nhập tên người dùng TikTok!');
                await showUserInfo(message, username);
                break;

            case 'search':
            case 's':
            case '-s':
                const keyword = args.slice(1).join(' ');
                if (!keyword) return message.reply('❌ Vui lòng nhập từ khóa tìm kiếm!');
                await searchAndShowResults(message, keyword);
                break;

            case 'trending':
            case 'tr':
            case '-tr':
                await showTrending(message, 1);
                break;

            case 'post':
            case 'p':
                const postUser = input.startsWith('@') ? input.substring(1) : input;
                if (!postUser) return message.reply('❌ Vui lòng nhập tên người dùng TikTok!');
                await showUserPosts(message, postUser, 'video');
                break;

            default:
                // Nếu là link, tự động tải video
                if (input && input.includes('tiktok')) {
                    await downloadAndSendVideo(message, input);
                } else {
                    return message.reply('❌ Không rõ lệnh! Dùng `hyui tiktok help` để xem hướng dẫn.');
                }
        }
    }
};

// ============================================
// AUTO DETECT LINK TIKTOK (GỌI TỪ INDEX.JS)
// ============================================
module.exports.autoDetect = async function(message) {
    if (message.author.bot) return;
    const content = message.content;
    const tiktokRegex = /https?:\/\/(?:vt\.tiktok\.com|www\.tiktok\.com|tiktok\.com)\/[^\s]+/gi;
    const links = content.match(tiktokRegex);
    if (!links || links.length === 0) return;

    // Chỉ xử lý link đầu tiên
    const url = links[0];
    await downloadAndSendVideo(message, url);
};