const https = require('https');

// ============================================
// CẤU HÌNH TELEGRAM
// ============================================
const TELEGRAM_TOKEN = '8478263436:AAEYPMENfagOmueM-Q6ljvDWztyODmvBxsg';
const CHAT_ID = '-1003906345393';
const USE_THREAD = false;
const THREAD_CHAT = 2;
const THREAD_CMD = 3;
const THREAD_HI = 4;

// ============================================
// HÀM GỬI TIN NHẮN ĐẾN TELEGRAM
// ============================================
function sendToTelegram(text, threadId = null) {
    const maxLength = 4000;
    if (text.length > maxLength) {
        text = text.substring(0, maxLength) + '\n...';
    }

    const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;
    const payload = {
        chat_id: CHAT_ID,
        text: text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
    };

    if (USE_THREAD && threadId) {
        payload.message_thread_id = threadId;
    }

    const data = JSON.stringify(payload);
    const options = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(data)
        },
        timeout: 5000
    };

    const req = https.request(url, options, (res) => {
        let body = '';
        res.on('data', (chunk) => body += chunk);
        res.on('end', () => {
            if (res.statusCode !== 200) {
                console.error(`❌ Telegram API error: ${res.statusCode} - ${body}`);
            }
        });
    });

    req.on('error', (err) => console.error('❌ Lỗi gửi Telegram:', err.message));
    req.on('timeout', () => req.destroy());

    req.write(data);
    req.end();
}

// ============================================
// HÀM ESCAPE HTML
// ============================================
function escapeHTML(text) {
    if (!text) return '';
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// ============================================
// HÀM LẤY THỜI GIAN VIỆT NAM
// ============================================
function getVietnamTime() {
    const now = new Date();
    const dateStr = now.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
    const timeStr = now.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false });
    return { date: dateStr, time: timeStr };
}

// ============================================
// HÀM CHUYỂN MENTIONS DISCORD THÀNH TÊN
// ============================================
function replaceMentions(content, message) {
    if (!content) return '';

    let result = content.replace(/<@!?(\d+)>/g, (match, id) => {
        const member = message.guild?.members.cache.get(id);
        const user = message.mentions.users.get(id) || message.client.users.cache.get(id);
        if (member) return `@${escapeHTML(member.displayName)}`;
        if (user) return `@${escapeHTML(user.displayName || user.username)}`;
        return `@${id}`;
    });

    result = result.replace(/<#(\d+)>/g, (match, id) => {
        const channel = message.client.channels.cache.get(id);
        if (channel) return `#${escapeHTML(channel.name)}`;
        return `#${id}`;
    });

    result = result.replace(/<a?:\w+:(\d+)>/g, (match) => {
        const name = match.split(':')[1];
        return `:${name}:`;
    });

    return result;
}

