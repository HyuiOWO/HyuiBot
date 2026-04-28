// database/db.js - MongoDB version
const { User, Inventory } = require('./mongodb');

// ==================== USERS ====================

function getUser(userId) {
    throw new Error('Dùng getUserAsync(userId) thay vì getUser() vì MongoDB là async!');
}

async function getUserAsync(userId) {
    let user = await User.findOne({ userId });
    if (!user) {
        user = await User.create({ userId });
    }
    return user.toObject();
}

async function updateUser(userId, data) {
    await User.findOneAndUpdate(
        { userId },
        { $set: data },
        { upsert: true, new: true }
    );
}

async function getAllUsers() {
    const users = await User.find({});
    const result = {};
    for (const u of users) {
        result[u.userId] = u.toObject();
    }
    return result;
}

// ==================== INVENTORY ====================

async function getInventory(userId) {
    let inv = await Inventory.findOne({ userId });
    if (!inv) {
        inv = await Inventory.create({ userId });
    }
    // Chuyển Map → object thường
    const items = {};
    if (inv.items) {
        for (const [k, v] of inv.items.entries()) {
            items[k] = v;
        }
    }
    return items;
}

async function updateInventory(userId, itemId, quantity) {
    const inv = await Inventory.findOneAndUpdate(
        { userId },
        {},
        { upsert: true, new: true }
    );
    if (!inv.items) inv.items = new Map();
    if (quantity <= 0) {
        inv.items.delete(itemId);
    } else {
        inv.items.set(itemId, quantity);
    }
    await inv.save();
}

async function addToInventory(userId, itemId, quantity) {
    const inv = await Inventory.findOneAndUpdate(
        { userId },
        {},
        { upsert: true, new: true }
    );
    if (!inv.items) inv.items = new Map();
    const current = inv.items.get(itemId) || 0;
    inv.items.set(itemId, current + quantity);
    await inv.save();
}

// ==================== MIGRATE (chạy 1 lần từ JSON cũ) ====================
// Gọi hàm này nếu bạn muốn migrate dữ liệu cũ từ JSON sang MongoDB
async function migrateFromJSON() {
    const fs   = require('fs');
    const path = require('path');

    const usersPath    = path.join(__dirname, 'users.json');
    const inventPath   = path.join(__dirname, 'inventory.json');

    if (fs.existsSync(usersPath)) {
        const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
        for (const [userId, data] of Object.entries(users)) {
            await User.findOneAndUpdate({ userId }, { $setOnInsert: { userId }, $set: data }, { upsert: true });
        }
        console.log(`[Migration] ✅ Đã migrate ${Object.keys(users).length} users`);
    }

    if (fs.existsSync(inventPath)) {
        const inventories = JSON.parse(fs.readFileSync(inventPath, 'utf8'));
        for (const [userId, items] of Object.entries(inventories)) {
            const itemMap = new Map(Object.entries(items));
            await Inventory.findOneAndUpdate({ userId }, { $setOnInsert: { userId }, $set: { items: itemMap } }, { upsert: true });
        }
        console.log(`[Migration] ✅ Đã migrate inventory`);
    }
}

module.exports = {
    // Async versions (dùng cái này)
    getUserAsync,
    updateUser,
    getAllUsers,
    getInventory,
    updateInventory,
    addToInventory,
    migrateFromJSON,

    // Legacy sync (sẽ throw error để dễ phát hiện nơi cần sửa)
    getUser,
};
