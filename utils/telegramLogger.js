const https = require('https');

// ============================================
// CẤU HÌNH TELEGRAM
// ============================================
const TELEGRAM_TOKEN = '8478263436:AAEYPMENfagOmueM-Q6ljvDWztyODmvBxsg';

// 👉 CHAT ID ĐÚNG CHO SUPERGROUP (có -100 phía trước)
const CHAT_ID = '-1003906345393';

// 👉 THREAD ID (nếu có)
const THREAD_CHAT = 2;
const THREAD_CMD = 3;
const THREAD_HI = 4;

// 👉 Bật/tắt thread
const USE_THREAD = true;

// ============================================
// HÀM GỬI TIN NHẮN ĐẾN TELEGRAM
// ============================================
function sendToTelegram(text, threadId = null) {
    const maxLength = 4000;
    
    if (text.length > maxLength) {
        text = text.substring(0, maxLength) + '\n... (tin nhắn quá dài)';
    }
    
    const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;
    
    const payload = {
        chat_id: CHAT_ID,
        text: text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
    };
    
    // Chỉ thêm thread nếu USE_THREAD = true và có threadId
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
    
    req.on('error', (err) => {
        console.error('❌ Lỗi gửi Telegram:', err.message);
    });
    
    req.on('timeout', () => {
        req.destroy();
    });
    
    req.write(data);
    req.end();
}

// ============================================
// HÀM ESCAPE HTML
// ============================================
function escapeHTML(text) {
    if (!text) return '';
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
// HÀM KIỂM TRA TỪ KHÓA
// ============================================
function containsHiKeywords(content) {
    if (!content) return false;
    const lower = content.toLowerCase();
    const keywords = ['hi', 'hy', 'huy', 'hai', 'hello', 'chào'];
    return keywords.some(kw => lower.includes(kw));
}

function startsWithD(content) {
    if (!content) return false;
    const trimmed = content.trim().toLowerCase();
    return trimmed.startsWith('d');
}

// ============================================
// HÀM LOG TIN NHẮN
// ============================================
function logMessage(message) {
    if (message.author.bot) return;
    
    const content = message.content || '';
    if (startsWithD(content)) return;
    
    const now = new Date();
    const time = now.toLocaleTimeString('vi-VN', { hour12: false });
    const date = now.toLocaleDateString('vi-VN');
    
    const member = message.member;
    const displayName = member ? member.displayName : message.author.displayName || message.author.username;
    const username = escapeHTML(displayName);
    const formattedContent = replaceMentions(content || '[Không có nội dung]', message);
    
    const guildName = message.guild ? escapeHTML(message.guild.name) : '💬 DM';
    const channelName = message.channel ? `#${escapeHTML(message.channel.name)}` : 'DM';
    
    let text = '';
    text += `📅 <b>${date} ${time}</b>\n`;
    text += `👤 <b>${username}</b>\n`;
    text += `🏠 <b>${guildName}</b> → ${channelName}\n`;
    
    if (message.reference) {
        const repliedTo = message.channel.messages.cache.get(message.reference.messageId);
        if (repliedTo) {
            const repliedMember = repliedTo.member;
            const repliedName = repliedMember ? repliedMember.displayName : repliedTo.author.displayName || repliedTo.author.username;
            text += `💬 <i>Trả lời <b>@${escapeHTML(repliedName)}</b></i>\n`;
        }
    }
    
    if (message.attachments.size > 0) {
        message.attachments.forEach(a => {
            const type = a.contentType?.split('/')[0] || 'file';
            const emoji = type === 'image' ? '🖼️' : type === 'video' ? '🎬' : '📎';
            text += `${emoji} <a href="${a.url}">${escapeHTML(a.name) || 'Xem'}</a>\n`;
        });
    }
    
    text += `━━━━━━━━━━\n${escapeHTML(formattedContent)}\n━━━━━━━━━━`;
    
    // 👉 Chọn thread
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
    const now = new Date();
    const time = now.toLocaleTimeString('vi-VN', { hour12: false });
    
    const member = message.member;
    const displayName = member ? member.displayName : message.author.displayName || message.author.username;
    const username = escapeHTML(displayName);
    const fullCommand = `${usedPrefix}${commandName} ${args.join(' ')}`.trim();
    
    let text = '';
    text += `🤖 <b>LỆNH</b>\n`;
    text += `⏰ ${time}\n`;
    text += `👤 <b>${username}</b>\n`;
    text += `📝 <code>${escapeHTML(fullCommand)}</code>`;
    
    sendToTelegram(text, THREAD_CMD);
}

// ============================================
// HÀM LOG LỖI
// ============================================
function logError(commandName, error, username) {
    const now = new Date();
    const time = now.toLocaleTimeString('vi-VN', { hour12: false });
    
    let text = '';
    text += `❌ <b>LỖI</b>\n`;
    text += `⏰ ${time}\n`;
    text += `👤 <b>${escapeHTML(username)}</b>\n`;
    text += `📝 <code>${escapeHTML(commandName)}</code>\n`;
    text += `⚠️ <code>${escapeHTML(error.message)}</code>`;
    
    sendToTelegram(text, THREAD_CMD);
}

// ============================================
// HÀM LOG MEMBER
// ============================================
function logMemberJoin(member) {
    const displayName = escapeHTML(member.displayName || member.user.username);
    const guildName = escapeHTML(member.guild.name);
    const memberCount = member.guild.memberCount;
    
    let text = '';
    text += `👋 <b>THÀNH VIÊN MỚI</b>\n`;
    text += `👤 <b>@${displayName}</b>\n`;
    text += `🏠 <b>${guildName}</b>\n`;
    text += `👥 Tổng: <b>${memberCount}</b>`;
    
    sendToTelegram(text);
}

function logMemberLeave(member) {
    const displayName = escapeHTML(member.displayName || member.user.username);
    const guildName = escapeHTML(member.guild.name);
    const memberCount = member.guild.memberCount;
    
    let text = '';
    text += `👋 <b>THÀNH VIÊN RỜI</b>\n`;
    text += `👤 <b>@${displayName}</b>\n`;
    text += `🏠 <b>${guildName}</b>\n`;
    text += `👥 Còn: <b>${memberCount}</b>`;
    
    sendToTelegram(text);
}

// ============================================
// TEST KẾT NỐI
// ============================================
function testConnection() {
    const text = `✅ <b>Hyui Casino Bot đã kết nối Telegram!</b>\n⏰ ${new Date().toLocaleString('vi-VN')}\n🔗 Chat ID: ${CHAT_ID}`;
    sendToTelegram(text);
}

module.exports = {
    logMessage, logCommand, logError,
    logMemberJoin, logMemberLeave,
    sendToTelegram, testConnection
};