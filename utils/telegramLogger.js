const https = require('https');

// ============================================
// CẤU HÌNH TELEGRAM
// ============================================
const TELEGRAM_TOKEN = '8478263436:AAEYPMENfagOmueM-Q6ljvDWztyODmvBxsg';
const TELEGRAM_CHAT_ID = '7541810538';

// ============================================
// HÀM GỬI TIN NHẮN ĐẾN TELEGRAM
// ============================================
function sendToTelegram(text) {
    // Giới hạn Telegram là 4096 ký tự
    const maxLength = 4000;
    
    if (text.length > maxLength) {
        text = text.substring(0, maxLength) + '\n... (tin nhắn quá dài)';
    }
    
    const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;
    const data = JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
    });
    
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
// HÀM ESCAPE HTML CHO TELEGRAM
// ============================================
function escapeHTML(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// ============================================
// HÀM LOG TIN NHẮN DISCORD
// ============================================
function logMessage(message) {
    if (message.author.bot) return; // Bỏ qua bot
    
    const now = new Date();
    const time = now.toLocaleTimeString('vi-VN', { hour12: false });
    const date = now.toLocaleDateString('vi-VN');
    
    const username = escapeHTML(message.author.username);
    const userId = message.author.id;
    const content = escapeHTML(message.content || '[Không có nội dung]');
    
    const guildName = message.guild ? escapeHTML(message.guild.name) : 'DM';
    const channelName = message.channel ? escapeHTML(`#${message.channel.name}`) : 'DM';
    
    // Format tin nhắn
    let text = '';
    text += `📅 <b>${date} ${time}</b>\n`;
    text += `👤 <b>${username}</b> (ID: <code>${userId}</code>)\n`;
    text += `🏠 <b>${guildName}</b> → ${channelName}\n`;
    
    // Nếu có attachment
    if (message.attachments.size > 0) {
        const attachments = message.attachments.map(a => a.url).join('\n');
        text += `📎 <b>Đính kèm:</b>\n${attachments}\n`;
    }
    
    // Nếu có reply
    if (message.reference) {
        text += `💬 <i>Trả lời tin nhắn</i>\n`;
    }
    
    text += `━━━━━━━━━━━━━━━━━━━━\n`;
    text += `${content}\n`;
    text += `━━━━━━━━━━━━━━━━━━━━`;
    
    sendToTelegram(text);
}

// ============================================
// HÀM LOG LỆNH BOT
// ============================================
function logCommand(message, commandName, args, usedPrefix) {
    const now = new Date();
    const time = now.toLocaleTimeString('vi-VN', { hour12: false });
    
    const username = escapeHTML(message.author.username);
    const fullCommand = `${usedPrefix}${commandName} ${args.join(' ')}`.trim();
    
    let text = '';
    text += `🤖 <b>LỆNH BOT</b>\n`;
    text += `⏰ <b>${time}</b>\n`;
    text += `👤 <b>${username}</b>\n`;
    text += `📝 <code>${escapeHTML(fullCommand)}</code>`;
    
    sendToTelegram(text);
}

// ============================================
// HÀM LOG LỖI
// ============================================
function logError(commandName, error, userId, username) {
    const now = new Date();
    const time = now.toLocaleTimeString('vi-VN', { hour12: false });
    
    let text = '';
    text += `❌ <b>LỖI</b>\n`;
    text += `⏰ <b>${time}</b>\n`;
    text += `👤 <b>${escapeHTML(username)}</b> (ID: <code>${userId}</code>)\n`;
    text += `📝 Lệnh: <code>${escapeHTML(commandName)}</code>\n`;
    text += `⚠️ <code>${escapeHTML(error.message)}</code>`;
    
    sendToTelegram(text);
}

// ============================================
// HÀM LOG GAME (THẮNG/THUA)
// ============================================
function logGame(message, gameName, bet, result, winAmount) {
    const now = new Date();
    const time = now.toLocaleTimeString('vi-VN', { hour12: false });
    const username = escapeHTML(message.author.username);
    
    const resultEmoji = winAmount > 0 ? '✅ THẮNG' : '❌ THUA';
    const resultText = winAmount > 0 ? `+${winAmount.toLocaleString()}` : `-${bet.toLocaleString()}`;
    
    let text = '';
    text += `🎰 <b>GAME: ${gameName.toUpperCase()}</b>\n`;
    text += `⏰ <b>${time}</b>\n`;
    text += `👤 <b>${username}</b>\n`;
    text += `💰 Cược: <b>${bet.toLocaleString()} xu</b>\n`;
    text += `${resultEmoji}: <b>${resultText} xu</b>`;
    
    sendToTelegram(text);
}

// ============================================
// HÀM LOG MEMBER JOIN/LEAVE
// ============================================
function logMemberJoin(member) {
    const username = escapeHTML(member.user.username);
    const guildName = escapeHTML(member.guild.name);
    const memberCount = member.guild.memberCount;
    
    let text = '';
    text += `👋 <b>THÀNH VIÊN MỚI</b>\n`;
    text += `👤 <b>${username}</b>\n`;
    text += `🏠 <b>${guildName}</b>\n`;
    text += `👥 Tổng: <b>${memberCount}</b> thành viên`;
    
    sendToTelegram(text);
}

function logMemberLeave(member) {
    const username = escapeHTML(member.user.username);
    const guildName = escapeHTML(member.guild.name);
    const memberCount = member.guild.memberCount;
    
    let text = '';
    text += `👋 <b>THÀNH VIÊN RỜI</b>\n`;
    text += `👤 <b>${username}</b>\n`;
    text += `🏠 <b>${guildName}</b>\n`;
    text += `👥 Còn: <b>${memberCount}</b> thành viên`;
    
    sendToTelegram(text);
}

module.exports = {
    logMessage,
    logCommand,
    logError,
    logGame,
    logMemberJoin,
    logMemberLeave,
    sendToTelegram
};