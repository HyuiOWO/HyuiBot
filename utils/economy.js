// utils/economy.js - MongoDB async version
const { User } = require('../database/mongodb');

async function getBalance(userId) {
    const user = await User.findOne({ userId });
    return user ? (user.balance || 0) : 1000;
}

async function updateBalance(userId, amount) {
    const user = await User.findOneAndUpdate(
        { userId },
        { $inc: { balance: amount } },
        { upsert: true, new: true }
    );
    return user.balance;
}

async function setBalance(userId, amount) {
    const user = await User.findOneAndUpdate(
        { userId },
        { $set: { balance: amount } },
        { upsert: true, new: true }
    );
    return user.balance;
}

async function addGameStats(userId, type, amount) {
    const update = {};
    if (type === 'bet')  { update.$inc = { total_bet: amount }; }
    if (type === 'win')  { update.$inc = { total_win: amount, wins: 1 }; }
    if (type === 'loss') { update.$inc = { losses: 1 }; }
    if (Object.keys(update).length > 0) {
        await User.findOneAndUpdate({ userId }, update, { upsert: true });
    }
}

module.exports = { getBalance, updateBalance, setBalance, addGameStats };
