const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    dim: '\x1b[2m',
    
    fg: {
        red: '\x1b[31m',
        green: '\x1b[32m',
        yellow: '\x1b[33m',
        blue: '\x1b[34m',
        magenta: '\x1b[35m',
        cyan: '\x1b[36m',
        white: '\x1b[37m',
        gray: '\x1b[90m'
    },
    
    bg: {
        red: '\x1b[41m',
        green: '\x1b[42m',
        yellow: '\x1b[43m',
        blue: '\x1b[44m',
        magenta: '\x1b[45m',
        cyan: '\x1b[46m'
    }
};

class ConsoleLogger {
    constructor() {
        this.enabled = true;
        this.colors = colors; // Thêm dòng này để export colors
    }
    
    formatTime(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    }
    
    logCommand(message, commandName, args, usedPrefix) {
        if (!this.enabled) return;
        
        const time = this.formatTime();
        const userId = message.author.id;
        const username = message.author.username;
        const mention = `@${message.author.username}`;
        const fullCommand = `${usedPrefix}${commandName} ${args.join(' ')}`.trim();
        
        const guildInfo = message.guild ? 
            `${colors.fg.cyan}[${message.guild.name}]${colors.reset}` : 
            `${colors.fg.yellow}[DM]${colors.reset}`;
        
        const channelInfo = message.channel ?
            `${colors.fg.gray}#${message.channel.name}${colors.reset}` :
            '';
        
        console.log(
            `${colors.fg.green}[${time}]${colors.reset} ` +
            `${colors.fg.yellow}[${userId}]${colors.reset} ` +
            `${colors.fg.cyan}[${username}]${colors.reset} ` +
            `${colors.fg.magenta}[${mention}]${colors.reset} ` +
            `${guildInfo} ${channelInfo}\n` +
            `${colors.fg.white}${colors.bright}➜ ${fullCommand}${colors.reset}`
        );
    }
    
    logGame(message, gameName, bet, result, winAmount) {
        if (!this.enabled) return;
        
        const time = this.formatTime();
        const username = message.author.username;
        
        const resultColor = winAmount > 0 ? colors.fg.green : colors.fg.red;
        const resultText = winAmount > 0 ? `THẮNG +${winAmount}` : `THUA -${bet}`;
        
        console.log(
            `${colors.fg.green}[${time}]${colors.reset} ` +
            `${colors.fg.cyan}[${username}]${colors.reset} ` +
            `${colors.fg.yellow}[${gameName.toUpperCase()}]${colors.reset} ` +
            `${colors.fg.white}Cược: ${bet}${colors.reset} ➜ ` +
            `${resultColor}${resultText} xu${colors.reset}`
        );
    }
    
    logEconomy(message, command, amount, newBalance) {
        if (!this.enabled) return;
        
        const time = this.formatTime();
        const username = message.author.username;
        
        const cmdColors = {
            daily: colors.fg.yellow,
            work: colors.fg.blue,
            beg: colors.fg.magenta,
            crime: colors.fg.red,
            weekly: colors.fg.green,
            pay: colors.fg.cyan,
            rob: colors.fg.red
        };
        
        const cmdColor = cmdColors[command] || colors.fg.white;
        
        console.log(
            `${colors.fg.green}[${time}]${colors.reset} ` +
            `${colors.fg.cyan}[${username}]${colors.reset} ` +
            `${cmdColor}[${command.toUpperCase()}]${colors.reset} ` +
            `${colors.fg.white}${amount > 0 ? '+' : ''}${amount} xu${colors.reset} ➜ ` +
            `${colors.fg.green}Số dư: ${newBalance} xu${colors.reset}`
        );
    }
    
    logError(commandName, error, userId, username) {
        if (!this.enabled) return;
        
        const time = this.formatTime();
        
        console.log(
            `${colors.bg.red}${colors.fg.white} [ERROR] ${colors.reset} ` +
            `${colors.fg.green}[${time}]${colors.reset} ` +
            `${colors.fg.yellow}[${userId}]${colors.reset} ` +
            `${colors.fg.cyan}[${username}]${colors.reset} ` +
            `${colors.fg.red}Lệnh: ${commandName}${colors.reset}`
        );
        console.log(`${colors.fg.red}  ↳ ${error.message}${colors.reset}`);
    }
    
    logBotStatus(status, details = '') {
        const time = this.formatTime();
        const statusColors = {
            ready: colors.fg.green,
            error: colors.fg.red,
            warn: colors.fg.yellow,
            info: colors.fg.cyan
        };
        
        const color = statusColors[status] || colors.fg.white;
        
        console.log(
            `${colors.fg.green}[${time}]${colors.reset} ` +
            `${color}[${status.toUpperCase()}]${colors.reset} ` +
            `${colors.fg.white}${details}${colors.reset}`
        );
    }
    
    separator(char = '━', length = 80) {
        console.log(colors.fg.gray + char.repeat(length) + colors.reset);
    }
    
    header(text) {
        this.separator();
        console.log(`${colors.fg.cyan}${colors.bright}  ${text}${colors.reset}`);
        this.separator();
    }
    
    enable() {
        this.enabled = true;
    }
    
    disable() {
        this.enabled = false;
    }
}

module.exports = new ConsoleLogger();