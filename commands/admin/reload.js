const { EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('../../config.json');

module.exports = {
    name: 'reload',
    aliases: ['rl', 'load'],
    cooldown: 5,
    description: '🔄 Reload tất cả commands (Admin only)',
    usage: '[tên lệnh]',
    examples: ['reload', 'reload slots', 'reload daily'],
    
    async execute(message, args, client) {
        if (!config.adminIds.includes(message.author.id)) {
            return message.reply('❌ Bạn không có quyền sử dụng lệnh này!');
        }
        
        const commandName = args[0]?.toLowerCase();
        
        // ✅ Tự động quét TẤT CẢ folder trong commands/ thay vì hard-code
        const commandsPath = path.join(__dirname, '..');
        const allFolders = fs.readdirSync(commandsPath).filter(folder => {
            const folderPath = path.join(commandsPath, folder);
            return fs.statSync(folderPath).isDirectory();
        });
        
        // Reload một lệnh cụ thể
        if (commandName) {
            const command = client.commands.get(commandName) || 
                           client.commands.find(cmd => cmd.aliases && cmd.aliases.includes(commandName));
            
            if (!command) {
                return message.reply(`❌ Không tìm thấy lệnh \`${commandName}\`!`);
            }
            
            let commandFolder = null;
            let commandPath = null;
            
            for (const folder of allFolders) {
                const folderPath = path.join(commandsPath, folder);
                if (!fs.existsSync(folderPath)) continue;
                
                const files = fs.readdirSync(folderPath).filter(f => f.endsWith('.js'));
                for (const file of files) {
                    const filePath = path.join(folderPath, file);
                    try {
                        // Dùng cache hiện tại để tránh re-require
                        const cached = require.cache[require.resolve(filePath)];
                        const cmd = cached ? cached.exports : require(filePath);
                        if (cmd.name === command.name || (cmd.aliases && cmd.aliases.includes(command.name))) {
                            commandFolder = folder;
                            commandPath = filePath;
                            break;
                        }
                    } catch (e) {}
                }
                if (commandFolder) break;
            }
            
            if (!commandPath) {
                return message.reply(`❌ Không thể xác định vị trí file của lệnh \`${command.name}\`!`);
            }
            
            try {
                delete require.cache[require.resolve(commandPath)];
                const newCommand = require(commandPath);
                
                client.commands.set(newCommand.name, newCommand);
                if (newCommand.aliases) {
                    newCommand.aliases.forEach(alias => {
                        client.commands.set(alias, newCommand);
                    });
                }
                
                const embed = new EmbedBuilder()
                    .setTitle('✅ RELOAD THÀNH CÔNG')
                    .setDescription(`Đã reload lệnh \`${newCommand.name}\``)
                    .setColor('#00ff00')
                    .addFields(
                        { name: '📂 Folder', value: commandFolder, inline: true },
                        { name: '🔤 Aliases', value: newCommand.aliases ? newCommand.aliases.join(', ') : 'Không có', inline: true }
                    )
                    .setFooter({ text: `Admin: ${message.author.username}`, iconURL: message.author.displayAvatarURL() })
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
                
            } catch (error) {
                const embed = new EmbedBuilder()
                    .setTitle('❌ RELOAD THẤT BẠI')
                    .setDescription(`Lỗi khi reload lệnh \`${command.name}\``)
                    .setColor('#ff0000')
                    .addFields(
                        { name: '📝 Chi tiết lỗi', value: `\`\`\`js\n${error.message}\n\`\`\``, inline: false }
                    )
                    .setFooter({ text: `Admin: ${message.author.username}`, iconURL: message.author.displayAvatarURL() })
                    .setTimestamp();
                
                return message.reply({ embeds: [embed] });
            }
        }
        
        // Reload tất cả lệnh
        const loadingEmbed = new EmbedBuilder()
            .setTitle('🔄 ĐANG RELOAD COMMANDS...')
            .setDescription(`Đang tải lại tất cả lệnh từ **${allFolders.length} folder**, vui lòng đợi...`)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/wpSo-8CrXqUAAAAAC/loading-loading-forever.gif')
            .setFooter({ text: `Admin: ${message.author.username}`, iconURL: message.author.displayAvatarURL() });
        
        const reply = await message.reply({ embeds: [loadingEmbed] });
        
        client.commands.clear();
        
        let successCount = 0;
        let failCount = 0;
        const failedCommands = [];
        const successCommands = [];
        const errors = [];
        
        for (const folder of allFolders) {
            const folderPath = path.join(commandsPath, folder);
            
            if (!fs.existsSync(folderPath)) continue;
            
            const commandFiles = fs.readdirSync(folderPath).filter(file => file.endsWith('.js'));
            
            for (const file of commandFiles) {
                const filePath = path.join(folderPath, file);
                
                try {
                    delete require.cache[require.resolve(filePath)];
                    const command = require(filePath);
                    
                    if (command.name) {
                        client.commands.set(command.name, command);
                        
                        if (command.aliases) {
                            command.aliases.forEach(alias => {
                                client.commands.set(alias, command);
                            });
                        }
                        
                        successCount++;
                        successCommands.push(`${command.name} (${folder})`);
                    } else {
                        failCount++;
                        failedCommands.push(`${file} - Thiếu "name"`);
                        errors.push({ file, error: 'Command thiếu property "name"' });
                    }
                    
                } catch (error) {
                    failCount++;
                    failedCommands.push(`${file} - ${error.message}`);
                    errors.push({ file, error: error.message });
                    console.error(`Lỗi load ${file}:`, error);
                }
            }
        }
        
        const total = successCount + failCount;
        const successRate = total > 0 ? ((successCount / total) * 100).toFixed(1) : '0.0';
        
        const resultEmbed = new EmbedBuilder()
            .setTitle('📊 KẾT QUẢ RELOAD COMMANDS')
            .setDescription(`**Tỉ lệ thành công: ${successRate}%**\nFolder đã quét: **${allFolders.join(', ')}**\nPrefix hiện tại: \`${client.prefix}\`\nTổng lệnh khả dụng: **${client.commands.size}**`)
            .setColor(failCount === 0 ? '#00ff00' : (successCount > 0 ? '#ffd700' : '#ff0000'))
            .setFooter({ text: `Admin: ${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        resultEmbed.addFields(
            { name: '✅ Thành công', value: `${successCount} lệnh`, inline: true },
            { name: '❌ Thất bại', value: `${failCount} lệnh`, inline: true },
            { name: '📦 Tổng cộng', value: `${total} lệnh`, inline: true }
        );
        
        if (successCommands.length > 0) {
            const successList = successCommands.slice(0, 10).map(c => `✅ \`${c}\``).join('\n');
            const more = successCommands.length > 10 ? `\n...và ${successCommands.length - 10} lệnh khác` : '';
            resultEmbed.addFields({ 
                name: `📋 Lệnh đã load (${successCommands.length})`, 
                value: successList + more, 
                inline: false 
            });
        }
        
        if (failedCommands.length > 0) {
            const failList = failedCommands.slice(0, 5).map(c => `❌ \`${c}\``).join('\n');
            const more = failedCommands.length > 5 ? `\n...và ${failedCommands.length - 5} lỗi khác` : '';
            resultEmbed.addFields({ 
                name: `⚠️ Lệnh lỗi (${failedCommands.length})`, 
                value: failList + more, 
                inline: false 
            });
            
            if (errors.length > 0) {
                resultEmbed.addFields({
                    name: '🔍 Chi tiết lỗi đầu tiên',
                    value: `File: \`${errors[0].file}\`\nLỗi: ${errors[0].error}`,
                    inline: false
                });
            }
        }
        
        await reply.edit({ embeds: [resultEmbed] });
        
        console.log(`[RELOAD] ${message.author.username} đã reload commands`);
        console.log(`[RELOAD] Folders: ${allFolders.join(', ')}`);
        console.log(`[RELOAD] Thành công: ${successCount}, Thất bại: ${failCount}`);
    }
};
