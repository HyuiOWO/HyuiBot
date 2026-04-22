const db = require('../database/db');
const fs = require('fs');
const path = require('path');

// ID emoji ngọc rồng
const DRAGON_BALL_EMOJIS = {
    1: '<:1sao:1496106091115843584>',
    2: '<:2sao:1496106174872031302>',
    3: '<:3sao:1496106172795715675>',
    4: '<:4sao:1496106170857816114>',
    5: '<:5sao:1496106168349753586>',
    6: '<:6sao:1496106166370173039>',
    7: '<:7sao:1496106163761053778>'
};

// Lấy dữ liệu ngọc rồng của user
function getDragonBalls(userId) {
    const user = db.getUser(userId);
    if (!user.dragonBalls) {
        user.dragonBalls = [];
        db.updateUser(userId, { dragonBalls: [] });
    }
    return user.dragonBalls;
}

// Thêm ngọc rồng (nếu chưa có)
function addDragonBall(userId, star) {
    const balls = getDragonBalls(userId);
    if (balls.includes(star)) return false;
    balls.push(star);
    balls.sort((a,b) => a-b);
    db.updateUser(userId, { dragonBalls: balls });
    return true;
}

// Kiểm tra đủ 7 sao
function hasAllDragonBalls(userId) {
    const balls = getDragonBalls(userId);
    return balls.length === 7;
}

// Reset ngọc rồng sau khi gọi
function resetDragonBalls(userId) {
    db.updateUser(userId, { dragonBalls: [] });
}

// Trao thưởng gọi rồng
function summonDragon(userId) {
    if (!hasAllDragonBalls(userId)) return false;
    resetDragonBalls(userId);
    // Cộng 2 triệu xu
    const user = db.getUser(userId);
    db.updateUser(userId, { balance: (user.balance || 0) + 2000000 });
    // Thêm danh hiệu Rồng Thần (lưu trong profile)
    const profile = require('./profileManager').getProfile(userId);
    if (!profile.titles) profile.titles = [];
    if (!profile.titles.includes('Rồng Thần')) {
        profile.titles.push('Rồng Thần');
        require('./profileManager').updateProfile(userId, { titles: profile.titles });
    }
    return true;
}

module.exports = {
    DRAGON_BALL_EMOJIS,
    getDragonBalls,
    addDragonBall,
    hasAllDragonBalls,
    summonDragon
};