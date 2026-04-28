const mongoose = require('mongoose');

// ==================== KẾT NỐI ====================
let isConnected = false;

async function connectDB() {
    if (isConnected) return;

    const uri = process.env.MONGODB_URI;
    if (!uri) {
        console.error('[MongoDB] ❌ Thiếu MONGODB_URI trong environment variables!');
        process.exit(1);
    }

    try {
        await mongoose.connect(uri, {
            dbName: 'hyui_casino',
            serverSelectionTimeoutMS: 10000,
        });
        isConnected = true;
        console.log('[MongoDB] ✅ Kết nối thành công!');
    } catch (err) {
        console.error('[MongoDB] ❌ Kết nối thất bại:', err.message);
        process.exit(1);
    }
}

mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] ⚠️ Mất kết nối, đang thử lại...');
    isConnected = false;
});

mongoose.connection.on('reconnected', () => {
    console.log('[MongoDB] ✅ Kết nối lại thành công!');
    isConnected = true;
});

// ==================== SCHEMAS ====================

// --- Users (economy, cooldowns, dragonBalls) ---
const UserSchema = new mongoose.Schema({
    userId:          { type: String, required: true, unique: true },
    balance:         { type: Number, default: 1000 },
    daily_streak:    { type: Number, default: 0 },
    last_daily_date: { type: String, default: null },
    last_work:       { type: String, default: null },
    last_beg:        { type: String, default: null },
    last_crime:      { type: String, default: null },
    last_weekly:     { type: String, default: null },
    last_rob:        { type: String, default: null },
    wins:            { type: Number, default: 0 },
    losses:          { type: Number, default: 0 },
    total_bet:       { type: Number, default: 0 },
    total_win:       { type: Number, default: 0 },
    dragonBalls:     { type: [Number], default: [] },
    vip_until:       { type: Number, default: null },
    lucky_until:     { type: Number, default: null },
}, { timestamps: true });

// --- Inventory (shop items) ---
const InventorySchema = new mongoose.Schema({
    userId:    { type: String, required: true, unique: true },
    items:     { type: Map, of: Number, default: {} },
}, { timestamps: true });

// --- Levels ---
const LevelSchema = new mongoose.Schema({
    userId:   { type: String, required: true, unique: true },
    level:    { type: Number, default: 1 },
    xp:       { type: Number, default: 0 },
    totalXp:  { type: Number, default: 0 },
    lastChat: { type: String, default: null },
}, { timestamps: true });

// --- Profiles ---
const ProfileSchema = new mongoose.Schema({
    userId:          { type: String, required: true, unique: true },
    wallpaper:       { type: String, default: 'default' },
    ownedWallpapers: { type: [String], default: ['default'] },
    bio:             { type: String, default: '' },
    title:           { type: String, default: 'Tân Thủ' },
    badges:          { type: [String], default: [] },
    stats: {
        joined:     { type: String, default: null },
        lastActive: { type: String, default: null },
    },
}, { timestamps: true });

// --- Quests ---
const QuestSchema = new mongoose.Schema({
    userId:    { type: String, required: true, unique: true },
    lastReset: { type: String, default: null },
    weeklyReset: { type: String, default: null },
    daily:     { type: Map, of: Number, default: {} },
    weekly:    { type: Map, of: Number, default: {} },
    completed: {
        daily:  { type: [String], default: [] },
        weekly: { type: [String], default: [] },
    },
    claimed: {
        daily:  { type: [String], default: [] },
        weekly: { type: [String], default: [] },
    },
}, { timestamps: true });

// --- Farms ---
const FarmSchema = new mongoose.Schema({
    userId:      { type: String, required: true, unique: true },
    slots:       { type: Number, default: 3 },
    maxSlots:    { type: Number, default: 3 },
    farmLevel:   { type: Number, default: 1 },
    farmXp:      { type: Number, default: 0 },
    weather:     { type: String, default: 'clear' },
    weatherUntil:{ type: Number, default: null },
    inventory: {
        seeds:        { type: Map, of: Number, default: {} },
        watering_cans:{ type: Number, default: 0 },
        fertilizer:   { type: Number, default: 0 },
        pesticide:    { type: Number, default: 0 },
    },
    plots: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

// --- Farm Stock (shop seed stock) ---
const FarmStockSchema = new mongoose.Schema({
    _id:       { type: String, default: 'global' },
    lastReset: { type: Number, default: 0 },
    items:     { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

// --- Chat Logs ---
const ChatLogSchema = new mongoose.Schema({
    date:    { type: String, required: true, unique: true }, // YYYY-MM-DD
    users:   { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

// --- Top Farm ---
const TopFarmSchema = new mongoose.Schema({
    userId:    { type: String, required: true },
    username:  { type: String, default: '' },
    cropName:  { type: String, default: '' },
    seedId:    { type: String, default: '' },
    value:     { type: Number, default: 0 },
    mutations: { type: [String], default: [] },
    kg:        { type: Number, default: 0 },
    harvestedAt: { type: Number, default: 0 },
}, { timestamps: true });

// ==================== MODELS ====================
const User      = mongoose.models.User      || mongoose.model('User',      UserSchema);
const Inventory = mongoose.models.Inventory || mongoose.model('Inventory', InventorySchema);
const Level     = mongoose.models.Level     || mongoose.model('Level',     LevelSchema);
const Profile   = mongoose.models.Profile   || mongoose.model('Profile',   ProfileSchema);
const Quest     = mongoose.models.Quest     || mongoose.model('Quest',     QuestSchema);
const Farm      = mongoose.models.Farm      || mongoose.model('Farm',      FarmSchema);
const FarmStock = mongoose.models.FarmStock || mongoose.model('FarmStock', FarmStockSchema);
const ChatLog   = mongoose.models.ChatLog   || mongoose.model('ChatLog',   ChatLogSchema);
const TopFarm   = mongoose.models.TopFarm   || mongoose.model('TopFarm',   TopFarmSchema);

module.exports = {
    connectDB,
    User, Inventory, Level, Profile, Quest, Farm, FarmStock, ChatLog, TopFarm,
};
