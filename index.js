const { Client, GatewayIntentBits, Collection, EmbedBuilder, ActivityType } = require('discord.js');
const fs = require('fs');
const config = require('./config.json');
const logger = require('./utils/console');
const { connectDB } = require('./database/mongodb');

// 👉 KHỞI ĐỘNG WEB SERVER (Cho Render)
const { setClient } = require('./server.js');

// 👉 KHỞI ĐỘNG TELEGRAM LOGGER
const telegramLogger = require('./utils/telegramLogger');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

client.commands  = new Collection();
client.cooldowns = new Collection();
client.prefixes  = config.prefixes || ['hyui'];
client.prefix    = client.prefixes[0];
client.adminIds  = config.adminIds || [];
client.logger    = logger;

// Load commands
logger.header('LOADING COMMANDS');
const commandFolders = fs.readdirSync('./commands');
let totalCommands = 0;

for (const folder of commandFolders) {
    const commandPath = `./commands/${folder}`;
    if (!fs.existsSync(commandPath)) continue;

    const commandFiles = fs.readdirSync(commandPath).filter(f => f.endsWith('.js'));
    for (const file of commandFiles) {
        try {
            const command = require(`./commands/${folder}/${file}`);
            if (command.name) {
                client.commands.set(command.name, command);
                if (command.aliases) {
                    command.aliases.forEach(alias => client.commands.set(alias, command));
                }
                totalCommands++;
                console.log(`  ✓ ${command.name} (${folder})`);
            } else {
                console.log(`  ⚠ ${file} - Thiếu "name"`);
            }
        } catch (error) {
            console.log(`  ✗ ${file} - ${error.message}`);
        }
    }
}

logger.separator();
console.log(`[INFO] Đã load ${totalCommands} lệnh`);

// Load events
const eventFiles = fs.readdirSync('./events').filter(f => f.endsWith('.js'));
for (const file of eventFiles) {
    const event = require(`./events/${file}`);
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
    } else {
        client.on(event.name, (...args) => event.execute(...args));
    }
}

// Ready event
client.once('ready', () => {
    logger.header('BOT READY');
    console.log(`[READY] Đăng nhập với tên ${client.user.tag}`);
    console.log(`[INFO] Admin IDs: ${client.adminIds.join(', ')}`);
    console.log(`[INFO] Prefixes:  ${client.prefixes.join(', ')}`);
    console.log(`[INFO] Tổng lệnh: ${client.commands.size}`);
    console.log(`[INFO] Telegram Logger: Đã kích hoạt`);
    console.log(`[INFO] TikTok Auto Detect: Đã kích hoạt`);
    logger.separator();

    // 👉 SET CLIENT CHO WEB SERVER
    setClient(client);

    // Gửi thông báo khởi động lên Telegram
    telegramLogger.sendToTelegram(`✅ <b>Hyui Casino Bot đã khởi động!</b>\n⏰ ${new Date().toLocaleString('vi-VN')}\n📊 ${client.commands.size} lệnh đã sẵn sàng`);

    client.user.setActivity(`${client.prefix} help | Casino`, { type: ActivityType.Playing });

    // Khởi động daily reset (23:00 VN)
    const dailyReset = require('./utils/dailyReset');
    dailyReset.initDailyReset(client);
    console.log(`[INFO] Daily reset scheduler đã khởi động (23:00 VN)`);
});

