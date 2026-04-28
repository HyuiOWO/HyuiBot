// utils/economy.js - MongoDB version
const { User } = require('../database/mongodb');

async function getBalance(userId) {
    const user = await User.findOne({ userId });
    return user ? user.balance : 1000;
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

async function addGameStats(userId, { won, bet, winAmount = 0 }) {
    const update = {
        $inc: {
            total_bet:  bet || 0,
            total_win:  won ? (winAmount || 0) : 0,
            wins:       won ? 1 : 0,
            losses:     won ? 0 : 1,
        }
    };
    await User.findOneAndUpdate({ userId }, update, { upsert: true });
}

module.exports = {
    getBalance,
    updateBalance,
    setBalance,
    addGameStats,
};
