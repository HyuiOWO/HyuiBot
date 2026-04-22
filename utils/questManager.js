const fs = require('fs');
const path = require('path');

const questPath = path.join(__dirname, '..', 'database', 'quests.json');

// Danh sách nhiệm vụ
const QUESTS = {
    daily: [
        {
            id: 'slots_5',
            name: '🎰 Tay Quay Chuyên Nghiệp',
            description: 'Chơi Slots 5 lần',
            type: 'slots',
            target: 5,
            reward: 1500,
            rewardType: 'xu'
        },
        {
            id: 'taixiu_10',
            name: '🎲 Cao Thủ Tài Xỉu',
            description: 'Chơi Tài Xỉu 10 lần',
            type: 'taixiu',
            target: 10,
            reward: 2000,
            rewardType: 'xu'
        },
        {
            id: 'blackjack_3',
            name: '🃏 Tay Chơi Blackjack',
            description: 'Thắng Blackjack 3 lần',
            type: 'blackjack_win',
            target: 3,
            reward: 3000,
            rewardType: 'xu'
        },
        {
            id: 'win_1000',
            name: '💰 Triệu Phú Tương Lai',
            description: 'Thắng tổng cộng 1000 xu từ game',
            type: 'total_win',
            target: 1000,
            reward: 1000,
            rewardType: 'xu'
        },
        {
            id: 'rob_1',
            name: '🦹 Đạo Tặc Tập Sự',
            description: 'Cướp thành công 1 lần',
            type: 'rob_success',
            target: 1,
            reward: 2500,
            rewardType: 'xu'
        },
        {
            id: 'crime_3',
            name: '🕵️ Bậc Thầy Phạm Tội',
            description: 'Phạm tội thành công 3 lần',
            type: 'crime_success',
            target: 3,
            reward: 2000,
            rewardType: 'xu'
        },
        {
            id: 'bet_5000',
            name: '💵 Con Bạc Chuyên Nghiệp',
            description: 'Cược tổng cộng 5000 xu',
            type: 'total_bet',
            target: 5000,
            reward: 3000,
            rewardType: 'xu'
        },
        {
            id: 'coinflip_5',
            name: '🪙 Người Tung Xu',
            description: 'Chơi Coinflip 5 lần',
            type: 'coinflip',
            target: 5,
            reward: 1200,
            rewardType: 'xu'
        }
    ],
    weekly: [
        {
            id: 'daily_7',
            name: '📅 Chăm Chỉ Điểm Danh',
            description: 'Điểm danh 7 ngày liên tiếp',
            type: 'daily_streak',
            target: 7,
            reward: 10000,
            rewardType: 'xu'
        },
        {
            id: 'win_10000',
            name: '🏆 Đại Gia Casino',
            description: 'Thắng tổng cộng 10000 xu',
            type: 'total_win',
            target: 10000,
            reward: 15000,
            rewardType: 'xu'
        },
        {
            id: 'play_100',
            name: '🎮 Con Nghiện Casino',
            description: 'Chơi 100 lần bất kỳ game nào',
            type: 'total_games',
            target: 100,
            reward: 20000,
            rewardType: 'xu'
        }
    ]
};

// Đọc database quest
function readQuests() {
    try {
        return JSON.parse(fs.readFileSync(questPath, 'utf8') || '{}');
    } catch {
        return {};
    }
}

// Ghi database quest
function writeQuests(data) {
    fs.writeFileSync(questPath, JSON.stringify(data, null, 2));
}

// Lấy hoặc tạo quest data cho user
function getUserQuests(userId) {
    const quests = readQuests();
    const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
    
    if (!quests[userId]) {
        quests[userId] = {
            lastReset: today,
            daily: {},
            weekly: {},
            completed: {
                daily: [],
                weekly: []
            }
        };
    }
    
    // Reset daily nếu qua ngày mới
    if (quests[userId].lastReset !== today) {
        quests[userId].daily = {};
        quests[userId].completed.daily = [];
        quests[userId].lastReset = today;
    }
    
    // Reset weekly vào thứ 2
    const now = new Date();
    const dayOfWeek = now.getDay();
    if (dayOfWeek === 1 && !quests[userId].weeklyReset) {
        quests[userId].weekly = {};
        quests[userId].completed.weekly = [];
        quests[userId].weeklyReset = true;
    } else if (dayOfWeek !== 1) {
        quests[userId].weeklyReset = false;
    }
    
    writeQuests(quests);
    return quests[userId];
}

