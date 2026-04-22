const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder } = require('discord.js');
const { formatProfile, WALLPAPERS, BADGES, getProfile, updateProfile } = require('../../utils/profileManager');
const { getBalance } = require('../../utils/economy');
const { getUserLevel, getXpNeeded, getProgressBar, getTopLevels } = require('../../utils/levelManager');
const db = require('../../database/db');

module.exports = {
    name: 'profile',
    aliases: ['pf', 'hoso', 'info'],
    cooldown: 3,
    description: '👤 Xem profile của bạn hoặc người khác',
    usage: '[@user]',
    examples: ['profile', 'profile @nguoichoi'],
    
    async execute(message, args, client) {
        const target = message.mentions.users.first() || message.author;
        const userId = target.id;
        
        const profileData = await formatProfile(userId, target, client);
        const { wallpaper, profile, userData, levelData, xpNeeded, badgeString } = profileData;
        
        // Lấy rank
        const topLevels = getTopLevels(1000);
        const rank = topLevels.findIndex(u => u.userId === userId) + 1 || '???';
        
        // Thanh XP
        const progressBar = getProgressBar(levelData.xp, xpNeeded, 20);
        const percent = Math.min((levelData.xp / xpNeeded) * 100, 100).toFixed(1);
        
        // Tạo embed chính
        const embed = new EmbedBuilder()
            .setAuthor({ 
                name: `${target.username}`, 
                iconURL: target.displayAvatarURL() 
            })
            .setDescription(profile.bio || 'Chưa có giới thiệu\n*Dùng `hyui profile setbio <nội dung>` để thêm*')
            .setColor(wallpaper.color || '#1a1a2e')
            .setThumbnail(target.displayAvatarURL({ dynamic: true, size: 1024 }))
            .addFields(
                { 
                    name: '📊 **Level**', 
                    value: `**${levelData.level}** (Rank: #${rank.toLocaleString()})`, 
                    inline: true 
                },
                { 
                    name: '✨ **XP**', 
                    value: `**${levelData.xp.toLocaleString()}/${xpNeeded.toLocaleString()}**`, 
                    inline: true 
                },
                { 
                    name: '💰 **Số dư**', 
                    value: `**${userData.balance.toLocaleString()}** xu`, 
                    inline: true 
                },
                {
                    name: '📈 **Tiến độ XP**',
                    value: `${progressBar} **${percent}%**`,
                    inline: false
                }
            )
            .setFooter({ 
                text: `Hyui Casino • ${target.username} • Dùng hyui help để xem lệnh`, 
                iconURL: client.user.displayAvatarURL() 
            })
            .setTimestamp();
        
        // Thêm banner ảnh to
        if (wallpaper.image) {
            embed.setImage(wallpaper.image);
        }
        
        // Thêm badge nếu có
        if (badgeString && badgeString !== 'Chưa có huy hiệu') {
            embed.addFields({ name: '🎖️ **Huy hiệu**', value: badgeString, inline: false });
        }
        
        // Thêm thống kê game
        const winRate = userData.total_bet > 0 ? ((userData.total_win / userData.total_bet) * 100).toFixed(1) : '0.0';
        embed.addFields({
            name: '🎮 **Thống kê game**',
            value: `Thắng: **${userData.wins || 0}** | Thua: **${userData.losses || 0}** | Tỉ lệ: **${winRate}%**\nTổng cược: **${(userData.total_bet || 0).toLocaleString()}** xu`,
            inline: false
        });
        
        // Tạo hàng nút
        const row1 = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`profile_wallpaper_${userId}`)
                .setLabel('🎨 Kho Ảnh')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId(`profile_badges_${userId}`)
                .setLabel('🎖️ Huy Hiệu')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId(`profile_edit_${userId}`)
                .setLabel('✏️ Sửa Bio')
                .setStyle(ButtonStyle.Secondary)
        );
        
        const row2 = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`profile_inv_${userId}`)
                .setLabel('🎒 Túi Đồ')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId(`profile_stats_${userId}`)
                .setLabel('📊 Chi Tiết')
                .setStyle(ButtonStyle.Primary)
        );
        
        const reply = await message.reply({ 
            embeds: [embed], 
            components: target.id === message.author.id ? [row1, row2] : [row2] 
        });
        
        // Chỉ xử lý nút nếu là profile của chính mình
        if (target.id !== message.author.id) return;
        
        const filter = i => i.user.id === message.author.id;
        const collector = reply.createMessageComponentCollector({ filter, time: 120000 });
        
        collector.on('collect', async i => {
            if (i.customId === `profile_wallpaper_${userId}`) {
                const wallEmbed = new EmbedBuilder()
                    .setTitle('🎨 KHO WALLPAPER CỦA BẠN')
                    .setColor('#ffd700')
                    .setDescription('Dùng `hyui wallpaper list` để xem tất cả wallpaper\nDùng `hyui wallpaper set <id>` để đổi');
                
                const currentProfile = getProfile(userId);
                const owned = currentProfile.ownedWallpapers.map(id => {
                    const w = WALLPAPERS[id];
                    const active = id === currentProfile.wallpaper ? '✅' : '📦';
                    return `${active} **${w.name}** - ${w.description}`;
                }).join('\n');
                
                wallEmbed.addFields({ 
                    name: `📦 Đã sở hữu (${currentProfile.ownedWallpapers.length}/${Object.keys(WALLPAPERS).length})`, 
                    value: owned || 'Chưa có' 
                });
                
                await i.reply({ embeds: [wallEmbed], ephemeral: true });
            }
            
            if (i.customId === `profile_badges_${userId}`) {
                const badgeEmbed = new EmbedBuilder()
                    .setTitle('🎖️ HUY HIỆU CỦA BẠN')
                    .setColor('#ffd700');
                
                const currentProfile = getProfile(userId);
                const allBadges = Object.entries(BADGES).map(([id, badge]) => {
                    const owned = currentProfile.badges.includes(id);
                    return `${owned ? '✅' : '🔒'} **${badge.emoji} ${badge.name}** - ${badge.description}`;
                }).join('\n');
                
                badgeEmbed.setDescription(allBadges);
                
                await i.reply({ embeds: [badgeEmbed], ephemeral: true });
            }
            
            if (i.customId === `profile_edit_${userId}`) {
                const editEmbed = new EmbedBuilder()
                    .setTitle('✏️ SỬA GIỚI THIỆU')
                    .setColor('#ffd700')
                    .setDescription('Dùng lệnh sau để sửa giới thiệu:\n`hyui profile setbio <nội dung>`\n\nVí dụ: `hyui profile setbio Tôi là đại gia casino!`')
                    .setFooter({ text: 'Tối đa 100 ký tự' });
                
                await i.reply({ embeds: [editEmbed], ephemeral: true });
            }
            
            if (i.customId === `profile_inv_${userId}`) {
                const inv = db.getInventory(userId);
                const invEmbed = new EmbedBuilder()
                    .setTitle('🎒 TÚI ĐỒ CỦA BẠN')
                    .setColor('#ffd700');
                
                const items = Object.entries(inv);
                if (items.length === 0) {
                    invEmbed.setDescription('Túi đồ trống! Hãy mua vật phẩm bằng lệnh `hyui shop`.');
                } else {
                    const itemList = items.map(([item, qty]) => `📦 **${item}**: ${qty}`).join('\n');
                    invEmbed.setDescription(itemList);
                }
                
                await i.reply({ embeds: [invEmbed], ephemeral: true });
            }
            
            if (i.customId === `profile_stats_${userId}`) {
                const statsEmbed = new EmbedBuilder()
                    .setTitle('📊 CHI TIẾT THỐNG KÊ')
                    .setColor('#ffd700')
                    .addFields(
                        { name: '🎰 Số lần chơi', value: `${userData.wins + userData.losses || 0}`, inline: true },
                        { name: '🏆 Thắng', value: `${userData.wins || 0}`, inline: true },
                        { name: '💔 Thua', value: `${userData.losses || 0}`, inline: true },
                        { name: '💰 Tổng cược', value: `${(userData.total_bet || 0).toLocaleString()} xu`, inline: true },
                        { name: '💎 Tổng thắng', value: `${(userData.total_win || 0).toLocaleString()} xu`, inline: true },
                        { name: '📅 Ngày tham gia', value: profile.stats?.joined ? new Date(profile.stats.joined).toLocaleDateString('vi-VN') : 'Không rõ', inline: true }
                    );
                
                await i.reply({ embeds: [statsEmbed], ephemeral: true });
            }
        });
        
        collector.on('end', async () => {
            // Không disable nút để giữ giao diện đẹp
        });
    }
};