const { ActivityType } = require('discord.js');

module.exports = {
    name: 'ready',
    once: true,
    execute(client) {
        console.log(`✅ Bot đã sẵn sàng! Đăng nhập với tên ${client.user.tag}`);
        // ✅ Sửa: dùng ActivityType.Playing thay vì string 'PLAYING' (discord.js v14)
        client.user.setActivity('🎰 Hyui Casino | hyui help', { type: ActivityType.Playing });
    }
};
