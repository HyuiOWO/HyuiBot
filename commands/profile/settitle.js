const { EmbedBuilder } = require('discord.js');
const { updateProfile, getProfile } = require('../../utils/profileManager');

const TITLES = ['Tân Thủ', 'Tay Chơi', 'Cao Thủ', 'Đại Gia', 'Huyền Thoại', 'Bá Chủ Casino'];

module.exports = {
    name: 'settitle',
    aliases: ['title', 'danhhieu'],
    cooldown: 5,
    description: '🎖️ Đổi danh hiệu trên profile',
    usage: '<số 1-6>',
    examples: ['settitle 3'],
    
    async execute(message, args, client) {
        const userId = message.author.id;
        const choice = parseInt(args[0]);
        
        if (!choice || choice < 1 || choice > TITLES.length) {
            const list = TITLES.map((t, i) => `${i + 1}. ${t}`).join('\n');
            return message.reply(`❌ Vui lòng chọn danh hiệu từ 1-${TITLES.length}!\n${list}\nVí dụ: \`hyui settitle 3\``);
        }
        
        const title = TITLES[choice - 1];
        updateProfile(userId, { title });
        
        const embed = new EmbedBuilder()
            .setTitle('✅ ĐÃ ĐỔI DANH HIỆU')
            .setDescription(`Danh hiệu của bạn đã được đổi thành **${title}**!`)
            .setColor('#00ff00')
            .setThumbnail(message.author.displayAvatarURL());
        
        await message.reply({ embeds: [embed] });
    }
};