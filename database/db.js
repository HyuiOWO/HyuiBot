const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'users.json');
const invPath = path.join(__dirname, 'inventory.json');

// Khởi tạo file nếu chưa có
if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify({}, null, 2));
}
if (!fs.existsSync(invPath)) {
    fs.writeFileSync(invPath, JSON.stringify({}, null, 2));
}

function readDB() {
    try {
        return JSON.parse(fs.readFileSync(dbPath, 'utf8') || '{}');
    } catch {
        return {};
    }
}

function writeDB(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

function readInv() {
    try {
        return JSON.parse(fs.readFileSync(invPath, 'utf8') || '{}');
    } catch {
        return {};
    }
}

function writeInv(data) {
    fs.writeFileSync(invPath, JSON.stringify(data, null, 2));
}

function getUser(userId) {
    const db = readDB();
    if (!db[userId]) {
        db[userId] = {
            balance: 1000,
            daily_streak: 0,
            last_daily_date: null, // Thay đổi từ last_daily thành last_daily_date
            last_work: null,
            last_beg: null,
            last_crime: null,
            last_weekly: null,
            last_rob: null,
            wins: 0,
            losses: 0,
            total_bet: 0,
            total_win: 0
        };
        writeDB(db);
    } else {
        // Đảm bảo user cũ có field last_daily_date
        if (db[userId].last_daily && !db[userId].last_daily_date) {
            db[userId].last_daily_date = null;
            writeDB(db);
        }
    }
    return db[userId];
}

function updateUser(userId, updates) {
    const db = readDB();
    if (!db[userId]) {
        db[userId] = {
            balance: 1000,
            daily_streak: 0,
            last_daily_date: null,
            last_work: null,
            last_beg: null,
            last_crime: null,
            last_weekly: null,
            last_rob: null,
            wins: 0,
            losses: 0,
            total_bet: 0,
            total_win: 0
        };
    }
    Object.assign(db[userId], updates);
    writeDB(db);
    return db[userId];
}

function getAllUsers() {
    return readDB();
}

function getInventory(userId) {
    const inv = readInv();
    return inv[userId] || {};
}

function updateInventory(userId, item, quantity) {
    const inv = readInv();
    if (!inv[userId]) inv[userId] = {};
    if (quantity <= 0) {
        delete inv[userId][item];
    } else {
        inv[userId][item] = (inv[userId][item] || 0) + quantity;
    }
    writeInv(inv);
}

module.exports = {
    getUser,
    updateUser,
    getAllUsers,
    getInventory,
    updateInventory
};