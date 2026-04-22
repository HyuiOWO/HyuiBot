const { EmbedBuilder, ChannelType } = require('discord.js');

module.exports = {
    name: 'serverinfo',
    aliases: ['sever', 'sinfo', 'guildinfo', 'thongtin', 'severinfo'],
    cooldown: 5,
    description: '📊 Xem thông tin chi tiết về server',
    
    async execute(message, args, client) {
        const { guild } = message;
        
        // Fetch tất cả members để có số liệu chính xác
        await guild.members.fetch();
        
        // Lấy owner
        const owner = await guild.fetchOwner();
        
        // Đếm số lượng kênh theo loại
        const textChannels = guild.channels.cache.filter(c => c.type === ChannelType.GuildText).size;
        const voiceChannels = guild.channels.cache.filter(c => c.type === ChannelType.GuildVoice).size;
        const categoryChannels = guild.channels.cache.filter(c => c.type === ChannelType.GuildCategory).size;
        const announcementChannels = guild.channels.cache.filter(c => c.type === ChannelType.GuildAnnouncement).size;
        const stageChannels = guild.channels.cache.filter(c => c.type === ChannelType.GuildStageVoice).size;
        const forumChannels = guild.channels.cache.filter(c => c.type === ChannelType.GuildForum).size;
        
        // Đếm thành viên theo trạng thái
        const onlineMembers = guild.members.cache.filter(m => m.presence?.status === 'online').size;
        const idleMembers = guild.members.cache.filter(m => m.presence?.status === 'idle').size;
        const dndMembers = guild.members.cache.filter(m => m.presence?.status === 'dnd').size;
        const offlineMembers = guild.members.cache.filter(m => !m.presence || m.presence?.status === 'offline').size;
        
        // Đếm bot và người dùng
        const botCount = guild.members.cache.filter(m => m.user.bot).size;
        const humanCount = guild.memberCount - botCount;
        
        // Số lượng role
        const roleCount = guild.roles.cache.size;
        
        // Số lượng emoji
        const emojiCount = guild.emojis.cache.size;
        const animatedEmojiCount = guild.emojis.cache.filter(e => e.animated).size;
        const staticEmojiCount = emojiCount - animatedEmojiCount;
        
        // Số lượng sticker
        const stickerCount = guild.stickers.cache.size;
        
        // Boost level
        const boostLevel = guild.premiumTier;
        const boostCount = guild.premiumSubscriptionCount || 0;
        
        // Ngày tạo server
        const createdAt = guild.createdAt;
        const createdDate = createdAt.toLocaleDateString('vi-VN');
        const createdTime = createdAt.toLocaleTimeString('vi-VN');
        const daysAgo = Math.floor((Date.now() - createdAt) / (1000 * 60 * 60 * 24));
        
        // Tính năng của server
        const features = guild.features.length > 0 ? guild.features.map(f => formatFeature(f)).join('\n') : 'Không có';
        
        // Verification level
        const verificationLevels = {
            0: 'Không có',
            1: 'Thấp (Cần email xác thực)',
            2: 'Trung bình (Đăng ký Discord trên 5 phút)',
            3: 'Cao (Thành viên server trên 10 phút)',
            4: 'Rất cao (Cần số điện thoại xác thực)'
        };
        
        // Filter level
        const filterLevels = {
            0: 'Tắt',
            1: 'Lọc tin nhắn từ thành viên không có role',
            2: 'Lọc tin nhắn từ tất cả thành viên'
        };
        
        // MFA level
        const mfaLevels = {
            0: 'Không yêu cầu',
            1: 'Yêu cầu Moderator bật 2FA'
        };
        
        // Default notification level
        const notificationLevels = {
            0: 'Tất cả tin nhắn',
            1: 'Chỉ @mentions'
        };
        
        // Tạo embed chính
        const embed = new EmbedBuilder()
            .setTitle(`📊 THÔNG TIN SERVER: ${guild.name}`)
            .setColor('#ffd700')
            .setThumbnail(guild.iconURL({ dynamic: true, size: 1024 }))
            .setImage(guild.bannerURL({ size: 1024 }) || null)
            .setFooter({ text: `ID: ${guild.id} • Yêu cầu bởi ${message.author.username}`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        // Thông tin cơ bản
        embed.addFields({
            name: '📌 THÔNG TIN CƠ BẢN',
            value: [
                `**Tên server:** ${guild.name}`,
                `**ID:** ${guild.id}`,
                `**Owner:** ${owner.user.username} (ID: ${owner.id})`,
                `**Ngày tạo:** ${createdDate} ${createdTime}`,
                `**Tuổi server:** ${daysAgo} ngày`,
                `**Boost Level:** ${getBoostEmoji(boostLevel)} Level ${boostLevel} (${boostCount} boosts)`,
                `**Ngôn ngữ:** ${guild.preferredLocale}`,
                `**Server công khai:** ${guild.publicUpdatesChannel ? '✅ Có' : '❌ Không'}`
            ].join('\n'),
            inline: false
        });
        
        // Thống kê thành viên
        embed.addFields({
            name: '👥 THỐNG KÊ THÀNH VIÊN',
            value: [
                `**Tổng thành viên:** ${guild.memberCount.toLocaleString()}`,
                `**Người dùng:** ${humanCount.toLocaleString()}`,
                `**Bot:** ${botCount.toLocaleString()}`,
                ``,
                `🟢 **Online:** ${onlineMembers}`,
                `🌙 **Idle:** ${idleMembers}`,
                `⛔ **DND:** ${dndMembers}`,
                `⚫ **Offline:** ${offlineMembers}`
            ].join('\n'),
            inline: true
        });
        
        // Thống kê kênh
        embed.addFields({
            name: '📺 THỐNG KÊ KÊNH',
            value: [
                `**Tổng kênh:** ${guild.channels.cache.size}`,
                `**Danh mục:** ${categoryChannels}`,
                `**Text:** ${textChannels}`,
                `**Voice:** ${voiceChannels}`,
                `**Thông báo:** ${announcementChannels}`,
                `**Stage:** ${stageChannels}`,
                `**Diễn đàn:** ${forumChannels}`
            ].join('\n'),
            inline: true
        });
        
        // Thông tin khác
        embed.addFields({
            name: '🎨 THÔNG TIN KHÁC',
            value: [
                `**Số role:** ${roleCount}`,
                `**Emoji:** ${emojiCount} (${staticEmojiCount} tĩnh, ${animatedEmojiCount} động)`,
                `**Sticker:** ${stickerCount}`,
                `**Vị trí cao nhất của bạn:** ${message.member.roles.highest.name}`,
                `**Bạn tham gia:** ${message.member.joinedAt.toLocaleDateString('vi-VN')}`
            ].join('\n'),
            inline: false
        });
        
        // Cài đặt bảo mật
        embed.addFields({
            name: '🔒 CÀI ĐẶT BẢO MẬT',
            value: [
                `**Verification Level:** ${verificationLevels[guild.verificationLevel]}`,
                `**Content Filter:** ${filterLevels[guild.explicitContentFilter]}`,
                `**MFA Level:** ${mfaLevels[guild.mfaLevel]}`,
                `**Default Notifications:** ${notificationLevels[guild.defaultMessageNotifications]}`,
                `**2FA cho Moderator:** ${guild.mfaLevel === 1 ? '✅ Bắt buộc' : '❌ Không bắt buộc'}`
            ].join('\n'),
            inline: false
        });
        
        // Tính năng đặc biệt
        if (features !== 'Không có') {
            embed.addFields({
                name: '✨ TÍNH NĂNG ĐẶC BIỆT',
                value: features,
                inline: false
            });
        }
        
        // Vai trò (top 10)
        const roles = guild.roles.cache
            .sort((a, b) => b.position - a.position)
            .filter(r => r.id !== guild.id)
            .first(10)
            .map(r => `${r.toString()} (${r.members.size} thành viên)`)
            .join('\n');
        
        if (roles) {
            embed.addFields({
                name: '📋 TOP 10 VAI TRÒ',
                value: roles,
                inline: false
            });
        }
        
        // Thông tin boost
        if (boostCount > 0) {
            const boosters = guild.members.cache.filter(m => m.premiumSince).size;
            embed.addFields({
                name: '🚀 THÔNG TIN BOOST',
                value: [
                    `**Số boost:** ${boostCount}`,
                    `**Số người boost:** ${boosters}`,
                    `**Giới hạn upload:** ${getUploadLimit(boostLevel)}`,
                    `**Chất lượng stream:** ${getStreamQuality(boostLevel)}`,
                    `**Slot emoji:** ${getEmojiSlots(boostLevel)}`,
                    `**Slot sticker:** ${getStickerSlots(boostLevel)}`
                ].join('\n'),
                inline: false
            });
        }
        
        await message.reply({ embeds: [embed] });
    }
};

// Hàm format feature
function formatFeature(feature) {
    const features = {
        'ANIMATED_ICON': '🎭 Icon động',
        'BANNER': '🖼️ Banner server',
        'COMMERCE': '🛒 Kênh thương mại',
        'COMMUNITY': '👥 Cộng đồng',
        'DISCOVERABLE': '🔍 Có thể khám phá',
        'FEATURABLE': '⭐ Có thể featured',
        'INVITE_SPLASH': '🌊 Ảnh nền invite',
        'MEMBER_VERIFICATION_GATE_ENABLED': '✅ Cổng xác minh thành viên',
        'MONETIZATION_ENABLED': '💰 Kiếm tiền',
        'MORE_STICKERS': '🏷️ Thêm sticker',
        'NEWS': '📰 Kênh tin tức',
        'PARTNERED': '🤝 Đối tác Discord',
        'PREVIEW_ENABLED': '👀 Xem trước server',
        'PRIVATE_THREADS': '🔒 Thread riêng tư',
        'ROLE_ICONS': '🎨 Icon vai trò',
        'TICKETED_EVENTS_ENABLED': '🎫 Sự kiện có vé',
        'VANITY_URL': '🔗 URL tùy chỉnh',
        'VERIFIED': '✅ Đã xác minh',
        'VIP_REGIONS': '🌍 Vùng VIP',
        'WELCOME_SCREEN_ENABLED': '👋 Màn hình chào mừng',
        'THREADS_ENABLED': '💬 Thread',
        'TEXT_IN_VOICE_ENABLED': '📝 Chat trong voice'
    };
    return features[feature] || feature;
}

// Hàm lấy emoji boost
function getBoostEmoji(level) {
    if (level === 0) return '⚪';
    if (level === 1) return '🔵';
    if (level === 2) return '🟣';
    if (level === 3) return '🟡';
    return '⚪';
}

// Hàm lấy giới hạn upload theo boost level
function getUploadLimit(level) {
    if (level === 0) return '8 MB';
    if (level === 1) return '50 MB';
    if (level === 2) return '100 MB';
    if (level === 3) return '100 MB';
    return '8 MB';
}

// Hàm lấy chất lượng stream
function getStreamQuality(level) {
    if (level === 0) return '720p 60fps';
    if (level === 1) return '1080p 60fps';
    if (level >= 2) return '4K 60fps';
    return '720p 60fps';
}

// Hàm lấy slot emoji
function getEmojiSlots(level) {
    if (level === 0) return '50 emoji';
    if (level === 1) return '100 emoji';
    if (level === 2) return '150 emoji';
    if (level === 3) return '250 emoji';
    return '50 emoji';
}

// Hàm lấy slot sticker
function getStickerSlots(level) {
    if (level === 0) return '5 sticker';
    if (level === 1) return '15 sticker';
    if (level >= 2) return '30 sticker';
    return '5 sticker';
}