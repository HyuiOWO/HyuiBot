const { EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
    name: 'help',
    aliases: ['h', 'lenh', 'cmd', 'huongdan'],
    cooldown: 2,
    description: '📚 Xem danh sách lệnh hoặc chi tiết một lệnh cụ thể',
    usage: '[tên lệnh]',
    
    async execute(message, args, client) {
        const commandName = args[0]?.toLowerCase();
        
        // Nếu có tên lệnh -> hiển thị chi tiết
        if (commandName) {
            const command = client.commands.get(commandName);
            
            if (!command) {
                return message.reply(`❌ Không tìm thấy lệnh \`${commandName}\`! Dùng \`${client.prefixes[0]} help\` để xem danh sách lệnh.`);
            }
            
            const embed = new EmbedBuilder()
                .setTitle(`📖 CHI TIẾT LỆNH: ${command.name.toUpperCase()}`)
                .setColor('#ffd700')
                .setThumbnail(client.user.displayAvatarURL())
                .addFields(
                    { name: '📝 Mô tả', value: command.description || 'Không có mô tả', inline: false },
                    { name: '🔤 Aliases', value: command.aliases ? command.aliases.map(a => `\`${a}\``).join(', ') : 'Không có', inline: true },
                    { name: '⏱️ Cooldown', value: `${command.cooldown || 3} giây`, inline: true },
                    { name: '📋 Cách dùng', value: `\`${client.prefixes[0]} ${command.name} ${command.usage || ''}\``, inline: false }
                )
                .setFooter({ 
                    text: `Prefix: ${client.prefixes.join(', ')} • <> là bắt buộc, [] là tùy chọn`, 
                    iconURL: client.user.displayAvatarURL() 
                })
                .setTimestamp();
            
            if (command.examples) {
                embed.addFields({
                    name: '💡 Ví dụ',
                    value: command.examples.map(e => `\`${client.prefixes[0]} ${e}\``).join('\n'),
                    inline: false
                });
            }
            
            return message.reply({ embeds: [embed] });
        }
        
        // Không có tên lệnh -> hiển thị danh sách theo thư mục (TỰ ĐỘNG)
        const embed = new EmbedBuilder()
            .setTitle('🎰 HYUI CASINO - TRUNG TÂM TRỢ GIÚP')
            .setDescription(`🔤 **Prefix:** ${client.prefixes.map(p => `\`${p}\``).join(' • ')}\n📌 **Tổng lệnh:** ${client.commands.size}\n💡 **Xem chi tiết:** \`${client.prefixes[0]} help <tên lệnh>\``)
            .setColor('#ffd700')
            .setThumbnail('https://media.tenor.com/2l4_h5W0L-kAAAAAC/casino-lights.gif')
            .setFooter({ 
                text: `Dùng ${client.prefixes[0]} help <lệnh> để xem chi tiết • Hyui Casino`, 
                iconURL: client.user.displayAvatarURL() 
            })
            .setTimestamp();
        
        // Đọc tất cả thư mục trong commands
        const commandsPath = path.join(__dirname, '..');
        const commandFolders = fs.readdirSync(commandsPath).filter(folder => {
            const folderPath = path.join(commandsPath, folder);
            return fs.statSync(folderPath).isDirectory();
        });
        
        // Duyệt từng thư mục
        for (const folder of commandFolders) {
            const folderPath = path.join(commandsPath, folder);
            const commandFiles = fs.readdirSync(folderPath).filter(file => file.endsWith('.js'));
            
            const commands = [];
            
            for (const file of commandFiles) {
                try {
                    const command = require(`../${folder}/${file}`);
                    if (command.name && !commands.includes(command.name)) {
                        commands.push(command.name);
                    }
                } catch (error) {
                    console.log(`Lỗi đọc ${file}: ${error.message}`);
                }
            }
            
            if (commands.length > 0) {
                // Hiển thị tên thư mục như trong hệ thống (viết hoa chữ đầu)
                const displayName = folder.charAt(0).toUpperCase() + folder.slice(1);
                const cmdList = commands.map(c => `\`${c}\``).join(' • ');
                
                embed.addFields({
                    name: `${displayName} (${commands.length})`,
                    value: cmdList || 'Đang cập nhật...',
                    inline: false
                });
            }
        }
        
        embed.setImage('https://media.tenor.com/YQ0cLZVkOcgAAAAAC/casino-royale.gif');
        
        await message.reply({ embeds: [embed] });
    }
};