// Cập nhật tiến độ nhiệm vụ
function updateProgress(userId, questType, amount = 1) {
    const quests = readQuests();
    const userQuests = getUserQuests(userId);
    
    // Cập nhật daily quests
    QUESTS.daily.forEach(quest => {
        if (quest.type === questType && !userQuests.completed.daily.includes(quest.id)) {
            if (!userQuests.daily[quest.id]) {
                userQuests.daily[quest.id] = 0;
            }
            userQuests.daily[quest.id] += amount;
            
            // Kiểm tra hoàn thành
            if (userQuests.daily[quest.id] >= quest.target) {
                if (!userQuests.completed.daily.includes(quest.id)) {
                    userQuests.completed.daily.push(quest.id);
                }
            }
        }
    });
    
    // Cập nhật weekly quests
    QUESTS.weekly.forEach(quest => {
        if (quest.type === questType && !userQuests.completed.weekly.includes(quest.id)) {
            if (!userQuests.weekly[quest.id]) {
                userQuests.weekly[quest.id] = 0;
            }
            userQuests.weekly[quest.id] += amount;
            
            if (userQuests.weekly[quest.id] >= quest.target) {
                if (!userQuests.completed.weekly.includes(quest.id)) {
                    userQuests.completed.weekly.push(quest.id);
                }
            }
        }
    });
    
    quests[userId] = userQuests;
    writeQuests(quests);
}

// Nhận thưởng nhiệm vụ
function claimQuest(userId, questId, type = 'daily') {
    const quests = readQuests();
    const userQuests = getUserQuests(userId);
    
    const questList = type === 'daily' ? QUESTS.daily : QUESTS.weekly;
    const quest = questList.find(q => q.id === questId);
    
    if (!quest) return { success: false, message: 'Không tìm thấy nhiệm vụ!' };
    
    const completedList = type === 'daily' ? userQuests.completed.daily : userQuests.completed.weekly;
    
    if (!completedList.includes(questId)) {
        return { success: false, message: 'Bạn chưa hoàn thành nhiệm vụ này!' };
    }
    
    // Đánh dấu đã nhận thưởng
    if (!userQuests.claimed) userQuests.claimed = { daily: [], weekly: [] };
    if (userQuests.claimed[type].includes(questId)) {
        return { success: false, message: 'Bạn đã nhận thưởng nhiệm vụ này rồi!' };
    }
    
    userQuests.claimed[type].push(questId);
    quests[userId] = userQuests;
    writeQuests(quests);
    
    return { 
        success: true, 
        reward: quest.reward, 
        rewardType: quest.rewardType,
        message: `Nhận thành công ${quest.reward} ${quest.rewardType}!`
    };
}

// Lấy danh sách nhiệm vụ đã format
function getFormattedQuests(userId) {
    const userQuests = getUserQuests(userId);
    
    const formatQuest = (quest, progress, completed, claimed) => {
        const current = progress || 0;
        const percent = Math.min((current / quest.target) * 100, 100);
        const barLength = 10;
        const filled = Math.floor(percent / 10);
        const empty = barLength - filled;
        const progressBar = '█'.repeat(filled) + '░'.repeat(empty);
        
        let status;
        if (claimed) status = '✅';
        else if (completed) status = '🎁';
        else status = '⏳';
        
        return {
            ...quest,
            current,
            percent,
            progressBar,
            status,
            completed: completed || false,
            claimed: claimed || false
        };
    };
    
    const dailyQuests = QUESTS.daily.map(q => {
        const progress = userQuests.daily[q.id] || 0;
        const completed = userQuests.completed.daily.includes(q.id);
        const claimed = userQuests.claimed?.daily?.includes(q.id) || false;
        return formatQuest(q, progress, completed, claimed);
    });
    
    const weeklyQuests = QUESTS.weekly.map(q => {
        const progress = userQuests.weekly[q.id] || 0;
        const completed = userQuests.completed.weekly.includes(q.id);
        const claimed = userQuests.claimed?.weekly?.includes(q.id) || false;
        return formatQuest(q, progress, completed, claimed);
    });
    
    const dailyCompleted = dailyQuests.filter(q => q.claimed).length;
    const weeklyCompleted = weeklyQuests.filter(q => q.claimed).length;
    
    return {
        daily: dailyQuests,
        weekly: weeklyQuests,
        dailyCompleted,
        weeklyCompleted,
        totalDaily: dailyQuests.length,
        totalWeekly: weeklyQuests.length
    };
}

module.exports = {
    QUESTS,
    getUserQuests,
    updateProgress,
    claimQuest,
    getFormattedQuests
};