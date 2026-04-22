const db = require('../database/db');

function getBalance(userId) {
    const user = db.getUser(userId);
    return user.balance;
}

function updateBalance(userId, amount) {
    const user = db.getUser(userId);
    const newBalance = user.balance + amount;
    db.updateUser(userId, { balance: newBalance });
    return newBalance;
}

function addGameStats(userId, type, amount) {
    const user = db.getUser(userId);
    const updates = {};
    
    if (type === 'bet') {
        updates.total_bet = (user.total_bet || 0) + amount;
    } else if (type === 'win') {
        updates.wins = (user.wins || 0) + 1;
        updates.total_win = (user.total_win || 0) + amount;
    } else if (type === 'loss') {
        updates.losses = (user.losses || 0) + 1;
    }
    
    db.updateUser(userId, updates);
}

function setLastTimestamp(userId, field) {
    const updates = {};
    updates[field] = new Date().toISOString();
    db.updateUser(userId, updates);
}

function getLastTimestamp(userId, field) {
    const user = db.getUser(userId);
    return user[field];
}

module.exports = { 
    getBalance, 
    updateBalance, 
    addGameStats,
    setLastTimestamp,
    getLastTimestamp
};