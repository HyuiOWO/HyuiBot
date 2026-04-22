const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

class RestartHandler {
    constructor() {
        this.restartFile = path.join(__dirname, '..', 'cache', 'restart.json');
        this.isRestarting = false;
    }
    
    checkRestart() {
        if (fs.existsSync(this.restartFile)) {
            try {
                const data = JSON.parse(fs.readFileSync(this.restartFile, 'utf8'));
                return data;
            } catch (error) {
                console.error('Lỗi đọc file restart:', error);
                return null;
            }
        }
        return null;
    }
    
    clearRestartFile() {
        if (fs.existsSync(this.restartFile)) {
            fs.unlinkSync(this.restartFile);
        }
    }
    
    async sendRestartSuccess(client) {
        const restartData = this.checkRestart();
        if (!restartData) return;
        
        try {
            const channel = await client.channels.fetch(restartData.channelId);
            if (channel) {
                const { EmbedBuilder } = require('discord.js');
                
                const uptime = process.uptime();
                const minutes = Math.floor(uptime / 60);
                const seconds = Math.floor(uptime % 60);
                
                const embed = new EmbedBuilder()
                    .setTitle('✅ KHỞI ĐỘNG LẠI THÀNH CÔNG!')
                    .setDescription(`Bot đã khởi động lại thành công!`)
                    .setColor('#00ff00')
                    .setThumbnail(client.user.displayAvatarURL())
                    .addFields(
                        { name: '👤 Admin', value: `<@${restartData.authorId}>`, inline: true },
                        { name: '⏱️ Thời gian khởi động', value: `${minutes}m ${seconds}s`, inline: true },
                        { name: '📊 Tổng lệnh', value: `${client.commands.size}`, inline: true },
                        { name: '🔤 Prefix', value: client.prefixes.join(', '), inline: false }
                    )
                    .setFooter({ text: 'Hyui Casino • Sẵn sàng phục vụ!', iconURL: client.user.displayAvatarURL() })
                    .setTimestamp();
                
                await channel.send({ embeds: [embed] });
            }
        } catch (error) {
            console.error('Lỗi gửi thông báo restart:', error);
        }
        
        this.clearRestartFile();
    }
    
    autoRestart(scriptPath) {
        const child = spawn('node', [scriptPath], {
            stdio: 'inherit',
            detached: true
        });
        
        child.on('error', (err) => {
            console.error('Lỗi spawn process:', err);
        });
        
        child.unref();
        return child;
    }
}

module.exports = new RestartHandler();