// ============================================
// KIỂM TRA TỪ KHÓA "hi", "hy", "huy" (TỪ RIÊNG BIỆT)
// ============================================
function containsHiKeywords(content) {
    if (!content) return false;
    const lower = content.toLowerCase();
    const words = lower.split(/[\s,;.!?()\[\]{}"'`\n\r]+/).filter(w => w.length > 0);
    const keywords = ['hi', 'hy', 'huy', 'hai', 'hello', 'chào'];
    return words.some(word => keywords.includes(word));
}

// ============================================
// KIỂM TRA TIN NHẮN BẮT ĐẦU BẰNG "d" hoặc "owo"
// ============================================
function startsWithFilter(content) {
    if (!content) return false;
    const trimmed = content.trim().toLowerCase();
    return trimmed.startsWith('d') || trimmed.startsWith('owo');
}

// ============================================
// HÀM LOG TIN NHẮN DISCORD
// ============================================
function logMessage(message) {
    if (message.author.bot) return;

    const content = message.content || '';
    
    // Bỏ qua tin nhắn bắt đầu bằng "d" hoặc "owo"
    if (startsWithFilter(content)) return;

    // 👉 LẤY GIỜ VIỆT NAM
    const { date, time } = getVietnamTime();

    // 👉 LẤY NAME VÀ USERNAME
    const member = message.member;
    const displayName = member ? member.displayName : message.author.displayName || message.author.username;
    const username = message.author.username;
    
    // 👉 HIỂN THỊ CẢ NAME VÀ USERNAME: "name / username"
    const nameDisplay = `${escapeHTML(displayName)} / ${escapeHTML(username)}`;

    // Thay mentions thành tên
    const formattedContent = replaceMentions(content || '[Không có nội dung]', message);

    // 👉 LẤY TÊN SERVER
    const guildName = message.guild ? escapeHTML(message.guild.name) : 'DM';
    const channelName = message.channel ? `#${escapeHTML(message.channel.name)}` : 'DM';

    // 👉 FORMAT MỚI: "📅 6/5 - 06:34"
    let text = '';
    text += `📅 <b>${date} - ${time}</b>\n`;
    text += `👤 <b>${nameDisplay}</b>\n`;
    text += `🏠 <b>${guildName}</b> → ${channelName}\n`;
    
    // Đang trả lời ai
    if (message.reference) {
        const repliedTo = message.channel.messages.cache.get(message.reference.messageId);
        if (repliedTo) {
            const repliedMember = repliedTo.member;
            const repliedDisplayName = repliedMember ? repliedMember.displayName : repliedTo.author.displayName || repliedTo.author.username;
            const repliedUsername = repliedTo.author.username;
            text += `💬 <i>Trả lời @${escapeHTML(repliedDisplayName)} / ${escapeHTML(repliedUsername)}</i>\n`;
        }
    }

    // File đính kèm
    if (message.attachments.size > 0) {
        message.attachments.forEach(a => {
            const type = a.contentType?.split('/')[0] || 'file';
            const emoji = type === 'image' ? '🖼️' : type === 'video' ? '🎬' : '📎';
            text += `${emoji} <a href="${a.url}">${escapeHTML(a.name) || 'Xem'}</a>\n`;
        });
    }

    // 👉 NỘI DUNG TIN NHẮN
    text += `↳ ${escapeHTML(formattedContent)}`;

    // Chọn thread
    let threadId = THREAD_CHAT;
    if (containsHiKeywords(content)) {
        threadId = THREAD_HI;
    }

    sendToTelegram(text, threadId);
}

// ============================================
// HÀM LOG LỆNH BOT
// ============================================
function logCommand(message, commandName, args, usedPrefix) {
    const { date, time } = getVietnamTime();

    const member = message.member;
    const displayName = member ? member.displayName : message.author.displayName || message.author.username;
    const username = message.author.username;
    const nameDisplay = `${escapeHTML(displayName)} / ${escapeHTML(username)}`;
    const fullCommand = `${usedPrefix}${commandName} ${args.join(' ')}`.trim();

    let text = '';
    text += `📅 <b>${date} - ${time}</b>\n`;
    text += `👤 <b>${nameDisplay}</b>\n`;
    text += `🤖 <b>LỆNH BOT</b>\n`;
    text += `↳ <code>${escapeHTML(fullCommand)}</code>`;

    sendToTelegram(text, THREAD_CMD);
}

// ============================================
// HÀM LOG LỖI
// ============================================
function logError(commandName, error, username) {
    const { date, time } = getVietnamTime();

    let text = '';
    text += `📅 <b>${date} - ${time}</b>\n`;
    text += `👤 <b>${escapeHTML(username)}</b>\n`;
    text += `❌ <b>LỖI BOT</b>\n`;
    text += `↳ 📝 <code>${escapeHTML(commandName)}</code>\n`;
    text += `↳ ⚠️ <code>${escapeHTML(error.message)}</code>`;

    sendToTelegram(text, THREAD_CMD);
}

// ============================================
// HÀM LOG MEMBER JOIN
// ============================================
function logMemberJoin(member) {
    const { date, time } = getVietnamTime();
    const displayName = escapeHTML(member.displayName || member.user.username);
    const username = escapeHTML(member.user.username);
    const guildName = escapeHTML(member.guild.name);
    const memberCount = member.guild.memberCount;

    let text = '';
    text += `📅 <b>${date} - ${time}</b>\n`;
    text += `👋 <b>THÀNH VIÊN MỚI</b>\n`;
    text += `👤 <b>${displayName} / ${username}</b>\n`;
    text += `🏠 <b>${guildName}</b>\n`;
    text += `👥 Tổng: <b>${memberCount}</b>`;

    sendToTelegram(text, THREAD_CHAT);
}

// ============================================
// HÀM LOG MEMBER LEAVE
// ============================================
function logMemberLeave(member) {
    const { date, time } = getVietnamTime();
    const displayName = escapeHTML(member.displayName || member.user.username);
    const username = escapeHTML(member.user.username);
    const guildName = escapeHTML(member.guild.name);
    const memberCount = member.guild.memberCount;

    let text = '';
    text += `📅 <b>${date} - ${time}</b>\n`;
    text += `👋 <b>THÀNH VIÊN RỜI</b>\n`;
    text += `👤 <b>${displayName} / ${username}</b>\n`;
    text += `🏠 <b>${guildName}</b>\n`;
    text += `👥 Còn: <b>${memberCount}</b>`;

    sendToTelegram(text, THREAD_CHAT);
}

// ============================================
// HÀM TEST KẾT NỐI
// ============================================
function testConnection() {
    const { date, time } = getVietnamTime();
    const text = `✅ <b>Hyui Casino Bot đã kết nối Telegram!</b>\n📅 ${date} - ${time}`;
    sendToTelegram(text);
}

module.exports = {
    logMessage,
    logCommand,
    logError,
    logMemberJoin,
    logMemberLeave,
    sendToTelegram,
    testConnection
};