// Message handler
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // 👉 TỰ ĐỘNG PHÁT HIỆN LINK TIKTOK
    const tiktokModule = require('./commands/info/tiktok');
    tiktokModule.autoDetect(message);

    const userId = message.author.id;
    const now = new Date();

    // 👉 GỬI TẤT CẢ TIN NHẮN VỀ TELEGRAM
    telegramLogger.logMessage(message);

    // Log chat (async, không cần await)
    const chatLogger = require('./utils/chatLogger');
    chatLogger.logChat(
        userId,
        message.author.username,
        message.channel.id,
        message.channel.name,
        message.guild?.id,
        message.guild?.name
    ).catch(() => {});

    // Thêm XP khi chat thường
    const levelManager = require('./utils/levelManager');
    const lvl = await levelManager.getUserLevel(userId);
    const lastChat = lvl.lastChat ? new Date(lvl.lastChat) : null;

    if (!lastChat || (now - lastChat) > 30000) {
        const result = await levelManager.addXp(userId, levelManager.XP_CONFIG.CHAT_XP, client);
        if (result.leveledUp) {
            const embed = new EmbedBuilder()
                .setTitle('🎉 LÊN CẤP!')
                .setDescription(`Chúc mừng ${message.author}! Bạn đã lên **Level ${result.newLevel}**!`)
                .setColor('#00ff00')
                .addFields(
                    { name: '🏆 Level mới', value: `**${result.newLevel}**`, inline: true },
                    { name: '💰 Thưởng',    value: `**+${result.totalReward.toLocaleString()}** xu`, inline: true }
                )
                .setThumbnail(message.author.displayAvatarURL())
                .setFooter({ text: 'Hyui Casino • Tiếp tục chat để lên cấp!', iconURL: client.user.displayAvatarURL() });
            await message.channel.send({ embeds: [embed] }).catch(() => {});
        }
    }

    // Kiểm tra prefix
    let usedPrefix = null;
    for (const prefix of client.prefixes) {
        if (message.content.toLowerCase().startsWith(prefix.toLowerCase())) {
            usedPrefix = prefix;
            break;
        }
    }
    if (!usedPrefix) return;

    const args = message.content.slice(usedPrefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();
    const command = client.commands.get(commandName);
    if (!command) return;

    // 👉 LOG LỆNH BOT VỀ TELEGRAM
    telegramLogger.logCommand(message, commandName, args, usedPrefix);

    logger.logCommand(message, commandName, args, usedPrefix);

    // Cooldown check
    if (!client.cooldowns.has(command.name)) {
        client.cooldowns.set(command.name, new Collection());
    }
    const timestamps = client.cooldowns.get(command.name);
    const cooldownAmount = (command.cooldown || 3) * 1000;

    if (timestamps.has(userId)) {
        const expirationTime = timestamps.get(userId) + cooldownAmount;
        if (now < expirationTime) {
            const timeLeft = (expirationTime - now) / 1000;
            return message.reply(`⏳ Vui lòng đợi **${timeLeft.toFixed(1)}** giây nữa!`);
        }
    }

    timestamps.set(userId, now.getTime());
    setTimeout(() => timestamps.delete(userId), cooldownAmount);

    try {
        await command.execute(message, args, client);

        // Thêm XP khi dùng lệnh
        const cmdResult = await levelManager.addXp(userId, levelManager.XP_CONFIG.COMMAND_XP, client);
        if (cmdResult.leveledUp) {
            const embed = new EmbedBuilder()
                .setTitle('🎉 LÊN CẤP!')
                .setDescription(`Chúc mừng ${message.author}! Bạn đã lên **Level ${cmdResult.newLevel}**!`)
                .setColor('#00ff00')
                .addFields(
                    { name: '🏆 Level mới', value: `**${cmdResult.newLevel}**`, inline: true },
                    { name: '💰 Thưởng',    value: `**+${cmdResult.totalReward.toLocaleString()}** xu`, inline: true }
                )
                .setThumbnail(message.author.displayAvatarURL())
                .setFooter({ text: 'Hyui Casino • Tiếp tục dùng lệnh để lên cấp!', iconURL: client.user.displayAvatarURL() });
            await message.channel.send({ embeds: [embed] }).catch(() => {});
        }
    } catch (error) {
        logger.logError(commandName, error, userId, message.author.username);
        
        // 👉 LOG LỖI VỀ TELEGRAM
        telegramLogger.logError(commandName, error, userId, message.author.username);
        
        message.reply('❌ Đã xảy ra lỗi khi thực thi lệnh!').catch(() => {});
    }
});

// Xử lý thoát
process.on('SIGINT', () => {
    telegramLogger.sendToTelegram('⚠️ <b>Bot đang tắt...</b>');
    logger.logBotStatus('warn', 'Bot đang tắt...');
    client.destroy();
    process.exit(0);
});

// ✅ Kết nối MongoDB TRƯỚC khi login bot
async function main() {
    console.log('[Startup] Đang kết nối MongoDB...');
    await connectDB();
    console.log('[Startup] Đang đăng nhập Discord...');
    await client.login(config.token);
}

main().catch(err => {
    console.error('[Startup] ❌ Lỗi khởi động:', err);
    telegramLogger.sendToTelegram(`❌ <b>Lỗi khởi động bot!</b>\n<code>${err.message}</code>`);
    process.exit(1);
});