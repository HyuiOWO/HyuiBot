const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { WALLPAPERS, buyWallpaper, setWallpaper, getProfile } = require('../../utils/profileManager');
const { getBalance, updateBalance } = require('../../utils/economy');

module.exports = {
    name: 'wallpaper',
    aliases: ['wall', 'hinhnen', 'bg'],
    cooldown: 3,
    description: '🎨 Xem, mua và đổi wallpaper cho profile',
    usage: '<list/buy/set> [id]',
    examples: ['wallpaper list', 'wallpaper buy gold', 'wallpaper set casino'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const action = args[0]?.toLowerCase();
        const wallpaperId = args[1]?.toLowerCase();
        
        const profile = getProfile(userId);
        
        // Xem danh sách wallpaper
        if (!action || action === 'list') {
            const itemsPerPage = 6;
            const wallpapers = Object.values(WALLPAPERS);
            const totalPages = Math.ceil(wallpapers.length / itemsPerPage);
            let currentPage = 0;
            
            const generateEmbed = (page) => {
                const start = page * itemsPerPage;
                const end = start + itemsPerPage;
                const pageWalls = wallpapers.slice(start, end);
                
                const embed = new EmbedBuilder()
                    .setTitle('🎨 KHO WALLPAPER')
                    .setDescription(`Trang **${page + 1}/${totalPages}**\nDùng \`hyui wallpaper buy <id>\` để mua\nDùng \`hyui wallpaper set <id>\` để đổi`)
                    .setColor('#ffd700')
                    .setThumbnail(client.user.displayAvatarURL())
                    .setFooter({ text: `Sở hữu: ${profile.ownedWallpapers.length}/${wallpapers.length}`, iconURL: message.author.displayAvatarURL() });
                
                pageWalls.forEach(w => {
                    const owned = profile.ownedWallpapers.includes(w.id);
                    const active = profile.wallpaper === w.id;
                    const status = active ? '✅ Đang dùng' : (owned ? '📦 Đã sở hữu' : `💰 ${w.price.toLocaleString()} xu`);
                    
                    embed.addFields({
                        name: `${w.name} [${w.id}]`,
                        value: `${w.description}\n${status}`,
                        inline: true
                    });
                });
                
                return embed;
            };
            
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('prev').setLabel('◀ Trước').setStyle(ButtonStyle.Secondary).setDisabled(true),
                new ButtonBuilder().setCustomId('next').setLabel('Sau ▶').setStyle(ButtonStyle.Secondary).setDisabled(totalPages <= 1)
            );
            
            const reply = await message.reply({ embeds: [generateEmbed(0)], components: [row] });
            
            if (totalPages <= 1) return;
            
            const filter = i => i.user.id === message.author.id;
            const collector = reply.createMessageComponentCollector({ filter, time: 60000 });
            
            collector.on('collect', async i => {
                if (i.customId === 'prev') currentPage--;
                if (i.customId === 'next') currentPage++;
                
                const newRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('prev').setLabel('◀ Trước').setStyle(ButtonStyle.Secondary).setDisabled(currentPage === 0),
                    new ButtonBuilder().setCustomId('next').setLabel('Sau ▶').setStyle(ButtonStyle.Secondary).setDisabled(currentPage === totalPages - 1)
                );
                
                await i.update({ embeds: [generateEmbed(currentPage)], components: [newRow] });
            });
            
            return;
        }
        
        // Mua wallpaper
        if (action === 'buy') {
            if (!wallpaperId) {
                return message.reply('❌ Vui lòng nhập ID wallpaper!\nVí dụ: `hyui wallpaper buy gold`');
            }
            
            const result = buyWallpaper(userId, wallpaperId);
            if (!result.success) {
                return message.reply(`❌ ${result.message}`);
            }
            
            const wallpaper = result.wallpaper;
            const balance = getBalance(userId);
            
            if (balance < wallpaper.price) {
                return message.reply(`❌ Bạn không đủ xu! Cần **${wallpaper.price.toLocaleString()}** xu, bạn có **${balance.toLocaleString()}** xu`);
            }
            
            updateBalance(userId, -wallpaper.price);
            
            const profile = getProfile(userId);
            profile.ownedWallpapers.push(wallpaperId);
            require('../../utils/profileManager').updateProfile(userId, { ownedWallpapers: profile.ownedWallpapers });
            
            const embed = new EmbedBuilder()
                .setTitle('✅ MUA THÀNH CÔNG!')
                .setDescription(`Bạn đã mua **${wallpaper.name}** với giá **${wallpaper.price.toLocaleString()}** xu!`)
                .setColor('#00ff00')
                .setThumbnail(wallpaper.image || client.user.displayAvatarURL())
                .addFields(
                    { name: '💰 Số dư còn lại', value: `${getBalance(userId).toLocaleString()} xu`, inline: true },
                    { name: '🎨 Dùng ngay', value: `\`hyui wallpaper set ${wallpaperId}\``, inline: true }
                );
            
            return message.reply({ embeds: [embed] });
        }
        
        // Đổi wallpaper
        if (action === 'set') {
            if (!wallpaperId) {
                return message.reply('❌ Vui lòng nhập ID wallpaper!\nVí dụ: `hyui wallpaper set casino`');
            }
            
            const result = setWallpaper(userId, wallpaperId);
            if (!result.success) {
                return message.reply(`❌ ${result.message}`);
            }
            
            const embed = new EmbedBuilder()
                .setTitle('✅ ĐÃ ĐỔI WALLPAPER')
                .setDescription(`Wallpaper của bạn đã được đổi thành **${result.wallpaper.name}**!`)
                .setColor(result.wallpaper.color || '#00ff00')
                .setThumbnail(result.wallpaper.image || client.user.displayAvatarURL());
            
            return message.reply({ embeds: [embed] });
        }
        
        return message.reply('❌ Hành động không hợp lệ!\nDùng: `list`, `buy <id>`, `set <id>`');
    }
};