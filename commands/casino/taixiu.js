const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getBalance, updateBalance, addGameStats } = require('../../utils/economy');
const questManager = require('../../utils/questManager');
const { addDragonBall } = require('../../utils/dragonBallManager');

const DICE_FACES = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const DICE_NUM   = ['', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'];

// Streak tracking (in-memory)
const streakMap = new Map();
function getStreak(userId)         { return streakMap.get(userId) || { wins: 0, losses: 0 }; }
function updateStreak(userId, won) {
    const s = getStreak(userId);
    if (won) { s.wins++; s.losses = 0; }
    else     { s.losses++; s.wins  = 0; }
    streakMap.set(userId, s);
    return s;
}

// Thưởng đặc biệt
function calcSpecial(d1, d2, d3, bet) {
    const total    = d1 + d2 + d3;
    const isTriple = d1 === d2 && d2 === d3;
    if (isTriple)                    return { amount: Math.floor(bet * 3),   label: `🎊 BỘ BA ${d1}! (x3)`,    triple: true  };
    if (total === 3 || total === 18) return { amount: Math.floor(bet * 2.5), label: `⚡ TỔNG ${total}! (x2.5)`, triple: false };
    return null;
}

// Thanh tổng điểm
function buildBar(total) {
    const pos = Math.round(((total - 3) / 15) * 14);
    const bar = Array(15).fill('─');
    bar[pos]  = '█';
    return `XỈU ${bar.slice(0, 7).join('')}│${bar.slice(7).join('')} TÀI`;
}

// Build dòng hiển thị xúc xắc với ❓ cho chưa lộ
function buildDiceRow(d1, d2, d3, revealed) {
    const show = (d, i) => revealed >= i ? `${DICE_FACES[d]} ${DICE_NUM[d]}` : '❓ ❓';
    return [
        `  ┌──────────┐  ┌──────────┐  ┌──────────┐`,
        `  │  ${show(d1,1).padEnd(9)}│  │  ${show(d2,2).padEnd(9)}│  │  ${show(d3,3).padEnd(9)}│`,
        `  └──────────┘  └──────────┘  └──────────┘`,
        `     Số 1           Số 2           Số 3    `,
    ].join('\n');
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

module.exports = {
    name: 'taixiu',
    aliases: ['tx', 'sicbo'],
    cooldown: 3,
    description: '🎲 Tài Xỉu - Tổng 3 xúc xắc: Tài (11-17) hoặc Xỉu (4-10)',

    async execute(message, args, client) {
        const userId  = message.author.id;
        let balance   = await getBalance(userId);
        let bet       = args[0]?.toLowerCase();
        let choice    = args[1]?.toLowerCase();

        // Không có args → hướng dẫn
        if (!bet) {
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`tx_help_tai_${userId}`).setLabel('📈 TÀI').setStyle(ButtonStyle.Danger),
                new ButtonBuilder().setCustomId(`tx_help_xiu_${userId}`).setLabel('📉 XỈU').setStyle(ButtonStyle.Primary)
            );
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🎲 TÀI XỈU — HYUI CASINO')
                    .setColor('#ffd700')
                    .setDescription([
                        '**Cách chơi:** `hyui tx <cược> <tai/xiu>`',
                        '**Ví dụ:** `hyui tx 1000 tai` | `hyui tx all xiu`',
                        '',
                        '```',
                        '  Bảng thưởng:',
                        '  📈 Tài (11–17) → x2',
                        '  📉 Xỉu (4–10)  → x2',
                        '  🎊 Bộ Ba       → x3  (BONUS!)',
                        '  ⚡ Tổng 3/18   → x2.5 (BONUS!)',
                        '```',
                        `💳 Số dư: **${balance.toLocaleString()} xu**`,
                    ].join('\n'))
                    .setFooter({ text: 'Hyui Casino • Cược 10–50,000 xu', iconURL: client.user.displayAvatarURL() })],
                components: [row]
            });
        }

        // Parse bet
        if (['all', 'allin', 'tat'].includes(bet)) {
            bet = Math.min(balance, 50000);
            if (bet < 10) return message.reply('❌ Bạn cần ít nhất **10 xu** để chơi!');
        } else bet = parseInt(bet);

        if (!bet || isNaN(bet) || bet < 10 || bet > 50000)
            return message.reply('❌ Tiền cược từ **10** đến **50,000 xu**! (hoặc dùng `all`)');

        if (!choice || !['tai', 'xiu', 't', 'x'].includes(choice))
            return message.reply('❌ Vui lòng chọn **`tai`** hoặc **`xiu`**!');

        if (balance < bet)
            return message.reply(`❌ Không đủ tiền! Số dư: **${balance.toLocaleString()}** xu`);

        const userChoice = choice[0] === 't' ? 'tai' : 'xiu';
        const streak     = getStreak(userId);
        const streakHint = streak.wins >= 2   ? `🔥 **${streak.wins} trận thắng liên tiếp!**`
            : streak.losses >= 2 ? `❄️ **${streak.losses} trận thua liên tiếp...**`
            : null;

        await updateBalance(userId, -bet);
        await addGameStats(userId, 'bet', bet);

        // Tung xúc xắc trước (nhưng chưa lộ)
        const d1 = Math.floor(Math.random() * 6) + 1;
        const d2 = Math.floor(Math.random() * 6) + 1;
        const d3 = Math.floor(Math.random() * 6) + 1;

        // Hàm tạo embed theo số xúc xắc đã lộ
        const makeRevealEmbed = (revealed, partialTotal) => {
            const lines = [
                `### ${userChoice === 'tai' ? '📈 TÀI (11–17)' : '📉 XỈU (4–10)'}`,
                `> 💰 Cược: **${bet.toLocaleString()} xu**`,
                streakHint ? `> ${streakHint}` : null,
                '',
                '```',
                buildDiceRow(d1, d2, d3, revealed),
                '```',
                revealed > 0 && revealed < 3
                    ? `> ➕ Tổng tạm: **${partialTotal}** điểm${revealed === 1 ? ' (còn 2 xúc xắc)' : ' (còn 1 xúc xắc)'}`
                    : revealed === 0 ? '> 🎲 Đang mở từng xúc xắc...' : null,
            ].filter(Boolean).join('\n');

            return new EmbedBuilder()
                .setTitle(`🎲 TÀI XỈU — MỞ XÚC XẮC ${revealed}/3`)
                .setColor('#ff8c00')
                .setDescription(lines)
                .setFooter({ text: `${message.author.username} • Hyui Casino`, iconURL: message.author.displayAvatarURL() });
        };

        // Phase 1: Tất cả ẩn
        const reply = await message.reply({ embeds: [makeRevealEmbed(0, 0)] });

        await sleep(1000);

        // Phase 2: Lộ xúc xắc 1
        await reply.edit({ embeds: [makeRevealEmbed(1, d1)] });
        await sleep(1000);

        // Phase 3: Lộ xúc xắc 2
        await reply.edit({ embeds: [makeRevealEmbed(2, d1 + d2)] });
        await sleep(1000);

        // Phase 4: Lộ xúc xắc 3 (tất cả)
        await reply.edit({ embeds: [makeRevealEmbed(3, d1 + d2 + d3)] });
        await sleep(800);

        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        // KẾT QUẢ
        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        const total    = d1 + d2 + d3;
        const isTai    = total >= 11;
        const isTriple = d1 === d2 && d2 === d3;
        const won      = (userChoice === 'tai' && isTai) || (userChoice === 'xiu' && !isTai);
        const special  = calcSpecial(d1, d2, d3, bet);
        const resultText = isTai ? 'TÀI' : 'XỈU';

        let winAmount = 0;
        if (won) {
            winAmount = special ? special.amount : bet * 2;
            await updateBalance(userId, winAmount);
            await addGameStats(userId, 'win', winAmount);
        } else {
            await addGameStats(userId, 'loss', bet);
        }

        await questManager.updateProgress(userId, 'total_games', 1);
        await questManager.updateProgress(userId, 'total_bet', bet);
        if (won) await questManager.updateProgress(userId, 'total_win', winAmount);

        const newStreak  = updateStreak(userId, won);
        const newBalance = await getBalance(userId);
        const profit     = won ? winAmount - bet : -bet;

        const color = special?.triple ? '#ffd700' : won ? '#00e676' : '#ff1744';
        const title = special?.triple ? '🎊 BỘ BA HUYỀN THOẠI!'
            : special  ? '⚡ KẾT QUẢ ĐẶC BIỆT!'
            : won      ? '🏆 CHIẾN THẮNG!'
            :            '💔 THUA CUỘC...';

        const newStreakLine = newStreak.wins >= 3   ? `🔥 Thắng **${newStreak.wins}** lần liên tiếp!`
            : newStreak.losses >= 3 ? `❄️ Thua **${newStreak.losses}** lần liên tiếp!`
            : newStreak.wins === 2  ? `✨ Thắng 2 liên tiếp!`
            : null;

        const resultEmbed = new EmbedBuilder()
            .setTitle(title)
            .setColor(color)
            .setDescription([
                '```',
                buildDiceRow(d1, d2, d3, 3),
                '',
                `  Tổng: ${d1} + ${d2} + ${d3} = ${total} điểm  →  ${isTai ? '📈 TÀI' : '📉 XỈU'}`,
                `  ${buildBar(total)}`,
                '```',
                special?.label   ? `> 🎁 **${special.label}**` : null,
                newStreakLine     ? `> ${newStreakLine}`         : null,
            ].filter(Boolean).join('\n'))
            .addFields(
                { name: '🎯 Lựa chọn',    value: userChoice === 'tai' ? '📈 TÀI' : '📉 XỈU',                           inline: true },
                { name: '🎲 Kết quả',     value: `${isTai ? '📈' : '📉'} **${resultText}**`,                             inline: true },
                { name: won ? '💰 Lãi' : '💸 Lỗ', value: `${profit >= 0 ? '+' : ''}${profit.toLocaleString()} xu`,      inline: true },
                { name: '🔢 Xúc xắc',    value: `${DICE_FACES[d1]} **${d1}**  ${DICE_FACES[d2]} **${d2}**  ${DICE_FACES[d3]} **${d3}** = **${total}**`, inline: false },
                { name: '📊 Cược / Nhận', value: `${bet.toLocaleString()} xu → **${won ? winAmount.toLocaleString() : '0'} xu**`, inline: true },
                { name: '💳 Số dư',       value: `**${newBalance.toLocaleString()}** xu`,                                 inline: true },
            )
            .setFooter({
                text: `${message.author.username} • Hyui Casino${special?.triple ? ' • 🎊 JACKPOT!' : ''}`,
                iconURL: message.author.displayAvatarURL()
            })
            .setTimestamp();

        // Buttons chơi lại
        const replayRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`tx_replay_${userId}_${bet}_${userChoice}`)
                .setLabel('🔄 Chơi lại')
                .setStyle(won ? ButtonStyle.Success : ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId(`tx_switch_${userId}_${bet}_${userChoice}`)
                .setLabel(`🔀 Đổi → ${userChoice === 'tai' ? 'XỈU' : 'TÀI'}`)
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId(`tx_double_${userId}_${bet}_${userChoice}`)
                .setLabel(`💥 x2 Cược (${(bet * 2).toLocaleString()} xu)`)
                .setStyle(ButtonStyle.Danger)
                .setDisabled(newBalance < bet * 2 || bet * 2 > 50000)
        );

        await reply.edit({ embeds: [resultEmbed], components: [replayRow] });

        // Collector buttons
        const collector = reply.createMessageComponentCollector({
            filter: i => i.user.id === userId,
            time: 30000,
            max: 1
        });

        collector.on('collect', async i => {
            await i.deferUpdate();
            collector.stop();
            let newBet    = bet;
            let newChoice = userChoice;
            if (i.customId.startsWith('tx_double')) newBet    = Math.min(bet * 2, 50000);
            if (i.customId.startsWith('tx_switch')) newChoice = userChoice === 'tai' ? 'xiu' : 'tai';
            await this.execute(message, [newBet.toString(), newChoice], client);
        });

        collector.on('end', async (_, reason) => {
            if (reason !== 'limit') await reply.edit({ components: [] }).catch(() => {});
        });

        // 🐉 Ngọc Rồng 5 sao (3%)
        if (Math.random() < 0.03) {
            const added = await addDragonBall(userId, 5);
            if (added) message.channel.send(`${message.author} 🐉 Khi chơi Tài Xỉu, bạn nhặt được **Ngọc Rồng 5 sao**!`);
        }
    }
};
