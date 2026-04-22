const { Client, GatewayIntentBits, Collection, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const config = require('./config.json');
const logger = require('./utils/console');
const levelManager = require('./utils/levelManager');
const chatLogger = require('./utils/chatLogger');
const dailyReset = require('./utils/dailyReset');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

client.commands = new Collection();
client.cooldowns = new Collection();
client.prefixes = config.prefixes || ['hyui'];
client.prefix = client.prefixes[0];
client.adminIds = config.adminIds || [];
client.logger = logger;

// Load commands
logger.header('LOADING COMMANDS');
const commandFolders = fs.readdirSync('./commands');
let totalCommands = 0;

for (const folder of commandFolders) {
    const commandPath = `./commands/${folder}`;
    if (!fs.existsSync(commandPath)) continue;
    
    const commandFiles = fs.readdirSync(commandPath).filter(file => file.endsWith('.js'));
    for (const file of commandFiles) {
        try {
            const command = require(`./commands/${folder}/${file}`);
            if (command.name) {
                client.commands.set(command.name, command);
                if (command.aliases) {
                    command.aliases.forEach(alias => {
                        client.commands.set(alias, command);
                    });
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
const eventFiles = fs.readdirSync('./events').filter(file => file.endsWith('.js'));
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
    console.log(`[INFO] Prefixes: ${client.prefixes.join(', ')}`);
    console.log(`[INFO] Tổng lệnh: ${client.commands.size}`);
    logger.separator();
    
    client.user.setActivity(`${client.prefix} help | Casino`, { type: 'PLAYING' });
    
    // 👉 KHỞI ĐỘNG DAILY RESET (Bảng xếp hạng chat lúc 00:00)
    dailyReset.initDailyReset(client);
    console.log(`[INFO] Daily reset scheduler đã khởi động (23h00VN)`);
});

// Message handler
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    
    // 👉 LOG CHAT (cho bảng xếp hạng người nhiều chuyện)
    chatLogger.logChat(
        message.author.id,
        message.author.username,
        message.channel.id,
        message.channel.name,
        message.guild?.id,
        message.guild?.name
    );
    
    // 👉 THÊM XP KHI CHAT THƯỜNG (cooldown 30 giây)
    const userId = message.author.id;
    const userLevel = levelManager.getUserLevel(userId);
    const lastChat = userLevel.lastChat ? new Date(userLevel.lastChat) : null;
    const now = new Date();
    
    if (!lastChat || (now - lastChat) > 5000) {
        const result = levelManager.addXp(userId, levelManager.XP_CONFIG.CHAT_XP, client);
        
        if (result.leveledUp) {
            const levelUpEmbed = new EmbedBuilder()
                .setTitle('🎉 LÊN CẤP!')
                .setDescription(`Chúc mừng ${message.author}! Bạn đã lên **Level ${result.newLevel}**!`)
                .setColor('#00ff00')
                .addFields(
                    { name: '🏆 Level mới', value: `**${result.newLevel}**`, inline: true },
                    { name: '💰 Thưởng', value: `**+${result.totalReward.toLocaleString()}** xu`, inline: true }
                )
                .setThumbnail(message.author.displayAvatarURL())
                .setFooter({ text: 'Hyui Casino • Tiếp tục chat để lên cấp!', iconURL: client.user.displayAvatarURL() });
            
            await message.channel.send({ embeds: [levelUpEmbed] }).catch(() => {});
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
    
    // LOG COMMAND
    logger.logCommand(message, commandName, args, usedPrefix);
    
    // Cooldown check
    if (!client.cooldowns.has(command.name)) {
        client.cooldowns.set(command.name, new Collection());
    }
    
    const timestamps = client.cooldowns.get(command.name);
    const cooldownAmount = (command.cooldown || 3) * 1000;
    
    if (timestamps.has(message.author.id)) {
        const expirationTime = timestamps.get(message.author.id) + cooldownAmount;
        if (now < expirationTime) {
            const timeLeft = (expirationTime - now) / 1000;
            return message.reply(`⏳ Vui lòng đợi ${timeLeft.toFixed(1)} giây nữa!`);
        }
    }
    
    timestamps.set(message.author.id, now);
    setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);
    
    try {
        await command.execute(message, args, client);
        
        // 👉 THÊM XP KHI DÙNG LỆNH BOT
        const cmdResult = levelManager.addXp(userId, levelManager.XP_CONFIG.COMMAND_XP, client);
        
        if (cmdResult.leveledUp) {
            const levelUpEmbed = new EmbedBuilder()
                .setTitle('🎉 LÊN CẤP!')
                .setDescription(`Chúc mừng ${message.author}! Bạn đã lên **Level ${cmdResult.newLevel}**!`)
                .setColor('#00ff00')
                .addFields(
                    { name: '🏆 Level mới', value: `**${cmdResult.newLevel}**`, inline: true },
                    { name: '💰 Thưởng', value: `**+${cmdResult.totalReward.toLocaleString()}** xu`, inline: true }
                )
                .setThumbnail(message.author.displayAvatarURL())
                .setFooter({ text: 'Hyui Casino • Tiếp tục dùng lệnh để lên cấp!', iconURL: client.user.displayAvatarURL() });
            
            await message.channel.send({ embeds: [levelUpEmbed] }).catch(() => {});
        }
    } catch (error) {
        logger.logError(commandName, error, message.author.id, message.author.username);
        message.reply('❌ Đã xảy ra lỗi khi thực thi lệnh!');
    }
});

// Xử lý thoát
process.on('SIGINT', () => {
    logger.logBotStatus('warn', 'Bot đang tắt...');
    client.destroy();
    process.exit(0);
});

client.login(config.token);
